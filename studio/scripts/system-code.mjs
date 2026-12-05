import { fileURLToPath } from "node:url";
import { issueSystemCode } from "./installation-control.mjs";

const folder =
  process.env.STUDIO_DATA_DIR ||
  fileURLToPath(new URL("../data", import.meta.url));
console.log(issueSystemCode(folder));
