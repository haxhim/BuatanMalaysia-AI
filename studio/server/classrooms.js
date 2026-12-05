import { TEMPLATES, templatesFor } from "../shared/templates.js";
import {
  json,
  now,
  id,
  token,
  digest,
  string,
  emailOf,
  check,
  room,
  owned,
  requireAccount,
  requireRole,
  numberOf,
} from "./core.js";

export async function createInvite(
  db,
  institution,
  email,
  role,
  classroom = null,
  initialStatements = [],
) {
  const raw = token();
  await db.batch([
    ...initialStatements,
    [
      "INSERT INTO invites(hash,institution,email,role,classroom,expires) VALUES(?,?,?,?,?,?)",
      await digest(raw),
      institution,
      emailOf(email),
      role,
      classroom,
      now() + 7 * 86400000,
    ],
  ]);
  return { token: raw };
}
export async function invitation(parts, b, { db, req, u }) {
  const h = await digest(parts[1] || ""),
    inv = await db.one(
      "SELECT i.*,c.name AS classroomName,o.name AS institutionName FROM invites i JOIN institutions o ON o.id=i.institution LEFT JOIN classrooms c ON c.id=i.classroom WHERE hash=?",
      h,
    );
  check(
    inv && inv.expires > now() && (!inv.accepted || inv.accepted === u?.id),
    404,
    "This invitation has expired or has been used. Request a new invitation.",
  );
  if (req.method === "GET")
    return json({
      classroom: inv.classroomName,
      institution: inv.institutionName,
      role: inv.role,
    });
  check(req.method === "POST", 405, "Use POST to accept an invitation.");
  requireAccount(u);
  check(
    u.email === inv.email,
    403,
    "Sign in with the email address on the invitation.",
  );
  if (inv.accepted === u.id) return json({ classroom: inv.classroom });
  check(
    u.institution === inv.institution ||
      (u.institution === "personal" &&
        u.role === "student" &&
        !(await db.one("SELECT 1 FROM members WHERE user=?", u.id))),
    403,
    "This account already belongs to a different institution.",
  );
  const role =
    u.role === "admin"
      ? "admin"
      : inv.role === "admin"
        ? "admin"
        : u.role === "lecturer"
          ? "lecturer"
          : inv.role;
  const work = [
    [
      "UPDATE invites SET accepted=? WHERE hash=? AND accepted IS NULL AND expires>? AND EXISTS(SELECT 1 FROM users WHERE id=? AND (institution=? OR (institution='personal' AND role='student' AND NOT EXISTS(SELECT 1 FROM members WHERE user=?))))",
      u.id,
      h,
      now(),
      u.id,
      inv.institution,
      u.id,
    ],
    [
      "UPDATE users SET institution=?,role=? WHERE id=? AND EXISTS(SELECT 1 FROM invites WHERE hash=? AND accepted=?)",
      inv.institution,
      role,
      u.id,
      h,
      u.id,
    ],
  ];
  if (inv.classroom)
    work.push([
      "INSERT OR IGNORE INTO members(classroom,user,kind) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM invites WHERE hash=? AND accepted=?)",
      inv.classroom,
      u.id,
      inv.role === "lecturer" ? "lecturer" : "student",
      h,
      u.id,
    ]);
  const result = await db.batch(work);
  check(
    result[0].meta.changes,
    409,
    "This invitation cannot be accepted by this account.",
  );
  return json({ classroom: inv.classroom });
}
export async function classroomRoute(parts, b, ctx) {
  const { db, req, u } = ctx,
    [, key, action] = parts,
    m = req.method;
  requireAccount(u);
  if (!key && m === "POST") {
    requireRole(u, "lecturer", "admin");
    const cid = id();
    await db.batch([
      [
        "INSERT INTO classrooms(id,institution,owner,name,description,created) VALUES(?,?,?,?,?,?)",
        cid,
        u.institution,
        u.id,
        string(b.name, "classroom name", 100),
        string(b.description || "", "description", 600, 0),
        now(),
      ],
      [
        "INSERT INTO members(classroom,user,kind) VALUES(?,?,'lecturer')",
        cid,
        u.id,
      ],
    ]);
    return json({ id: cid }, 201);
  }
  const c = await room(db, u, key, m !== "GET");
  const manage =
    u.role === "admin" || (u.role === "lecturer" && c.kind === "lecturer");
  if (!action && m === "GET") {
    const roster = manage
      ? await db.all(
          "SELECT u.id,u.name,u.email,m.kind,(SELECT COUNT(*) FROM runs r JOIN projects p ON r.project=p.id JOIN assignments a ON a.id=p.assignment WHERE a.classroom=m.classroom AND r.user=u.id AND r.charged=1) AS requests FROM members m JOIN users u ON m.user=u.id WHERE m.classroom=? ORDER BY u.name",
          key,
        )
      : [];
    const assignments = await db.all(
      "SELECT a.id,a.title,a.deadline,a.policy,(SELECT COUNT(*) FROM submissions s WHERE s.assignment=a.id) AS submitted FROM assignments a WHERE a.classroom=? ORDER BY a.deadline",
      key,
    );
    return json({ classroom: c, manage, roster, assignments });
  }
  if (action === "invite" && m === "POST")
    return json(await createInvite(db, c.institution, b.email, "student", key));
  if (action === "assignments" && m === "POST") {
    const a = await assignmentFields(db, u, b, ctx.language);
    const aid = id();
    await db.run(
      "INSERT INTO assignments(id,classroom,title,instructions,deadline,policy,template,starter,created) VALUES(?,?,?,?,?,?,?,?,?)",
      aid,
      key,
      ...a,
      now(),
    );
    return json({ id: aid }, 201);
  }
  check(false, 404, "Action unavailable.");
}
async function assignmentFields(db, u, b, language) {
  check(
    ["none", "learning", "developer", "assessment"].includes(b.policy),
    400,
    "Select an assistance policy.",
  );
  const key = b.template || "blank";
  check(Object.hasOwn(TEMPLATES, key), 400, "Choose a supported starter.");
  const p = b.project ? await owned(db, u, b.project) : null;
  return [
    string(b.title, "assignment title"),
    string(b.instructions, "instructions", 8000),
    numberOf(b.deadline, 1, 8640000000000000),
    b.policy,
    p?.template || key,
    p?.files || JSON.stringify(templatesFor(language)[key].files),
  ];
}
export async function assignmentRoute(parts, b, { db, req, u, language }) {
  requireAccount(u);
  const [, aid, action, sid] = parts,
    m = req.method;
  const a = await db.one(
    "SELECT a.*,c.name AS classroomName FROM assignments a JOIN classrooms c ON c.id=a.classroom WHERE a.id=? AND c.institution=?",
    aid,
    u.institution,
  );
  check(a, 404, "Assignment unavailable.");
  const c = await room(db, u, a.classroom, m === "PUT" || action === "review");
  const manage =
    u.role === "admin" || (u.role === "lecturer" && c.kind === "lecturer");
  if (action === "review" && m === "GET") {
    const s = await db.one(
      "SELECT s.*,u.name AS student FROM submissions s JOIN users u ON u.id=s.user WHERE s.id=? AND s.assignment=?",
      sid,
      aid,
    );
    check(s, 404, "Submission unavailable.");
    return json({
      ...s,
      files: JSON.parse(s.files),
      activity: JSON.parse(s.activity),
    });
  }
  if (action === "review" && m === "PATCH") {
    const r = await db.run(
      "UPDATE submissions SET feedback=?,grade=? WHERE id=? AND assignment=?",
      string(b.feedback || "", "feedback", 8000, 0),
      b.grade == null ? null : numberOf(b.grade, 0, 100),
      sid,
      aid,
    );
    check(r.meta.changes, 404, "Submission unavailable.");
    return json({ ok: true });
  }
  if (!action && m === "GET") {
    const list = await db.all(
      "SELECT s.id,u.name AS student,s.created,s.grade,s.feedback FROM submissions s JOIN users u ON u.id=s.user WHERE s.assignment=? AND (? OR s.user=?) ORDER BY s.created DESC",
      aid,
      +manage,
      u.id,
    );
    const project = await db.one(
      "SELECT id FROM projects WHERE assignment=? AND owner=?",
      aid,
      u.id,
    );
    const { starter, ...info } = a;
    return json({
      assignment: info,
      manage,
      submissions: list,
      project: project?.id,
    });
  }
  if (!action && m === "PUT") {
    const fields = await assignmentFields(db, u, b, language);
    if (b.keepStarter) {
      fields[4] = a.template;
      fields[5] = a.starter;
    }
    await db.run(
      "UPDATE assignments SET title=?,instructions=?,deadline=?,policy=?,template=?,starter=? WHERE id=?",
      ...fields,
      aid,
    );
    return json({ ok: true });
  }
  check(
    m === "POST" && (action === "start" || action === "submit"),
    404,
    "Action unavailable.",
  );
  check(
    c.kind === "student",
    403,
    "Only enrolled students can start or submit assignment work.",
  );
  if (action === "start") {
    await db.run(
      "INSERT OR IGNORE INTO projects(id,owner,assignment,name,description,template,files,updated) VALUES(?,?,?,?,?,?,?,?)",
      id(),
      u.id,
      aid,
      a.title,
      a.instructions.slice(0, 500),
      a.template,
      a.starter,
      now(),
    );
    return json(
      await db.one(
        "SELECT id FROM projects WHERE owner=? AND assignment=?",
        u.id,
        aid,
      ),
    );
  }
  check(
    now() <= a.deadline,
    409,
    "The deadline has passed. Contact your lecturer.",
  );
  const p = await db.one(
    "SELECT * FROM projects WHERE owner=? AND assignment=?",
    u.id,
    aid,
  );
  check(p, 400, "Start this assignment before submitting.");
  const records = await db.all(
    "SELECT mode,model,state,created FROM runs WHERE project=? ORDER BY created",
    p.id,
  );
  const result = await db.run(
    "INSERT OR IGNORE INTO submissions(id,assignment,user,name,files,activity,created) VALUES(?,?,?,?,?,?,?)",
    id(),
    aid,
    u.id,
    p.name,
    p.files,
    JSON.stringify(records),
    now(),
  );
  check(
    result.meta.changes,
    409,
    "This assignment has already been submitted.",
  );
  return json({ ok: true }, 201);
}
