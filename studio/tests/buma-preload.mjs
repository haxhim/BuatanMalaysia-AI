// Loaded only by isolated test hosts via Node's --import option.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { simulatedPlatform } from "./buma-fixture.mjs";
if (process.env.NODE_ENV !== "test" || !process.env.STUDIO_DATA_DIR)
  throw new Error("An isolated Studio host is required.");
// The simulated Platform must outlive Studio when the smoke test restarts it.
const file = process.env.TEST_STUDIO_SESSIONS;
const sessions = new Map(
  file && existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [],
);
const original = globalThis.fetch;
const platform = "https://platform.buma-ai.com/api/studio/";
globalThis.fetch = async (input, init) => {
  if (typeof input !== "string" || !input.startsWith(platform))
    return original(input, init);
  const response = await simulatedPlatform(
    input.slice(platform.length),
    JSON.parse(init.body),
    async (handle) => {
      if (!process.env.TEST_STUDIO_BROWSER)
        return { email: "operator@fixture.invalid" };
      const origin = new URL(process.env.PROVIDER_ORIGINS);
      if (origin.hostname !== "127.0.0.1")
        throw new Error("Use a loopback fixture");
      return (
        await original(origin.origin + "/studio-fixture/" + handle)
      ).json();
    },
    sessions,
  );
  if (file && response.status === "approved")
    writeFileSync(file, JSON.stringify([...sessions]), { mode: 0o600 });
  return Response.json(response);
};
