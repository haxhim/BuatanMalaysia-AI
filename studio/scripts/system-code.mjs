import { fileURLToPath } from "node:url";
import { issueSystemCode } from "./installation-control.mjs";

const folder =
  process.env.STUDIO_DATA_DIR ||
  fileURLToPath(new URL("../data", import.meta.url));
if (process.argv[2] === "--automatic-updates") {
  const mode = process.argv[3];
  if (mode !== "on" && mode !== "off")
    throw new Error("Use --automatic-updates on or --automatic-updates off.");
  const { setAutomaticUpdates } = await import("./studio-updates.mjs");
  await setAutomaticUpdates(folder, mode === "on");
  console.log("Automatic updates " + mode);
} else {
  console.log(issueSystemCode(folder));
}
