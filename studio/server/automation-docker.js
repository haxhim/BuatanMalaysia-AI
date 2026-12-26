import { zipSync, strToU8, unzipSync } from "fflate";
import { validateWorkflow } from "../shared/automation.js";
import { check } from "./core.js";

// A portable graph is data. Never interpolate user text into shell scripts,
// Compose, the Ansible playbook, image instructions or service configuration.
export async function dockerPreset(ctx, value) {
  const workflow = validateWorkflow(value, { runnable: true, sample: true });
  for (const node of workflow.nodes) {
    if (node.type === "order" || node.type === "enquiry")
      node.config = { projectId: "" };
  }
  check(
    ctx.env.loadAutomationKit,
    503,
    "Docker preset unavailable. Rebuild Studio.",
  );
  const files = unzipSync(new Uint8Array(await ctx.env.loadAutomationKit()));
  const language = ctx.language === "ms" ? "ms" : "en";
  files["workflow.json"] = strToU8(
    JSON.stringify({ version: 1, language, workflow }, null, 2) + "\n",
  );
  return new Response(zipSync(files, { level: 6 }), {
    headers: {
      "cache-control": "private, no-store",
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="Buma-Automation.zip"',
      "x-content-type-options": "nosniff",
    },
  });
}
