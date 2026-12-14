// Test-only OpenAI endpoints. The browser suite preloads this module in its
// temporary server. A code carries the nonce from the simulated consent page.
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const issuer = "https://auth.openai.com";
const resource = "https://api.openai.com/v1";
const { publicKey, privateKey } = await generateKeyPair("RS256");
const key = { ...(await exportJWK(publicKey)), kid: "test" };
export const fixture = { calls: [], subject: "fixture", lifetime: 3600 };
const original = globalThis.fetch;

export function stream(...events) {
  return new Response(
    events
      .map((event) => "event: " + event.type + "\r\ndata: " + JSON.stringify(event) + "\r\n\r\n")
      .join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

export function completed(item) {
  return stream(
    { type: "response.output_item.done", item },
    {
      type: "response.completed",
      response: {
        id: "resp_test",
        created_at: Math.floor(Date.now() / 1000),
        status: "completed",
        output: [item],
        usage: { input_tokens: 10, output_tokens: 2 },
      },
    },
  );
}

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (![issuer, "https://api.openai.com"].includes(url.origin)) return original(input, init);
  const path = url.pathname;
  fixture.calls.push(path);
  if (path === "/.well-known/jwks.json") return Response.json({ keys: [key] });
  assert.equal(init.redirect, "error");
  if (path === "/.well-known/openid-configuration")
    return Response.json({ issuer, revocation_endpoint: issuer + "/api/accounts/oauth/revoke" });
  if (path === "/api/accounts/oauth/revoke") {
    assert.equal(init.body.get("token_type_hint"), "refresh_token");
    assert.match(init.body.get("token"), /^fixture-refresh/);
    return new Response(null, { status: fixture.revokeStatus || 200 });
  }
  if (path === "/api/accounts/oauth/token") {
    const form = init.body;
    const client = form.get("client_id");
    assert.match(client, /^oaiapp_/);
    assert.equal(form.has("client_secret"), false);
    assert.equal(form.get("resource"), resource);
    const refresh = form.get("grant_type") === "refresh_token";
    if (refresh) {
      fixture.refreshes = (fixture.refreshes || 0) + 1;
      assert.equal(form.has("scope"), false);
      assert.match(form.get("refresh_token"), /^fixture-refresh/);
      if (fixture.invalidGrant) return Response.json({ error: "invalid_grant" }, { status: 400 });
    } else {
      assert.equal(form.get("grant_type"), "authorization_code");
      const [nonce, challenge] = form.get("code").split(".");
      assert.equal(
        createHash("sha256").update(form.get("code_verifier")).digest("base64url"),
        challenge,
      );
      assert.match(
        form.get("redirect_uri"),
        /^http:\/\/127\.0\.0\.1:\d+\/api\/connections\/chatgpt\/callback$/,
      );
      fixture.idToken = await new SignJWT({ email: "builder@example.invalid", nonce })
        .setProtectedHeader({ alg: "RS256", kid: "test" })
        .setIssuedAt()
        .setIssuer(issuer)
        .setSubject(fixture.subject)
        .setAudience(client)
        .setExpirationTime("10m")
        .sign(privateKey);
    }
    return Response.json({
      token_type: "Bearer",
      expires_in: refresh ? 3600 : fixture.lifetime,
      id_token: refresh ? undefined : fixture.idToken,
      scope: refresh
        ? undefined
        : fixture.denied
          ? "openid email"
          : "openid profile email offline_access resource.invoke chatgpt.tokens.use.direct",
      access_token: refresh ? "fixture-access-rotated" : "fixture-access",
      refresh_token: refresh ? "fixture-refresh-rotated" : "fixture-refresh",
    });
  }
  assert.match(init.headers.authorization, /^Bearer fixture-access/);
  if (path === "/v1/models")
    return Response.json({
      models: [
        { slug: "hidden", visibility: "hide" },
        { slug: "gpt-6.2-sol", display_name: "Sol", visibility: "list" },
        { slug: "gpt-6.2-astra", display_name: "Astra", visibility: "list" },
      ],
    });
  assert.equal(path, "/v1/responses");
  const request = JSON.parse(init.body);
  fixture.last = request;
  fixture.auth = init.headers.authorization;
  assert.equal(request.stream, true);
  assert.equal(request.store, false);
  assert(!("max_output_tokens" in request));
  assert(request.input.every((item) => item.role !== "system"));
  if (fixture.respond) return fixture.respond(request);
  if (request.tools?.[0]?.tools.some((t) => t.name === "propose_files"))
    return completed({
      type: "function_call",
      name: "propose_files",
      namespace: "studio",
      id: "fc_1",
      call_id: "call_1",
      arguments: JSON.stringify({
        summary: "Proposed a new heading",
        files: [{ name: "index.html", content: "<h1>Studio plan test</h1>" }],
      }),
    });
  return completed({
    type: "message",
    id: "msg_test",
    role: "assistant",
    content: [{ type: "output_text", text: "OK", annotations: [] }],
  });
};
