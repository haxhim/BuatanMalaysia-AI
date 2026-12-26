import { TEMPLATES } from "../shared/templates.js";
import {
  id,
  token,
  digest,
  now,
  json,
  check,
  string,
  emailOf,
  hashPassword,
  requireAccount,
  rate,
} from "./core.js";

const LIFE = 14 * 86400000;
export async function ensureInstitution(db) {
  await db.run(
    "INSERT OR IGNORE INTO institutions(id,name) VALUES('personal','Independent workspace')",
  );
}
async function session(db, req, uid, prior, changes = []) {
  const raw = token();
  const work = [
    ...changes,
    [
      "INSERT INTO sessions(hash,user,expires) VALUES(?,?,?)",
      await digest(raw),
      uid,
      now() + LIFE,
    ],
  ];
  if (prior) work.push(["DELETE FROM sessions WHERE hash=?", prior]);
  await db.batch(work);
  return (
    "studio_session=" +
    raw +
    "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
    LIFE / 1000 +
    (new URL(req.url).protocol === "https:" ? "; Secure" : "")
  );
}
export const cookieHash = async (req) => {
  const m = (req.headers.get("Cookie") || "").match(
    /(?:^|;\s*)studio_session=([a-f0-9]{64})(?:;|$)/,
  );
  return m ? digest(m[1]) : null;
};
export async function identify(db, req, env) {
  if (env.HOSTED) {
    const ext = req.headers.get("oai-authenticated-user-id"),
      email = req.headers.get("oai-authenticated-user-email");
    if (ext && email) {
      let u = await db.one("SELECT * FROM users WHERE external=?", ext);
      if (!u) {
        await ensureInstitution(db);
        const e = emailOf(email);
        let name =
          req.headers.get("oai-authenticated-user-full-name") ||
          e.split("@")[0];
        if (
          req.headers.get("oai-authenticated-user-full-name-encoding") ===
          "percent-encoded-utf8"
        ) {
          try {
            name = decodeURIComponent(name);
          } catch {}
        }
        await db.run(
          "INSERT OR IGNORE INTO users(id,email,name,institution,role,external,created) VALUES(?,?,?,'personal',?,?,?)",
          id(),
          e,
          name.slice(0, 100),
          e === env.STUDIO_ADMIN_EMAIL?.toLowerCase() ? "admin" : "student",
          ext,
          now(),
        );
        u = await db.one("SELECT * FROM users WHERE external=?", ext);
      }
      check(
        u && !u.disabled,
        403,
        "Account access is disabled. Contact your administrator.",
      );
      if (
        u.role !== "admin" &&
        u.institution === "personal" &&
        u.email === env.STUDIO_ADMIN_EMAIL?.toLowerCase()
      ) {
        await db.run(
          "UPDATE users SET role='admin' WHERE id=? AND institution='personal'",
          u.id,
        );
        u.role = "admin";
      }
      return u;
    }
  }
  const h = await cookieHash(req);
  if (!h) return null;
  const u = await db.one(
    "SELECT u.* FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?",
    h,
    now(),
  );
  if (u)
    check(
      !u.disabled,
      403,
      "Account access is disabled. Contact your administrator.",
    );
  return u;
}
export const publicUser = (u) =>
  u
    ? {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        onboarded: !!u.onboarded,
        institution: u.institution,
      }
    : null;
function claimGuest(u, uid, keepConnections) {
  if (u?.role !== "guest") return [];
  const transfer = [
    ["UPDATE user_templates SET owner=? WHERE owner=?", uid, u.id],
    // Transfer drafts with their projects. An automatic grant never crosses identities.
    ["UPDATE automation_runs SET status='skipped' WHERE status='running' AND workflow IN (SELECT id FROM automation_workflows WHERE owner=?)", u.id],
    ["UPDATE automation_workflows SET owner=?,enabled=0,revision=revision+1,due=NULL,cursor_time=NULL,cursor_row=NULL,connection=NULL,connection_revision=NULL,model=NULL WHERE owner=?", uid, u.id],
    // Preserve the account's installation and private data if the guest has
    // installed a module with the same ID.
    ["UPDATE OR IGNORE user_integrations SET owner=? WHERE owner=?", uid, u.id],
    [
      "UPDATE projects SET owner=? WHERE owner=? AND (sample=0 OR EXISTS(SELECT 1 FROM runs WHERE project=projects.id) OR EXISTS(SELECT 1 FROM deployments WHERE project=projects.id) OR EXISTS(SELECT 1 FROM app_payments WHERE project=projects.id) OR EXISTS(SELECT 1 FROM app_members WHERE project=projects.id))",
      uid,
      u.id,
    ],
    [
      "UPDATE runs SET question=NULL,user=?,events=CASE WHEN state IN ('queued','running','question') THEN json_insert(events,'$[#]','Stopped') ELSE events END,state=CASE WHEN state IN ('queued','running','question') THEN 'stopped' ELSE state END,charged=CASE WHEN state IN ('queued','running','question') THEN 0 ELSE charged END WHERE user=?",
      uid,
      u.id,
    ],
  ];
  if (keepConnections) {
    transfer.push(
      ["UPDATE ai_connections SET owner=? WHERE owner=?", uid, u.id],
      [
        "UPDATE users SET preferred_connection=? WHERE id=? AND preferred_connection IS NULL AND EXISTS(SELECT 1 FROM ai_connections WHERE id=? AND owner=?)",
        u.preferred_connection,
        uid,
        u.preferred_connection,
        uid,
      ],
    );
  } else {
    transfer.push(["DELETE FROM ai_connections WHERE owner=?", u.id]);
  }
  transfer.push([
    "UPDATE users SET preferred_connection=NULL WHERE id=?",
    u.id,
  ]);
  return transfer;
}
export async function authRoute(path, b, ctx) {
  const { db, req, env, u } = ctx;
  // An encrypted guest pairing belongs to this temporary identity. It must
  // never follow a module into an unrelated personal account.
  async function unlinkGuest() {
    if (u?.role !== "guest" || !env.dropWhatsApp) return;
    const pack = await db.one("SELECT id FROM user_integrations WHERE owner=? AND module_id='buma-business'", u.id);
    if (pack) await env.dropWhatsApp(pack.id);
  }
  if (path === "session" && req.method === "GET")
    return json({ user: publicUser(u), hosted: !!env.HOSTED });
  check(req.method === "POST", 405, "Use POST for this action.");
  const ip = req.headers.get("cf-connecting-ip") || env.CLIENT_IP || "local";
  if (path === "guest") {
    if (u) return json({ user: publicUser(u) });
    await rate(db, "guest:" + ip, 60, 3600000);
    await ensureInstitution(db);
    await db.run(
      "DELETE FROM ai_connections WHERE owner IN (SELECT u.id FROM users u WHERE u.role='guest' AND NOT EXISTS(SELECT 1 FROM sessions s WHERE s.user=u.id AND s.expires>?))",
      now(),
    );
    const uid = id(),
      time = now();
    const batch = [
      [
        "INSERT INTO users(id,name,institution,role,created,onboarded) VALUES(?,'Guest builder','personal','guest',?,1)",
        uid,
        time,
      ],
    ];
    for (const [i, k] of ["membership", "corporate", "shop"].entries()) {
      const t = TEMPLATES[k];
      batch.push([
        "INSERT INTO projects(id,owner,name,description,template,files,sample,updated) VALUES(?,?,?,?,?,?,1,?)",
        id(),
        uid,
        t.name,
        t.description,
        k,
        JSON.stringify(t.files),
        time - i,
      ]);
    }
    await db.batch(batch);
    return json({ ok: true }, 201, {
      "set-cookie": await session(db, req, uid),
    });
  }
  if (path === "onboard") {
    requireAccount(u);
    await db.run(
      "UPDATE users SET name=?,onboarded=1 WHERE id=?",
      string(b.name, "display name", 80),
      u.id,
    );
    return json({ ok: true });
  }
  if (path === "logout") {
    const h = await cookieHash(req);
    if (h && env.businessFollowups) await env.businessFollowups.close(h);
    if (h && env.mcp) await env.mcp.close(h);
    await unlinkGuest();
    if (h)
      await db.batch([
        ["DELETE FROM sessions WHERE hash=?", h],
        ...(u?.role === "guest"
          ? [["DELETE FROM ai_connections WHERE owner=?", u.id]]
          : []),
      ]);
    return json({ ok: true }, 200, {
      "set-cookie":
        "studio_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0",
    });
  }
  check(!env.HOSTED, 400, "Use the hosted sign-in page.");
  const e = emailOf(b.email);
  await rate(db, "auth-ip:" + ip, 90, 900000);
  await rate(db, "auth:" + e, 16, 900000);
  const pwd = b.password;
  check(
    typeof pwd === "string" &&
      pwd.length >= (path === "login" ? 1 : 10) &&
      pwd.length <= 200,
    400,
    "Use a password with 10 to 200 characters.",
  );
  if (path === "register") {
    await ensureInstitution(db);
    check(!await db.one("SELECT 1 FROM users WHERE email=?",e),409,
      "This email is already registered. Sign in or recover your account.");
    await unlinkGuest();
    const uid = id(),
      recovery = token().slice(0, 32);
    const statements = [
      [
        "INSERT INTO users(id,email,name,institution,password,recovery,created) VALUES(?,?,?,'personal',?,?,?)",
        uid,
        e,
        string(b.name, "name", 80),
        await hashPassword(pwd),
        await digest(recovery),
        now(),
      ],
    ];
    statements.push(...claimGuest(u, uid, b.keepConnections === true));
    try {
      const cookie = await session(
        db,
        req,
        uid,
        await cookieHash(req),
        statements,
      );
      return json({ recovery }, 201, { "set-cookie": cookie });
    } catch (error) {
      if (String(error).includes("UNIQUE"))
        check(
          false,
          409,
          "This email is already registered. Sign in or recover your account.",
        );
      throw error;
    }
  }
  const account = await db.one("SELECT * FROM users WHERE email=?", e);
  if (path === "recover") {
    const recovery = token().slice(0, 32),
      h = await digest(string(b.code, "recovery code", 80));
    const changed = await db.run(
      "UPDATE users SET password=?,recovery=? WHERE email=? AND recovery=? AND disabled=0",
      await hashPassword(pwd),
      await digest(recovery),
      e,
      h,
    );
    check(changed.meta.changes, 403, "Check your email and recovery code.");
    await db.run("DELETE FROM sessions WHERE user=?", account.id);
    return json({ recovery });
  }
  check(path === "login", 404, "Page unavailable.");
  const stored =
    account?.password || "00000000000000000000000000000000.invalid";
  const result = await hashPassword(pwd, stored.split(".")[0]);
  check(
    account && result === stored && !account.disabled,
    403,
    "Check your sign-in details or contact your administrator.",
  );
  await unlinkGuest();
  const transfer = claimGuest(u, account.id, b.keepConnections === true);
  return json({ ok: true }, 200, {
    "set-cookie": await session(
      db,
      req,
      account.id,
      await cookieHash(req),
      transfer,
    ),
  });
}
