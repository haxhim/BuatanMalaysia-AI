import { createOpenAI } from "@ai-sdk/openai";
import { EventSourceParserStream } from "eventsource-parser/stream";
import { check, fail } from "./core.js";

export const resource = "https://api.openai.com/v1";
export const signInAgain = "Sign in with ChatGPT again in AI connections.";
export const limitReached =
  "ChatGPT usage limit reached. Check your plan and app limits in ChatGPT settings.";
const unavailable = "ChatGPT is temporarily unavailable. Try again later.";

function reject(status, code) {
  if (code === "subscription_sharing_usage_limit_exceeded") fail(429, limitReached);
  if (code === "subscription_sharing_user_not_eligible" || status === 403)
    fail(403, "This ChatGPT account, workspace or region does not allow plan usage here.");
  if (status === 401 || code === "subscription_sharing_invalid_user") fail(409, signInAgain);
  if (status === 400 || code === "subscription_sharing_unsupported_capability")
    fail(422, "ChatGPT could not use this model or feature. Choose another available model.");
  if (status === 429) fail(429, "ChatGPT is rate limiting requests. Try again later.");
  fail(502, unavailable);
}

async function request(access, path, options) {
  let response;
  try {
    response = await fetch(resource + path, {
      ...options,
      redirect: "error",
      headers: { authorization: "Bearer " + access, "content-type": "application/json" },
    });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    fail(502, unavailable);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    reject(response.status, data?.error?.code);
  }
  return response;
}

export async function chatGPTModels(access) {
  const response = await request(access, "/models", { signal: AbortSignal.timeout(15000) });
  const catalog = await response.json().catch(() => null);
  const models = Array.isArray(catalog?.models) ? catalog.models : [];
  const visible = models
    .filter(
      (m) =>
        m?.visibility === "list" &&
        typeof m.slug === "string" &&
        m.slug.length > 0 &&
        m.slug.length <= 200,
    )
    .map((m) => ({
      id: m.slug,
      name: (typeof m.display_name === "string" && m.display_name) || m.slug,
    }));
  check(visible.length, 502, "No models are available for this ChatGPT account.");
  return visible;
}

// Studio uses generateText for its schema validation and multi-step project tools.
// Adapt each SDK step to the plan's streaming-only Responses contract. Never
// hand partial tool arguments to Studio, even if an output item already ended.
async function complete(response) {
  const events = response.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new EventSourceParserStream({ maxBufferSize: 8 * 1024 * 1024 }));
  const items = [];
  for await (const { data } of events) {
    if (data === "[DONE]") break;
    const event = JSON.parse(data);
    if (event.type === "response.failed" || event.type === "error")
      reject(0, event.response?.error?.code || event.error?.code || event.code);
    if (event.type === "response.incomplete")
      fail(502, "ChatGPT could not finish the response. Try a smaller request.");
    if (event.type === "response.output_item.done") items.push(event.item);
    if (event.type === "response.completed") {
      const result = event.response;
      if (result?.error) reject(0, result.error.code);
      if (!result || (result.status && result.status !== "completed")) break;
      return Response.json({ ...result, output: result.output?.length ? result.output : items });
    }
  }
  fail(502, "The ChatGPT response was interrupted. Retry when ready.");
}

export function chatGPTSettings(access, model) {
  const client = createOpenAI({
    apiKey: access,
    baseURL: resource,
    async fetch(url, init) {
      check(
        String(url) === resource + "/responses" && init.method === "POST",
        403,
        "Unsupported ChatGPT request.",
      );
      // Allowlist fields. In particular, plan usage disallows max_output_tokens,
      // previous_response_id and explicit system messages.
      const { input, tools, include } = JSON.parse(init.body);
      const body = {
        model,
        stream: true,
        store: false,
        include,
        input: input.map((item) => {
          if (item.role === "system") return { ...item, role: "developer" };
          if (item.type === "function_call") return { ...item, namespace: "studio" };
          return item;
        }),
      };
      if (tools?.length)
        body.tools = [
          {
            type: "namespace",
            name: "studio",
            description: "Studio project tools",
            tools,
          },
        ];
      const response = await request(access, "/responses", {
        method: "POST",
        body: JSON.stringify(body),
        signal: init.signal,
      });
      try {
        return await complete(response);
      } catch (error) {
        if (error.status || init.signal?.aborted) throw error;
        fail(502, "The ChatGPT response was interrupted. Retry when ready.");
      }
    },
  });
  return {
    model: client.responses(model),
    providerOptions: { openai: { store: false } },
  };
}
