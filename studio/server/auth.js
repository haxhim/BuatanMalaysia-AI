import { TEMPLATES } from "../shared/templates.js";
import {
  id,
  token,
  digest,
  now,
  json,
  check,
  string,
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
async function session(
  db,
  req,
  uid,
  prior,
  changes = [],
  raw = token(),
  profile,
) {
  const until = profile?.expires || now() + LIFE;
  const hash = await digest(raw);
  const work = [
    ...changes,
    // Recheck both bindings inside the transaction. A concurrent sign-out,
    // relink or disabled account must roll back the entire import.
    ...(profile
      ? [
          [
            "INSERT INTO sessions(hash,user,expires) VALUES(?,(SELECT id FROM users WHERE id=? AND external=? AND disabled=0 AND EXISTS(SELECT 1 FROM sessions WHERE hash=? AND expires>?)),?)",
            hash,
            uid,
            profile.external,
            prior,
            now(),
            until,
          ],
        ]
      : [
          [
            "INSERT INTO sessions(hash,user,expires) VALUES(?,?,?)",
            hash,
            uid,
            until,
          ],
        ]),
  ];
  if (prior) work.push(["DELETE FROM sessions WHERE hash=?", prior]);
  await db.batch(work);
  return (
    "studio_session=" +
    raw +
    "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
    Math.floor((until - now()) / 1000) +
    (new URL(req.url).protocol === "https:" ? "; Secure" : "")
  );
}
function sessionToken(req) {
  const m = (req.headers.get("Cookie") || "").match(
    /(?:^|;\s*)studio_session=([a-f0-9]{64})(?:;|$)/,
  );
  return m?.[1];
}
export const cookieHash = async (req) => {
  const raw = sessionToken(req);
  return raw ? digest(raw) : null;
};
export async function identify(db, req, env) {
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
  if (
    u?.external?.startsWith("buma:") &&
    new URL(req.url).pathname !== "/api/auth/logout"
  ) {
    if (!(await env.bumaAuth?.valid(h, sessionToken(req), u))) {
      await db.run("DELETE FROM sessions WHERE hash=?", h);
      await env.businessFollowups?.close(h);
      await env.mcp?.close(h);
      return null;
    }
  }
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
        buma: !!u.external?.startsWith("buma:"),
        institution: u.institution,
      }
    : null;
function claimGuest(u, uid, keepConnections) {
  if (u?.role !== "guest") return [];
  const transfer = [
    ["UPDATE user_templates SET owner=? WHERE owner=?", uid, u.id],
    // Transfer drafts with their projects. An automatic grant never crosses identities.
    [
      "UPDATE automation_runs SET status='skipped' WHERE status='running' AND workflow IN (SELECT id FROM automation_workflows WHERE owner=?)",
      u.id,
    ],
    [
      "UPDATE automation_workflows SET owner=?,enabled=0,revision=revision+1,due=NULL,cursor_time=NULL,cursor_row=NULL,connection=NULL,connection_revision=NULL,model=NULL WHERE owner=?",
      uid,
      u.id,
    ],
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
    const pack = await db.one(
      "SELECT id FROM user_integrations WHERE owner=? AND module_id='buma-business'",
      u.id,
    );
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
    if (h) env.bumaAuth?.cancel(h);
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
  check(
    ["buma-start", "buma-poll", "buma-cancel"].includes(path),
    404,
    "Page unavailable.",
  );
  check(!env.HOSTED && env.bumaAuth, 503, "Sign in from Buma AI Studio.");
  const prior = await cookieHash(req);
  check(
    u && prior,
    401,
    "Your session has expired. Sign in again to continue.",
  );
  if (path === "buma-cancel") {
    env.bumaAuth.cancel(prior, b.handle);
    return json({ ok: true });
  }
  if (path === "buma-start") {
    await rate(db, "buma-start:" + ip, 60, 60000);
    return json(await env.bumaAuth.start(prior, b.intent || "login"));
  }
  const response = await env.bumaAuth.poll(
    prior,
    b.handle,
    async (profile, raw, active) => {
      const { email, external, name } = profile;
      const linked = await db.one(
        "SELECT * FROM users WHERE external=?",
        external,
      );
      const local = await db.one("SELECT * FROM users WHERE email=?", email);
      const account = linked || local;
      check(
        !account?.disabled &&
          (!local?.external || local.external === external) &&
          (!linked || !local || linked.id === local.id) &&
          (u.role === "guest" || u.id === account?.id),
        403,
        "This account cannot be linked. Check your Buma account or contact your administrator.",
      );
      // An email match alone is not proof of ownership of an older workspace.
      const migrate = !!account && !linked;
      const proofNeeded = migrate && u.id !== account.id;
      const importing =
        u.role === "guest" &&
        !!(await db.one(
          `SELECT 1 WHERE EXISTS(SELECT 1 FROM projects WHERE owner=? AND sample=0)
       OR EXISTS(SELECT 1 FROM ai_connections WHERE owner=?)
       OR EXISTS(SELECT 1 FROM user_integrations WHERE owner=?)
       OR EXISTS(SELECT 1 FROM automation_workflows WHERE owner=?)
       OR EXISTS(SELECT 1 FROM user_templates WHERE owner=?)
       OR EXISTS(SELECT 1 FROM runs WHERE user=?)`,
          u.id,
          u.id,
          u.id,
          u.id,
          u.id,
          u.id,
        ));
      if ((migrate || importing) && b.confirm !== true)
        return json({ status: "confirm", email, proofNeeded, importing }, 202);
      if (proofNeeded) {
        await rate(db, "legacy-link:" + account.id, 10, 900000);
        const proof = b.proof;
        check(
          typeof proof === "string" &&
            proof.length > 0 &&
            proof.length <= 200 &&
            ((account.password &&
              (await hashPassword(proof, account.password.split(".")[0])) ===
                account.password) ||
              (account.recovery &&
                (await digest(proof.trim())) === account.recovery)),
          403,
          "Check your previous Studio password or recovery code.",
        );
      }
      const uid = account?.id || id();
      const display = name || account?.name || email.split("@")[0].slice(0, 80);
      const changes = account
        ? [
            [
              `UPDATE users SET external=?,email=?,name=?,password=NULL,recovery=NULL,onboarded=1
           WHERE id=? AND (external IS NULL OR external=?) AND disabled=0`,
              external,
              email,
              display,
              uid,
              external,
            ],
          ]
        : [
            [
              "INSERT INTO users(id,email,name,institution,external,onboarded,created) VALUES(?,?,?,'personal',?,1,?)",
              uid,
              email,
              display,
              external,
              now(),
            ],
          ];
      if (migrate)
        changes.push([
          "DELETE FROM sessions WHERE user=? AND hash<>?",
          uid,
          prior,
        ]);
      changes.push(...claimGuest(u, uid, b.keepConnections === true));
      active();
      await unlinkGuest();
      await env.businessFollowups?.close(prior);
      await env.mcp?.close(prior);
      active();
      const cookie = await session(db, req, uid, prior, changes, raw, profile);
      return json({ status: "signed-in" }, 200, { "set-cookie": cookie });
    },
  );
  return response || json({ status: "pending" });
}
