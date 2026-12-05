import React, { useState } from "react";
import {
  useStudio,
  PageHead,
  Btn,
  Icon,
  Modal,
  Form,
  Field,
  api,
  nav,
  Busy,
  LoadError,
  useLoad,
  Empty,
  templateInfo,
  modeText,
  modes,
  dateText,
  LinkBtn,
} from "./ui";
import { ClassList, AssignmentList } from "./Dashboard";
import { Preview } from "./Preview";

export function InviteLink({ token }) {
  const { t, notify } = useStudio();
  const url = location.origin + "/#/invite/" + token;
  return (
    <div className="form">
      <p>
        {t(
          "Share this single-use invitation with its recipient. It expires in seven days.",
        )}
      </p>
      <Field label={t("Invitation link")}>
        <input readOnly value={url} onFocus={(e) => e.target.select()} />
      </Field>
      <Btn
        icon="copy"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            notify("Copied");
          } catch {
            notify("Select and copy the invitation link.");
          }
        }}
      >
        {t("Copy link")}
      </Btn>
    </div>
  );
}
export function Classrooms({ assignments = false }) {
  const { t, data, refresh } = useStudio();
  const [modal, set] = useState("");
  return (
    <>
      <PageHead
        title={t(assignments ? "Assignments" : "My classrooms")}
        sub={t(
          assignments
            ? "View your deadlines, submissions, and feedback."
            : "Learn and build together in your institution.",
        )}
        action={
          !assignments &&
          (["admin", "lecturer"].includes(data.user.role) ? (
            <Btn variant="primary" icon="plus" onClick={() => set("create")}>
              {t("Create classroom")}
            </Btn>
          ) : (
            <Btn icon="plus" onClick={() => set("join")}>
              {t("Join classroom")}
            </Btn>
          ))
        }
      />
      <div className="surface">
        {assignments ? <AssignmentList /> : <ClassList />}
      </div>
      {modal && (
        <Modal
          title={t(modal === "create" ? "Create classroom" : "Join classroom")}
          close={() => set("")}
        >
          {modal === "create" ? (
            <Form
              label="Create classroom"
              onSubmit={async (b) => {
                const c = await api("classrooms", "POST", b);
                await refresh();
                set("");
                nav("classroom/" + c.id);
              }}
            >
              <Field label={t("Classroom name")}>
                <input name="name" required maxLength={100} />
              </Field>
              <Field label={t("Description")}>
                <textarea name="description" rows={3} />
              </Field>
            </Form>
          ) : (
            <Form
              label="Open invitation"
              onSubmit={(b) => {
                const value = b.invite.trim().split("/").pop();
                if (!/^[a-f0-9]{64}$/.test(value))
                  throw Error("Enter a valid invitation link or code.");
                set("");
                nav("invite/" + value);
              }}
            >
              <Field label={t("Invitation link or code")}>
                <input name="invite" required />
              </Field>
            </Form>
          )}
        </Modal>
      )}
    </>
  );
}
function AssignmentForm({ classId, existing, close, done }) {
  const { t, data, refresh } = useStudio();
  const [starter, setStarter] = useState(existing ? "keep" : "blank");
  const d = new Date(existing?.deadline || Date.now() + 7 * 86400000);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
  return (
    <Modal
      title={t(existing ? "Edit assignment" : "Create assignment")}
      close={close}
    >
      <Form
        label={existing ? "Save changes" : "Create assignment"}
        onSubmit={async (b) => {
          const payload = {
            ...b,
            deadline: new Date(b.deadline).getTime(),
            template: starter.startsWith("project/")
              ? "blank"
              : starter === "keep"
                ? "blank"
                : starter,
            project: starter.startsWith("project/") ? starter.slice(8) : null,
            keepStarter: starter === "keep",
          };
          const r = await api(
            existing
              ? "assignments/" + existing.id
              : "classrooms/" + classId + "/assignments",
            existing ? "PUT" : "POST",
            payload,
          );
          await refresh();
          close();
          done?.();
          if (!existing) nav("assignment/" + r.id);
        }}
      >
        <Field label={t("Assignment title")}>
          <input name="title" defaultValue={existing?.title} required />
        </Field>
        <Field label={t("Instructions")}>
          <textarea
            name="instructions"
            rows={4}
            defaultValue={existing?.instructions}
            required
          />
        </Field>
        <Field label={t("Deadline")}>
          <input
            type="datetime-local"
            name="deadline"
            required
            defaultValue={local}
          />
        </Field>
        <Field label={t("AI assistance policy")}>
          <select name="policy" defaultValue={existing?.policy || "learning"}>
            {Object.entries(modes).map(([k, v]) => (
              <option key={k} value={k}>
                {t(v)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("Starter project")}>
          <select value={starter} onChange={(e) => setStarter(e.target.value)}>
            {existing && (
              <option value="keep">{t("Keep current starter")}</option>
            )}
            {Object.entries(templateInfo).map(([k, v]) => (
              <option value={k} key={k}>
                {t(v.name)}
              </option>
            ))}
            {data.projects
              .filter((p) => !p.assignment)
              .map((p) => (
                <option value={"project/" + p.id} key={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </Field>
      </Form>
    </Modal>
  );
}
export function Classroom({ id }) {
  const { t, lang } = useStudio();
  const res = useLoad("classrooms/" + id);
  const [modal, set] = useState(""),
    [token, setToken] = useState("");
  if (res.error) return <LoadError {...res} />;
  if (!res.data) return <Busy />;
  const { classroom, manage, roster, assignments } = res.data;
  return (
    <>
      <LinkBtn to="classrooms">{t("All classrooms")}</LinkBtn>
      <PageHead
        title={classroom.name}
        sub={classroom.description}
        action={
          manage && (
            <Btn
              icon="users"
              onClick={() => {
                setToken("");
                set("invite");
              }}
            >
              {t("Invite student")}
            </Btn>
          )
        }
      />
      <section className="surface">
        <div className="panel-head">
          <h2>{t("Assignments")}</h2>
          {manage && (
            <Btn
              variant="primary"
              icon="plus"
              onClick={() => set("assignment")}
            >
              {t("Create assignment")}
            </Btn>
          )}
        </div>
        {assignments.length ? (
          assignments.map((a) => (
            <a className="data-row" key={a.id} href={"#/assignment/" + a.id}>
              <span className="tile amber">
                <Icon name="assignments" />
              </span>
              <span>
                <b>{a.title}</b>
                <small>
                  {t("Due")} {dateText(a.deadline, lang)} · {t(modes[a.policy])}
                </small>
              </span>
              <Icon name="right" />
            </a>
          ))
        ) : (
          <Empty
            title={t("No assignments yet")}
            detail={t("Published assignments will appear here.")}
          />
        )}
      </section>
      {manage && (
        <section className="surface info-block">
          <div className="panel-head">
            <h2>{t("Classroom roster and usage")}</h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {["Name", "Email", "Role", "Assignment AI requests"].map(
                    (x) => (
                      <th key={x}>{t(x)}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {roster.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.email}</td>
                    <td>{t(r.kind === "lecturer" ? "Lecturer" : "Student")}</td>
                    <td>{r.requests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {modal === "invite" && (
        <Modal title={t("Invite student")} close={() => set("")}>
          {token ? (
            <InviteLink token={token} />
          ) : (
            <Form
              label="Create invitation"
              onSubmit={async (b) =>
                setToken(
                  (await api("classrooms/" + id + "/invite", "POST", b)).token,
                )
              }
            >
              <Field label={t("Student email")}>
                <input type="email" name="email" required />
              </Field>
            </Form>
          )}
        </Modal>
      )}
      {modal === "assignment" && (
        <AssignmentForm classId={id} close={() => set("")} />
      )}
    </>
  );
}
function Review({ aid, sid, close, done }) {
  const { t, lang } = useStudio();
  const r = useLoad("assignments/" + aid + "/review/" + sid);
  const [tab, set] = useState("preview"),
    [file, setFile] = useState("index.html");
  return (
    <Modal title={t("Review submission")} wide close={close}>
      {r.error ? (
        <LoadError {...r} />
      ) : !r.data ? (
        <Busy />
      ) : (
        <>
          <h3>
            {r.data.name} · {r.data.student}
          </h3>
          <div className="segments">
            {["preview", "code", "activity"].map((k) => (
              <button
                className={tab === k ? "on" : ""}
                key={k}
                onClick={() => set(k)}
              >
                {t(
                  { preview: "Preview", code: "Code", activity: "Activity" }[k],
                )}
              </button>
            ))}
          </div>
          {tab === "preview" ? (
            <div className="review-preview">
              <Preview files={r.data.files} />
            </div>
          ) : tab === "code" ? (
            <>
              <select
                aria-label={t("Source file")}
                value={file}
                onChange={(e) => setFile(e.target.value)}
              >
                {Object.keys(r.data.files).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <pre className="source-read">{r.data.files[file]}</pre>
            </>
          ) : (
            <div className="review-log">
              {r.data.activity.length ? (
                r.data.activity.map((a, i) => (
                  <p key={i}>
                    {new Date(a.created).toLocaleString(
                      lang === "ms" ? "ms-MY" : "en-GB",
                    )}{" "}
                    · {t(modes[a.mode])} · {a.model} · {t(a.state)}
                  </p>
                ))
              ) : (
                <p>{t("No AI requests recorded for this assignment.")}</p>
              )}
            </div>
          )}
          <Form
            label="Save feedback"
            onSubmit={async (b) => {
              await api("assignments/" + aid + "/review/" + sid, "PATCH", {
                feedback: b.feedback,
                grade: b.grade === "" ? null : Number(b.grade),
              });
              done();
              close();
            }}
          >
            <Field label={t("Feedback")}>
              <textarea
                name="feedback"
                rows={3}
                defaultValue={r.data.feedback}
              />
            </Field>
            <Field label={t("Grade (0–100)")}>
              <input
                name="grade"
                type="number"
                min="0"
                max="100"
                defaultValue={r.data.grade ?? ""}
              />
            </Field>
          </Form>
        </>
      )}
    </Modal>
  );
}
export function Assignment({ id }) {
  const { t, lang, refresh } = useStudio();
  const r = useLoad("assignments/" + id);
  const [modal, set] = useState("");
  if (r.error) return <LoadError {...r} />;
  if (!r.data) return <Busy />;
  const { assignment: a, manage, submissions, project } = r.data;
  return (
    <>
      <LinkBtn to={"classroom/" + a.classroom}>{a.classroomName}</LinkBtn>
      <PageHead
        title={a.title}
        sub={
          t("Due") +
          " " +
          new Date(a.deadline).toLocaleString(lang === "ms" ? "ms-MY" : "en-GB")
        }
        action={
          manage && (
            <Btn icon="edit" onClick={() => set("edit")}>
              {t("Edit assignment")}
            </Btn>
          )
        }
      />
      <div className="surface pad">
        <span className="pill">{t(modes[a.policy])}</span>
        <h2>{t("Instructions")}</h2>
        <p className="preline">{a.instructions}</p>
        <div className="notice">
          <Icon name="info" />
          <span>
            {t(modeText[a.policy])}{" "}
            {t(
              "Your lecturer can see your submitted files and assignment AI request times, models, modes, and statuses. Personal projects and conversations stay private.",
            )}
          </span>
        </div>
        {!manage && (
          <div className="actions">
            <Form
              label={project ? "Open assignment project" : "Start assignment"}
              icon="play"
              onSubmit={async () => {
                const p = await api("assignments/" + id + "/start", "POST");
                await refresh();
                nav("project/" + p.id);
              }}
            />
            {project && !submissions.length && (
              <Btn icon="submit" onClick={() => set("submit")}>
                {t("Submit snapshot")}
              </Btn>
            )}
          </div>
        )}
      </div>
      <section className="surface info-block">
        <div className="panel-head">
          <h2>{t(manage ? "Submissions" : "My submission")}</h2>
        </div>
        {submissions.length ? (
          submissions.map((s) => (
            <div className="data-row" key={s.id}>
              <span className="tile blue">
                <Icon name="submit" />
              </span>
              <span>
                <b>{s.student}</b>
                <small>
                  {t("Submitted")} {dateText(s.created, lang)}
                  {s.grade != null ? " · " + s.grade + "/100" : ""}
                </small>
                {s.feedback && <p>{s.feedback}</p>}
              </span>
              {manage && <Btn onClick={() => set(s.id)}>{t("Review")}</Btn>}
            </div>
          ))
        ) : (
          <Empty
            title={t("No submissions yet")}
            detail={t("Submitted project snapshots will appear here.")}
          />
        )}
      </section>
      {modal === "edit" ? (
        <AssignmentForm existing={a} close={() => set("")} done={r.reload} />
      ) : modal === "submit" ? (
        <Modal title={t("Submit project snapshot?")} close={() => set("")}>
          <Form
            label="Submit snapshot"
            onSubmit={async () => {
              await api("assignments/" + id + "/submit", "POST");
              await refresh();
              set("");
              r.reload();
            }}
          >
            <p>
              {t(
                "Your lecturer will receive a fixed copy of your saved files and assignment activity. Each assignment accepts one submission.",
              )}
            </p>
          </Form>
        </Modal>
      ) : modal ? (
        <Review aid={id} sid={modal} close={() => set("")} done={r.reload} />
      ) : null}
    </>
  );
}
