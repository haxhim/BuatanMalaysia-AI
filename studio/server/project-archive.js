import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { artworkIn } from "../public/app-files.js";
import { sourceEntries } from "./project-media.js";
import { id } from "./core.js";
import { projectLoginFile } from "./project-presets.js";
import { existingProjectSchema } from "../shared/project-schema.js";
import { databaseOperatorGuide } from "../shared/project-guide.js";
function projectSeedSQL(files, meta) {
  const literal = (s) => "'" + String(s).replaceAll("'", "''") + "'";
  return (
    "-- Apply to database/starter.sqlite to synchronize the exported source.\n" +
    "UPDATE projects SET name=" +
    literal(meta.name) +
    ", description=" +
    literal(meta.description || "") +
    ", template=" +
    literal(meta.template || "blank") +
    ", files=" +
    literal(JSON.stringify(files)) +
    " WHERE id='application';\n" +
    "UPDATE deployments SET files=(SELECT files FROM projects WHERE id='application') WHERE project='application';\n"
  );
}

export function sourceLanguage(files, fallback = "en") {
  const language = files["index.html"]?.match(
    /<html\b[^>]*\blang\s*=\s*["'](ms|en)(?:-[\w-]+)?["']/i,
  )?.[1];
  return language ? language.toLowerCase() : fallback === "ms" ? "ms" : "en";
}
const baseTemplates = new Set([
  "membership",
  "system",
  "corporate",
  "sales",
  "shop",
  "blank",
]);
function starterName(files, meta, fallback) {
  const key = baseTemplates.has(meta.template) ? meta.template : "blank";
  return (
    "starters/" +
    key +
    "-" +
    sourceLanguage(files, meta.language || fallback) +
    ".sqlite"
  );
}
export async function starterDatabase(files, meta, ctx) {
  const filename = starterName(files, meta, ctx.language);
  const entries = unzipSync(new Uint8Array(await ctx.env.loadAppKit()), {
    filter: (entry) => entry.name === filename,
  });
  const bytes = ctx.env.prepareStarterDatabase
    ? await ctx.env.prepareStarterDatabase(
        entries[filename],
        projectSeedSQL(files, meta),
      )
    : entries[filename];
  return new Response(bytes, {
    headers: {
      "content-type": "application/vnd.sqlite3",
      "content-disposition": 'attachment; filename="starter.sqlite"',
      "cache-control": "no-store",
    },
  });
}
export async function projectArchive(files, metadata, ctx, sourceOnly = false) {
  const language = sourceLanguage(files, metadata.language || ctx.language);
  const template = baseTemplates.has(metadata.template)
    ? metadata.template
    : "blank";
  const example = starterName(files, metadata, ctx.language);
  const art = new Set(artworkIn(files).map((ref) => "_host" + ref));
  const font = [...art].some((entry) => entry.startsWith("_host/art/fonts/"));
  const entries = {},
    source = await sourceEntries(ctx.db, files);
  const kit = ctx.env.loadAppKit
    ? unzipSync(new Uint8Array(await ctx.env.loadAppKit()), {
        filter: (entry) => {
          if (entry.name.startsWith("starters/"))
            return !sourceOnly && entry.name === example;
          if (entry.name.startsWith("_host/art/"))
            return (
              art.has(entry.name) ||
              (font && entry.name.endsWith("-LICENSE.txt"))
            );
          return !sourceOnly;
        },
      })
    : {};
  for (const [name, contents] of Object.entries(kit)) {
    if (name === example) entries["database/starter.sqlite"] = contents;
    else if (sourceOnly && name.startsWith("_host/art/"))
      entries[name.slice(6)] = contents;
    else entries[name] = contents;
  }
  for (const [name, bytes] of Object.entries(source))
    entries[(sourceOnly ? "" : "source/") + name] = bytes;
  if (!sourceOnly) {
    const seed = projectSeedSQL(files, metadata);
    entries["database/seed.sql"] = strToU8(seed);
    if (ctx.env.prepareStarterDatabase)
      entries["database/starter.sqlite"] = await ctx.env.prepareStarterDatabase(
        entries["database/starter.sqlite"],
        seed,
      );
    for (const ref of art) {
      const local = ref.slice(6);
      if (source[local]) entries[ref] = source[local];
    }
    for (const local of Object.keys(source).filter((name) =>
      /^art\/fonts\/[a-z-]+-LICENSE\.txt$/.test(name),
    ))
      entries["_host/" + local] = source[local];
    const meta = {
      format: "buatanmalaysia-template",
      version: 1,
      name: metadata.name,
      description: metadata.description || "",
      template,
      language,
    };
    entries["app.json"] = strToU8(JSON.stringify(meta, null, 2) + "\n");
    const composeName =
      String(metadata.id || id())
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "")
        .slice(0, 54) || "app";
    entries["compose.yaml"] = strToU8(
      "name: buatan-" + composeName + "\n" + strFromU8(kit["compose.yaml"]),
    );
    const pathInfo =
      language === "ms"
        ? "Sumber aplikasi berada di source/. Jalankan docker compose up --build -d --wait dan buka http://127.0.0.1:4174/. Untuk melihat port, jalankan docker compose port app 4174."
        : "Application paths below are relative to source/. Run docker compose up --build -d --wait and open http://127.0.0.1:4174/. To check the port run docker compose port app 4174.";
    const dbGuide = databaseOperatorGuide(
      language,
      Boolean(projectLoginFile(files) || Object.keys(existingProjectSchema(files)?.tables || {}).length),
    );
    const pages = Object.keys(files).filter((name) => name.endsWith(".html"));
    const tasks = Object.keys(files).filter(
      (name) =>
        /\.(css|js)$/.test(name) ||
        name.startsWith("data/") ||
        name.startsWith("database/"),
    );
    const fallback =
      language === "ms"
        ? "## Peta sumber\n\nHalaman dan fail fungsi di bawah merujuk kepada snapshot eksport. Buka index.html, ikuti pautan relatif, kemudian semak pengendali peristiwa dan panggilan StudioApp.request dalam skrip berkaitan.\n\n"
        : "## Source map\n\nThese pages and working files belong to this exported revision. Start at index.html, follow the relative links, then trace the event listeners and StudioApp.request calls in the scripts.\n\n";
    entries["AGENTS.md"] = strToU8(
      "# " +
        metadata.name +
        "\n\n" +
        pathInfo +
        "\n\n" +
        ((files["AGENTS.md"] || "").includes(dbGuide) ? "" : dbGuide + "\n\n") +
        (files["AGENTS.md"] ||
          fallback +
            [...pages, ...tasks].map((name) => "- source/" + name).join("\n") +
            "\n\n" +
            (files["README.md"] || "")),
    );
    entries["README.md"] = strToU8(
      "# " +
        metadata.name +
        "\n\n" +
        pathInfo +
        "\n\n" +
        dbGuide +
        "\n\n" +
        (files["README.md"] ? "[Project README](source/README.md) · " : "") +
        "[AGENTS.md](AGENTS.md) · [SQLite](database/starter.sqlite) · [SQL](database/schema.sql)\n\n" +
        strFromU8(kit["README.md"]).replaceAll(
          "[Project README](source/README.md) · ",
          "",
        ),
    );
  }
  const slug =
    String(metadata.name || "project")
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "project";
  return new Response(zipSync(entries, { level: 6 }), {
    headers: {
      "content-type": "application/zip",
      "cache-control": "no-store",
      "content-disposition":
        'attachment; filename="' +
        slug +
        (sourceOnly ? "-source" : "-template") +
        '.zip"',
    },
  });
}
