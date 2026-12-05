import path from "node:path";
import { localDatabase, root } from "../server/local-db.mjs";
import { createInvite } from "../server/classrooms.js";
import { dbOps } from "../server/core.js";
const s = localDatabase(process.env.STUDIO_DATA_DIR || path.join(root, "data"));
try {
  const invite = await createInvite(
    dbOps(s.DB),
    "personal",
    process.argv[2],
    "admin",
  );
  console.log(
    "Open this single-use administrator invitation with the matching account within seven days.",
  );
  console.log(
    (process.env.PUBLIC_ORIGIN ||
      "http://127.0.0.1:" + (process.env.PORT || 4173)) +
      "/#/invite/" +
      invite.token,
  );
} finally {
  s.close();
}
