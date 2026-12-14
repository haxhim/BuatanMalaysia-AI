import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { check, fail, id, now, token } from "./core.js";
import { cookieHash } from "./auth.js";
import { resource, signInAgain } from "./chatgpt-inference.mjs";

const issuer = "https://auth.openai.com";
const authorize = issuer + "/api/accounts/authorize";
const tokenURL = issuer + "/api/accounts/oauth/token";
const initial = "dynamic_agent_client";
const scopes = "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct";
const expired = "ChatGPT sign-in expired or was cancelled. Start again.";
const invalid = "Studio could not verify this ChatGPT sign-in. Start again.";
const network = "Could not reach OpenAI. Check your connection and try again.";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks.json"));
const terminal = new Set([
  "invalid_grant",
  "invalid_refresh_token",
  "token_expired",
  "refresh_token_expired",
  "refresh_token_invalidated",
  "refresh_token_reused",
]);

function installationID(folder) {
  const file = path.join(folder, "chatgpt-host-id");
  try {
    writeFileSync(file, "urn:uuid:" + id(), { mode: 0o600, flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const value = readFileSync(file, "utf8").trim();
  check(/^urn:uuid:[a-f0-9-]{36}$/.test(value), 500, invalid);
  return value;
}

const redirect = (location) =>
  new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store", "referrer-policy": "no-referrer" },
  });

// One ephemeral authorization per Studio session. A GET can deliver a code,
// but only the original workspace's POST can exchange it and link an account.
export function authorization(folder) {
  const pending = new Map();
  let host;
  return async (ctx, action, state, saved) => {
    const session = await cookieHash(ctx.req);
    check(session, 403, expired);
    const url = new URL(ctx.req.url);
    const callback = url.origin + "/api/connections/chatgpt/callback";
    if (action === "start") {
      host ||= installationID(folder);
      const verifier = token();
      const nonce = token();
      state = token();
      const query = new URLSearchParams({
        client_id: saved?.client || initial,
        ext_agent_host_id: host,
        response_type: "code",
        redirect_uri: callback,
        scope: scopes,
        resource,
        state,
        nonce,
        code_challenge_method: "S256",
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      });
      if (!saved) query.set("agent_name_hint", "Buma AI Studio");
      else {
        if (saved.idToken) query.set("id_token_hint", saved.idToken);
        if (saved.disabled) query.set("prompt", "consent");
      }
      const attempt = {
        state,
        nonce,
        verifier,
        callback,
        owner: ctx.u.id,
        cid: saved?.cid,
        revision: saved?.revision,
        client: saved?.client,
        subject: saved?.subject,
        location: authorize + "?" + query,
        expires: now() + 600000,
      };
      clearTimeout(pending.get(session)?.timer);
      pending.set(session, attempt);
      attempt.timer = setTimeout(() => {
        if (pending.get(session) === attempt) pending.delete(session);
      }, 600000).unref();
      return { state };
    }
    const item = pending.get(session);
    check(
      item &&
        item.state === state &&
        item.owner === ctx.u.id &&
        item.callback === callback &&
        item.expires > now(),
      400,
      expired,
    );
    if (action === "authorize") {
      check(item.location, 400, expired);
      const response = redirect(item.location);
      delete item.location;
      return response;
    }
    if (action === "callback") {
      check(!item.location && !item.result, 400, expired);
      const params = url.searchParams;
      const client = params.get("client_id") ?? item.client;
      const code = params.get("code");
      const valid =
        !params.has("error") &&
        code &&
        client &&
        client !== initial &&
        (!item.client || item.client === client) &&
        ["client_id", "code", "state"].every((k) => params.getAll(k).length <= 1);
      item.result = valid
        ? { code, client }
        : {
            error: params.get("error") === "access_denied" ? expired : invalid,
          };
      return redirect("/#/chatgpt-return");
    }
    if (action === "finish" && !item.result) return { pending: true };
    clearTimeout(item.timer);
    pending.delete(session);
    if (action === "cancel") return { cancelled: true };
    const { client, code, error } = item.result;
    check(!error, 400, error);
    const grant = await exchange({
      grant_type: "authorization_code",
      code,
      client_id: client,
      code_verifier: item.verifier,
      redirect_uri: item.callback,
    });
    let payload;
    try {
      ({ payload } = await jwtVerify(grant.id_token, keys, {
        issuer,
        audience: client,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "sub", "nonce"],
      }));
    } catch {
      fail(400, invalid);
    }
    check(
      payload.nonce === item.nonce &&
        typeof payload.sub === "string" &&
        payload.sub &&
        (!item.subject || payload.sub === item.subject) &&
        (!payload.azp || payload.azp === client),
      400,
      invalid,
    );
    const account = {
      client,
      subject: payload.sub,
      idToken: grant.id_token,
      email: typeof payload.email === "string" ? payload.email.slice(0, 254) : "",
      ...credentials(grant),
    };
    return { cid: item.cid, revision: item.revision, account };
  };
}

async function exchange(fields) {
  let res;
  try {
    res = await fetch(tokenURL, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      body: new URLSearchParams({ ...fields, resource }),
    });
  } catch {
    fail(502, network);
  }
  const result = await res.json().catch(() => null);
  if (fields.grant_type === "refresh_token" && terminal.has(result?.error)) return null;
  check(res.ok && result && !result.error, 502, res.status >= 500 ? network : invalid);
  return result;
}

function credentials(grant, current = {}) {
  const granted = typeof grant.scope === "string" ? grant.scope.split(/\s+/) : current.scopes || [];
  const disabled =
    !granted.includes("chatgpt.tokens.use.direct") || !granted.includes("resource.invoke");
  if (!disabled) {
    check(
      grant.token_type?.toLowerCase() === "bearer" &&
        typeof grant.access_token === "string" &&
        grant.access_token &&
        Number.isFinite(grant.expires_in) &&
        grant.expires_in > 0,
      502,
      invalid,
    );
  }
  return {
    scopes: granted,
    disabled,
    access: disabled ? undefined : grant.access_token,
    refresh: grant.refresh_token || current.refresh,
    expires: now() + (grant.expires_in || 0) * 1000,
  };
}

export function signedOut({ client, subject, email, welcomed, modelName }) {
  return { client, subject, email, welcomed, modelName, signedOut: true };
}

export async function renew(account) {
  if (!account.refresh) return signedOut(account);
  const grant = await exchange({
    grant_type: "refresh_token",
    client_id: account.client,
    refresh_token: account.refresh,
  });
  if (!grant) return signedOut(account);
  return { ...account, ...credentials(grant, account) };
}

export function requireGrant(account) {
  check(!account.signedOut, 409, signInAgain);
  check(
    !account.disabled && account.access,
    409,
    "Enable ChatGPT plan usage in AI connections or choose another connection.",
  );
}

export async function revoke(account) {
  if (!account.refresh) return true;
  for (let i = 0; i < 2; i++) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 400));
    try {
      const options = { redirect: "error", signal: AbortSignal.timeout(5000) };
      const discovery = await fetch(issuer + "/.well-known/openid-configuration", options);
      if (discovery.status >= 500) continue;
      const config = await discovery.json();
      const endpoint = new URL(config.revocation_endpoint);
      if (!discovery.ok || config.issuer !== issuer || endpoint.origin !== issuer) return false;
      const res = await fetch(endpoint, {
        ...options,
        method: "POST",
        body: new URLSearchParams({
          token: account.refresh,
          token_type_hint: "refresh_token",
          client_id: account.client,
        }),
      });
      if (res.status < 500) return res.status === 200;
    } catch {
      /* Sign-out still clears local credentials if OpenAI is offline. */
    }
  }
  return false;
}
