export function schemaAuthoringGuide(language = "en") {
  const malay = language === "ms";
  const example = {
    version: 1,
    tables: {
      attendance: {
        label: malay ? "Kehadiran" : "Attendance",
        access: "private",
        fields: {
          day: { type: "date", required: true },
          status: {
            type: "enum",
            choices: ["hadir", "tidak_hadir"],
            required: true,
          },
        },
      },
    },
  };
  return [
    malay
      ? "## Bina jadual untuk fungsi baharu"
      : "## Create a table for a new feature",
    malay
      ? "Dalam mod Pembangun, minta AI menambah jadual, halaman, pautan navigasi dan skrip borang dalam cadangan yang sama. Untuk projek kelas, cuba “Tambah rekod kehadiran peribadi mengikut tarikh dan paparkan sejarah saya. Tambah juga jadual tugasan yang boleh diterbitkan oleh pentadbir dan dibaca oleh pelajar.”"
      : "In Developer mode, ask the AI for the table, page, navigation link and form script in one proposal. For a class project, try “Add attendance by date with a personal history. Add assignments that administrators can publish and students can read.”",
    malay
      ? "Takrifkan struktur di `database/schema.json`. Setiap nama jadual dan medan menjadi sebahagian daripada kontrak aplikasi. Tambah jadual atau medan pilihan untuk mengembangkan skema sedia ada."
      : "Declare the structure in `database/schema.json`. The table and field names are part of the application contract. Extend an existing schema by adding tables or optional fields.",
    "~~~json\n" + JSON.stringify(example, null, 2) + "\n~~~",
    malay
      ? "Jenis medan ialah text, integer, number, boolean, date, datetime dan enum. Akses private memberikan ahli rekod sendiri. Untuk members, ahli boleh membaca dan pentadbir menulis. Untuk public, pelawat boleh membaca dan pentadbir menulis. Akses admin dikhaskan kepada pentadbir aplikasi. Gunakan sesi log masuk aplikasi untuk mengenal pasti pengguna."
      : "Field types are text, integer, number, boolean, date, datetime and enum. Use private for a member’s own records, members for signed-in readers and admin writers, public for public readers and admin writers, or admin for application administrators. Use the application sign-in session to identify the current member.",
    "~~~js\n" +
      "const { row } = await StudioApp.request('tables.create', { table: 'attendance', data: { day: '2026-12-06', status: 'hadir' } });\n" +
      "const { rows } = await StudioApp.request('tables.list', { table: 'attendance', limit: 20, offset: 0 });\n" +
      "~~~",
    malay
      ? "Untuk tables.update, hantar table, id, version dan data. Untuk tables.delete, hantar table, id dan version. Semak perubahan dalam panel AI, luluskan dan uji borang dalam pratonton. Selepas Deploy, gunakan Pangkalan data → pangkalan data langsung untuk memeriksa rekod pada URL aplikasi."
      : "For tables.update send table, id, version and data. For tables.delete send table, id and version. Review and approve the AI proposal, then test the form in Preview. After deployment, open the live environment in Database to inspect records from the published URL.",
  ].join("\n\n");
}

export const schemaInstructions =
  "For a feature needing its own persistent structure, propose database/schema.json and the actual linked HTML/JavaScript UI as one reviewed change. " +
  'The manifest is {"version":1,"tables":{"attendance":{"label":"Attendance","access":"private","fields":{"day":{"type":"date","required":true},"status":{"type":"enum","choices":["present","absent"],"required":true}}}}}. ' +
  "Field types: text, integer, number, boolean, date, datetime, enum. Use a lower-case snake_case identifier for every table and field. " +
  "Choose private for signed-in member-owned rows, members for signed-in readers and app-admin writers, admin for app administrators, public for public readers and app-admin writers. " +
  "Use the current app login and session role. Never accept an identity, project or stage from a form. " +
  "Call StudioApp.request('tables.list',{table,limit,offset}) to get {rows,total,limit,offset}. Each row has id, data and version. " +
  "Call tables.create with {table,data} and tables.update with {table,id,version,data}; each returns {row}. Call tables.delete with {table,id,version}. " +
  "Handle validation and stale-version errors in the UI. Preserve existing definitions and data when extending a table. " +
  "The owner can review the proposal, test preview rows, deploy the schema and manage live records in Database. A ZIP carries the schema and starts with clean application data. The host builds tables from the schema manifest. Store illustrative SQL queries under database/. ";
