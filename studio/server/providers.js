import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText } from "ai";
import { providers, providerKind } from "../shared/providers.js";
import { check, fail, protect } from "./core.js";

export function allowedEndpoint(value, env) {
  let url;
  try {
    url = new URL(value);
  } catch {
    fail(400, "Enter a valid provider base URL.");
  }
  const endpoint = url.href.replace(/\/+$/, "");
  const extraOrigins = (env.PROVIDER_ORIGINS || "")
    .split(",")
    .map((s) => s.trim());
  check(
    !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      (providerKind(endpoint) !== "custom" ||
        extraOrigins.includes(url.origin)),
    400,
    "Add this provider origin to PROVIDER_ORIGINS on the server first.",
  );
  check(
    url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)),
    400,
    "Use HTTPS for a remote provider.",
  );
  return endpoint;
}

export function connectionEndpoint(kind, custom, env) {
  check(Object.hasOwn(providers, kind), 400, "Choose an AI provider.");
  return allowedEndpoint(
    kind === "custom" ? custom : providers[kind].endpoint,
    env,
  );
}

export async function providerKey(org, env) {
  if (org.secret) return protect(env.STUDIO_SECRET, org.secret, true);
  if (
    org.id === "personal" &&
    org.provider === (env.AI_BASE_URL || providers.openai.endpoint)
  )
    return env.AI_API_KEY || "";
  return "";
}
export const modelList = (org) => JSON.parse(org.models);

const upstreamFetch = (input, init) =>
  fetch(input, { ...init, redirect: "error" });
export function modelSettings(endpoint, key, model, env, purpose) {
  const baseURL = allowedEndpoint(endpoint, env);
  const kind = providerKind(baseURL);
  const options = { baseURL, apiKey: key, fetch: upstreamFetch };
  const maxOutputTokens = purpose === "test" ? 512 : 4096;
  if (kind === "anthropic")
    return { model: createAnthropic(options)(model), maxOutputTokens };
  if (kind === "openai") {
    const client = createOpenAI(options);
    const gptVersion = Number(/^gpt-(\d+)/.exec(model)?.[1]);
    const usesResponses =
      gptVersion >= 5 || /^(o[1-9](?:-|$)|codex-)/.test(model);
    return {
      model: usesResponses ? client.responses(model) : client.chat(model),
      providerOptions: { openai: { store: false } },
      maxOutputTokens,
    };
  }
  const compatible = createOpenAICompatible({
    ...options,
    name: kind,
  }).chatModel(model);
  // DeepSeek V4 includes thinking tokens in its output allowance by default.
  // Request direct output for file proposals and the one-word connection probe.
  if (
    kind === "deepseek" &&
    /^deepseek-(?:v4(?:[-.]|$)|flash(?:-|$))/i.test(model) &&
    (purpose === "edit" || purpose === "test")
  ) {
    return {
      model: compatible,
      providerOptions: { deepseek: { thinking: { type: "disabled" } } },
      maxOutputTokens: purpose === "edit" ? 16384 : maxOutputTokens,
    };
  }
  return { model: compatible, maxOutputTokens };
}

export function checkCompletion(result) {
  check(
    result.finishReason !== "length",
    502,
    "The model reached the response length limit before finishing. Try one page or section at a time.",
  );
  check(
    result.finishReason !== "content-filter",
    502,
    "The provider filtered this response. Try rephrasing the request.",
  );
  if (!result.text.trim() && !result.toolCalls.length) {
    check(
      !result.reasoning?.length && !result.usage?.reasoningTokens,
      502,
      "The model finished reasoning without returning an answer or file changes. Try a smaller request.",
    );
  }
}

export function providerError(status) {
  switch (status) {
    case 401:
    case 403:
      return "The provider rejected this API key or its permissions. Check the key and model access.";
    case 402:
      return "The provider requires credit. Check billing on your provider account.";
    case 429:
      return "The provider limit was reached. Check your credits or retry after the rate limit resets.";
    case 400:
    case 404:
    case 422:
      return "The provider rejected this model or request. Check the model ID and its support for chat and tools.";
    default:
      return "The provider could not complete this request. Check the connection, model support, and provider allowance, then retry.";
  }
}

export async function discoverModels(endpoint, key, env) {
  const base = allowedEndpoint(endpoint, env);
  const kind = providerKind(base);
  const headers =
    kind === "anthropic"
      ? { "x-api-key": key, "anthropic-version": "2023-06-01" }
      : { authorization: "Bearer " + key };
  const signal = AbortSignal.timeout(15000);
  async function read(path) {
    let res;
    try {
      res = await upstreamFetch(base + path, { headers, signal });
    } catch {
      fail(
        502,
        "Could not reach the provider. Check the endpoint and try again.",
      );
    }
    if (!res.ok) {
      if (kind === "custom" && [404, 405].includes(res.status))
        fail(
          422,
          "This API does not list models. Enter a model ID and use Test model after saving.",
        );
      fail(502, providerError(res.status));
    }
    try {
      return await res.json();
    } catch {
      fail(502, "The provider did not return a model list.");
    }
  }
  if (kind === "openrouter") await read("/key");
  let path = kind === "anthropic" ? "/models?limit=100" : "/models";
  const models = new Set();
  for (let page = 0; page < 10; page++) {
    const result = await read(path);
    check(
      Array.isArray(result.data),
      502,
      "The provider did not return a model list.",
    );
    for (const m of result.data) {
      if (typeof m?.id !== "string" || !m.id || m.id.length > 200) continue;
      if (
        m.architecture?.output_modalities &&
        !m.architecture.output_modalities.includes("text")
      )
        continue;
      if (m.capabilities?.completion_chat === false) continue;
      if (
        kind === "openai" &&
        /embedding|moderation|whisper|tts|transcribe|dall-e|image|realtime|audio|sora|davinci|babbage|instruct/i.test(
          m.id,
        )
      )
        continue;
      models.add(m.id);
    }
    if (kind !== "anthropic" || !result.has_more || !result.last_id) break;
    path = "/models?limit=100&after_id=" + encodeURIComponent(result.last_id);
  }
  return [...models].sort();
}

export async function testModel(connection, key, env, settings) {
  try {
    const result = await generateText({
      ...(settings ?? modelSettings(connection.endpoint, key, connection.model, env, "test")),
      prompt: "Reply with the single word OK.",
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(45000),
    });
    checkCompletion(result);
    check(
      result.text.trim(),
      502,
      "The model returned no text. Try a different chat model.",
    );
  } catch (err) {
    if (err.status) throw err;
    fail(502, providerError(err.statusCode));
  }
}
