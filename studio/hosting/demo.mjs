// A small no-login poll. Import the source files in Studio or submit the
// identical payload to the signed-in account's deployment endpoint.
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export async function demo() {
  const names = ["index.html", "app.js", "style.css", "data/poll.json"];
  return {
    projectId: "buma-serverless-poll",
    name: "The Kopitiam Poll",
    template: "blank",
    revision: 1,
    subdomain: "demo",
    mode: "serverless",
    assets: {},
    files: Object.fromEntries(
      await Promise.all(
        names.map(async (name) => [
          name,
          await readFile(new URL("./demo/" + name, import.meta.url), "utf8"),
        ]),
      ),
    ),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const code = process.env.BUMA_DEPLOY_CODE;
  if (!code || !/^[a-zA-Z0-9_-]{32,128}$/.test(code))
    throw new Error("Set a one-time Buma deployment code.");
  const subdomain = process.env.BUMA_DEMO_SUBDOMAIN;
  if (
    !subdomain ||
    subdomain === "demo" ||
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)
  )
    throw new Error("Choose an available BUMA_DEMO_SUBDOMAIN. The demo address is reserved for Platform.");
  const response = await fetch(
    "https://platform.buma-ai.com/api/deployment/publish",
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: {
        authorization: "Bearer " + code,
        "content-type": "application/json",
      },
      body: JSON.stringify({ ...(await demo()), subdomain }),
    },
  );
  if (!response.ok)
    throw new Error("Platform refused the demo (" + response.status + ")");
  const reply = await response.json();
  if (reply.url !== `https://${subdomain}.haxlabs.cloud` || reply.mode !== "serverless")
    throw new Error("Unexpected deployment result.");
  console.log("Demo submitted. Verify its release in Buma Platform.");
}
