export const providers = {
  buma: { name: "Buma AI", endpoint: "https://platform.buma-ai.com/v1" },
  openai: { name: "OpenAI", endpoint: "https://api.openai.com/v1" },
  deepseek: { name: "DeepSeek", endpoint: "https://api.deepseek.com/v1" },
  anthropic: {
    name: "Anthropic (Claude)",
    endpoint: "https://api.anthropic.com/v1",
  },
  openrouter: { name: "OpenRouter", endpoint: "https://openrouter.ai/api/v1" },
  groq: { name: "Groq", endpoint: "https://api.groq.com/openai/v1" },
  mistral: { name: "Mistral AI", endpoint: "https://api.mistral.ai/v1" },
  custom: { name: "Other OpenAI-compatible API", endpoint: "" },
};

export function providerKind(endpoint) {
  return (
    Object.keys(providers).find((k) => providers[k].endpoint === endpoint) ||
    (endpoint === "https://api.deepseek.com" ? "deepseek" : "custom")
  );
}
