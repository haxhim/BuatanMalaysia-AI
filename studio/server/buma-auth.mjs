import { check, digest, emailOf, fail, now, token } from "./core.js";

const platform = "https://platform.buma-ai.com";
const expired = "This sign-in has expired. Start again.";
const unavailable =
  "Cannot reach Buma Platform. Check your connection and try again.";
const validCode = (v) => typeof v === "string" && /^[0-9a-f]{64}$/.test(v);

// The Platform receives a scoped status proof, never the Studio session cookie.
const proof = (raw) => digest("studio-status:" + raw);

async function post(action, body) {
  let response;
  try {
    response = await fetch(platform + "/api/studio/" + action, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    fail(503, unavailable);
  }
  if (response.status === 401 || response.status === 410) fail(410, expired);
  if (response.status === 403) fail(403, "Sign-in was declined in Buma.");
  if (response.status === 429)
    fail(429, "Too many attempts. Please try again later.");
  check(response.ok, 503, unavailable);
  return response.json().catch(() => fail(503, unavailable));
}

function identity(result) {
  check(
    typeof result.uid === "string" &&
      /^[a-f0-9]{32}$/.test(result.uid) &&
      Number.isSafeInteger(result.expires_in) &&
      result.expires_in > 0,
    502,
    unavailable,
  );
  return {
    external: "buma:" + result.uid,
    email: emailOf(result.email),
    name:
      typeof result.display_name === "string"
        ? result.display_name.trim().slice(0, 80)
        : "",
    expires: now() + Math.min(28800, result.expires_in) * 1000,
  };
}

export function createBumaAuth(send = post) {
  const pending = new Map();
  const checked = new Map();
  function prune() {
    for (const [key, flow] of pending)
      if (flow.until <= now()) pending.delete(key);
    for (const [key, until] of checked) if (until <= now()) checked.delete(key);
  }
  return {
    async start(session, intent) {
      prune();
      check(
        ["login", "register", "recover"].includes(intent),
        400,
        "Invalid sign-in request.",
      );
      const flow = { raw: token(), until: now() + 300000 };
      pending.set(session, flow);
      const result = await send("start", {});
      check(pending.get(session) === flow, 410, expired);
      check(
        validCode(result.handle) &&
          validCode(result.device) &&
          Number.isSafeInteger(result.expires_in) &&
          result.expires_in > 0,
        502,
        unavailable,
      );
      flow.handle = result.handle;
      flow.device = result.device;
      flow.until = Math.min(flow.until, now() + result.expires_in * 1000);
      return {
        handle: flow.handle,
        url:
          platform +
          "/?view=studio&intent=" +
          intent +
          "#studio=" +
          flow.handle,
        expires: flow.until,
      };
    },
    async poll(session, handle, finish) {
      prune();
      const flow = pending.get(session);
      check(
        validCode(handle) && flow?.handle === handle && !flow.busy,
        410,
        expired,
      );
      flow.busy = true;
      try {
        if (!flow.profile) {
          const result = await send("exchange", {
            handle,
            device: flow.device,
            link: await proof(flow.raw),
          });
          if (result.status === "pending") return null;
          check(result.status === "approved", 502, unavailable);
          flow.profile = identity(result);
        } else {
          // Local migration or guest import can require another user action.
          const profile = identity(
            await send("status", { link: await proof(flow.raw) }),
          );
          check(profile.external === flow.profile.external, 410, expired);
          flow.profile = profile;
        }
        const active = () =>
          check(
            pending.get(session) === flow && flow.until > now(),
            410,
            expired,
          );
        active();
        const response = await finish(flow.profile, flow.raw, active);
        if (response.status === 200) {
          pending.delete(session);
          checked.set(await digest(flow.raw), now() + 60000);
        }
        return response;
      } finally {
        flow.busy = false;
      }
    },
    cancel(session, handle) {
      if (!handle || pending.get(session)?.handle === handle)
        pending.delete(session);
      if (!handle) checked.delete(session);
    },
    async valid(session, raw, user) {
      if (checked.get(session) > now()) return true;
      prune();
      try {
        const profile = identity(
          await send("status", { link: await proof(raw) }),
        );
        if (profile.external !== user.external) return false;
        checked.set(session, now() + 60000);
        return true;
      } catch (err) {
        if (err.status === 410 || err.status === 403) return false;
        throw err;
      }
    },
  };
}
