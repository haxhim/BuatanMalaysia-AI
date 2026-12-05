// Local operator commands for an exported app. They use the same live account operations as Studio.
import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { localDatabase, root } from "../server/local-db.mjs";
import { check, dbOps } from "../server/core.js";
import { ensurePresets, managePreset } from "../server/project-presets.js";
import { tableRows, mutateRow } from "../server/project-database.js";

const args = process.argv.slice(2);
const usage = [
  "npm run members -- presets",
  "npm run members -- preset [--slot admin|user]",
  "npm run members -- rotate-preset | restore-preset [--slot admin|user]",
  "npm run members -- list [offset]",
  'npm run members -- add "email" "name" [--role user|admin]',
  'npm run members -- edit <id> [--name "name"] [--email "email"] [--role user|admin]',
  "npm run members -- password <id>",
  "npm run members -- remove <id>",
].join("\n");
const print = (data) =>
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");

async function readPassword(ms) {
  // A TTY prompt suppresses echo. With a pipe, only the first line is consumed.
  const terminal = Boolean(process.stdin.isTTY);
  const silent = new Writable({
    write(_chunk, _encoding, next) {
      next();
    },
  });
  const reader = createInterface({
    input: process.stdin,
    output: silent,
    terminal,
  });
  const interrupt = new AbortController();
  reader.on("SIGINT", () => interrupt.abort());
  try {
    if (terminal) {
      process.stderr.write(ms ? "Kata laluan baharu: " : "New password: ");
      return await reader.question("", { signal: interrupt.signal });
    }
    for await (const line of reader) return line;
    return "";
  } finally {
    reader.close();
    if (terminal) process.stderr.write("\n");
  }
}

function editValues(options) {
  const values = {};
  for (let i = 0; i < options.length; i += 2) {
    const key = options[i];
    check(
      ["--email", "--name", "--role"].includes(key) &&
        options[i + 1] !== undefined &&
        !Object.hasOwn(values, key.slice(2)),
      400,
      usage,
    );
    values[key.slice(2)] = options[i + 1];
  }
  check(Object.keys(values).length, 400, usage);
  return values;
}

async function command(ctx, ms) {
  const [action, ...rest] = args;
  const presets = await ensurePresets(ctx);
  check(
    presets.some((item) => item.supported),
    400,
    ms
      ? "Projek ini tiada log masuk ahli atau pelanggan."
      : "This project has no member or customer login.",
  );
  if (action === "presets") {
    check(!rest.length, 400, usage);
    return print(
      presets.map(({ slot, role, id, name, email, active, canReveal }) => ({
        slot,
        role,
        id,
        name,
        email,
        active,
        canReveal,
      })),
    );
  }
  let current = presets[0],
    slot = current.slot;
  const option = rest.indexOf("--slot");
  if (option !== -1) {
    check(
      ["preset", "rotate-preset", "restore-preset"].includes(action),
      400,
      usage,
    );
    slot = rest[option + 1];
    current = presets.find((item) => item.slot === slot);
    check(current, 400, usage);
    rest.splice(option, 2);
  }
  if (["preset", "rotate-preset", "restore-preset"].includes(action)) {
    check(!rest.length, 400, usage);
    if (action === "preset") {
      check(
        current.active,
        409,
        ms
          ? "Tiada akaun permulaan aktif. Gunakan restore-preset."
          : "There is no active preset. Use restore-preset.",
      );
      check(
        current.canReveal,
        409,
        ms
          ? "Kata laluan penjanaan telah dilihat atau ditukar. Gunakan rotate-preset."
          : "The generated password has been viewed or changed. Use rotate-preset.",
      );
    }
    const operation = {
      preset: "reveal",
      "rotate-preset": "reset",
      "restore-preset": "create",
    }[action];
    const result = await managePreset(ctx, operation, current.version, slot);
    return print({
      id: result.preset.id,
      name: result.preset.name,
      email: result.preset.email,
      password: result.password,
    });
  }
  if (action === "list") {
    const offset = Number(rest[0] || 0);
    check(
      rest.length <= 1 && Number.isSafeInteger(offset) && offset >= 0,
      400,
      usage,
    );
    const { rows, total, limit } = await tableRows(ctx, "members", {
      offset,
      limit: 40,
    });
    return print({
      total,
      offset,
      limit,
      rows: rows.map(({ id, name, email, role, created }) => ({
        id,
        name,
        email,
        role,
        created,
        preset: presets.some((preset) => preset.id === id),
      })),
    });
  }
  if (action === "add") {
    check(
      rest.length === 2 ||
        (rest.length === 4 &&
          rest[2] === "--role" &&
          ["admin", "user"].includes(rest[3])),
      400,
      usage,
    );
    const values = {
      name: rest[1],
      email: rest[0],
      password: await readPassword(ms),
    };
    if (rest[3]) values.role = rest[3];
    await mutateRow(ctx, "members", "POST", null, { values });
    return print({ ok: true });
  }
  const [member, ...options] = rest;
  check(member && ["edit", "password", "remove"].includes(action), 400, usage);
  const values = action === "edit" ? editValues(options) : {};
  check(action === "edit" || !options.length, 400, usage);
  const row = await ctx.db.one(
    "SELECT version FROM app_members WHERE id=? AND project=? AND stage=? AND deleted=0",
    member,
    ctx.pid,
    ctx.stage,
  );
  check(row, 404, ms ? "Akaun tidak ditemui." : "Account unavailable.");
  if (action === "password") values.password = await readPassword(ms);
  await mutateRow(
    ctx,
    "members",
    action === "remove" ? "DELETE" : "PATCH",
    member,
    { version: row.version, values },
  );
  print({ ok: true });
}

async function main() {
  if (!args.length || ["-h", "--help", "help"].includes(args[0])) {
    process.stdout.write(usage + "\n");
    return;
  }
  const data = process.env.APP_DATA_DIR || path.join(root, ".app-state");
  const exists = await access(path.join(data, "studio.sqlite")).then(
    () => true,
    () => false,
  );
  check(
    exists,
    400,
    "Run npm start or npm run db:init in this installation first. / Jalankan npm start atau npm run db:init dahulu.",
  );
  const state = localDatabase(data);
  try {
    const db = dbOps(state.DB),
      project = await db.one(
        "SELECT p.id AS pid,p.template,d.files FROM projects p JOIN deployments d ON d.project=p.id WHERE p.id='application' AND d.id='app'",
      );
    check(
      project,
      404,
      "This database does not contain this standalone application. Check APP_DATA_DIR. / Semak APP_DATA_DIR.",
    );
    const metadata = JSON.parse(
      await readFile(path.join(root, "app.json"), "utf8"),
    );
    await command(
      {
        db,
        env: state,
        pid: project.pid,
        stage: "live",
        files: JSON.parse(project.files),
        template: project.template,
      },
      metadata.language === "ms",
    );
  } finally {
    state.close();
  }
}
try {
  await main();
} catch (error) {
  process.stderr.write(
    (error.status
      ? error.message
      : "The account operation could not be completed. / Operasi akaun gagal.") +
      "\n",
  );
  process.exitCode = 1;
}
