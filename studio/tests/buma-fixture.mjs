// A test Platform, injected through the same interface as Studio's HTTPS client.
import { createBumaAuth } from "../server/buma-auth.mjs";
import { digest, token } from "../server/core.js";

const requests = new Map();
const sessions = new Map();
export async function simulatedPlatform(action, body, approve, store = sessions) {
  if (action === "start") {
    const handle = token(),
      device = token();
    requests.set(handle, { device });
    return { handle, device, expires_in: 300 };
  }
  if (action === "status") {
    if (store.has(body.link)) return store.get(body.link);
    throw Object.assign(new Error("Expired"), { status: 410 });
  }
  const ticket = requests.get(body.handle);
  if (!ticket || body.device !== ticket.device)
    throw new Error("Invalid device");
  const profile = ticket.profile || (await approve?.(body.handle));
  if (!profile) return { status: "pending" };
  requests.delete(body.handle);
  const result = {
    uid: (await digest(profile.email)).slice(0, 32),
    display_name: profile.name || "Test User",
    expires_in: 28800,
    ...profile,
  };
  store.set(body.link, result);
  return { status: "approved", ...result };
}

export const testBuma = () => createBumaAuth(simulatedPlatform);
export function approveSignIn(handle, profile) {
  requests.get(handle).profile = profile;
}

export async function signAs(
  call,
  email,
  name = "Test User",
  keepConnections = false,
) {
  if (!(await call("auth/session")).user)
    await call("auth/guest", "POST", {}, 201);
  const { handle } = await call("auth/buma-start", "POST", {});
  approveSignIn(handle, { email, name });
  return call("auth/buma-poll", "POST", {
    handle,
    confirm: true,
    keepConnections,
  });
}
