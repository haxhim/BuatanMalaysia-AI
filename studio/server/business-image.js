import { check, fail, json, protect, rate, string, digest } from "./core.js";
import { boundedBytes } from "./binary-body.js";
import { allowedEndpoint } from "./providers.js";
import { validRaster } from "../shared/upload-image.js";

const ratios = { "1024x1024": "1:1", "1024x1536": "2:3", "1536x1024": "3:2" };
const unavailable =
  "Image generation failed. Check your image model and provider access.";
const invalid = "The provider did not return a supported inline image.";
const limit = 12 * 1024 * 1024;

function inlineImage(value) {
  // Never follow response URLs or insert provider HTML/SVG into the editor.
  check(typeof value === "string", 502, invalid);
  const encoded = value.replace(/^data:image\/(?:png|jpeg|webp);base64,/, "");
  check(
    encoded.length &&
      encoded.length <= (limit * 4) / 3 &&
      !/[^a-zA-Z0-9+/=]/.test(encoded),
    502,
    invalid,
  );
  let bytes;
  try {
    const raw = atob(encoded);
    bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  } catch {
    fail(502, invalid);
  }
  const mime = ["image/png", "image/jpeg", "image/webp"].find((type) =>
    validRaster(bytes, type),
  );
  check(mime, 502, invalid);
  return "data:" + mime + ";base64," + encoded;
}

// The OAuth plan only permits a subset of Responses. No plan tokens or host
// credentials can reach an image endpoint, even if the client submits a model.
export async function generatePosterImage(body, connection, { env, db, u }) {
  const { kind } = connection;
  check(
    ["openai", "custom", "openrouter", "buma"].includes(kind),
    422,
    "Choose an image-capable API connection to generate images directly.",
  );
  const model = string(body.model, "image model", 160);
  check(
    !/\s/.test(model) && typeof body.size === "string" && Object.hasOwn(ratios, body.size),
    400,
    "Check the image model and size.",
  );
  await rate(db, "business-image:" + u.id, 5, 60000);
  const base = allowedEndpoint(connection.endpoint, env);
  const router = kind === "openrouter";
  const { prompt, size } = body;
  const data = router
    ? {
        model,
        messages: [{ role: "user", content: prompt }],
        modalities: ["image", "text"],
        image_config: { aspect_ratio: ratios[size] },
        stream: false,
      }
    : {
        model,
        prompt,
        n: 1,
        size,
        ...(kind === "openai"
          ? { safety_identifier: await digest("buma-image:" + u.id) }
          : !model.startsWith("gpt-image-")
            ? { response_format: "b64_json" }
            : {}),
      };
  const signal = AbortSignal.timeout(180000);
  try {
    const key = await protect(env.STUDIO_SECRET, connection.secret, true);
    const res = await fetch(
      base + (router ? "/chat/completions" : "/images/generations"),
      {
        method: "POST",
        redirect: "error",
        headers: {
          authorization: "Bearer " + key,
          "content-type": "application/json",
        },
        body: JSON.stringify(data),
        signal: env.studioSignal
          ? AbortSignal.any([signal, env.studioSignal])
          : signal,
      },
    );
    if (!res.ok) {
      await res.body?.cancel();
      fail(res.status === 429 ? 429 : 502, unavailable);
    }
    const bytes = await boundedBytes(res, 17 * 1024 * 1024, invalid, invalid);
    const result = JSON.parse(new TextDecoder().decode(bytes));
    const image = router
      ? result.choices?.[0]?.message?.images?.[0]?.image_url?.url
      : result.data?.[0]?.b64_json;
    return json({ image: inlineImage(image) });
  } catch (error) {
    if (error.status && [invalid, unavailable].includes(error.message))
      throw error;
    fail(502, unavailable);
  }
}
