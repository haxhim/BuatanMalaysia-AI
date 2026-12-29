// A deterministic provider for protocol and UI tests. Only test entry points import it.
import http from "node:http";
import { readFileSync } from "node:fs";
import {
  attendancePrompt,
  attendanceProposal,
} from "./attendance-proposal.mjs";
export async function startTestProvider(port = 0) {
  const calls = [],
    requests = [];
  const approvals = new Map();
  const limitedInstructions = new Set();
  const server = http.createServer(async (req, res) => {
    res.setHeader("content-type", "application/json");
    const url = new URL(req.url, "http://fixture.invalid");
    if (/^\/studio-fixture\/[0-9a-f]{64}$/.test(url.pathname)) {
      if (req.method === "POST") {
        const parts = [];
        for await (const part of req) parts.push(part);
        approvals.set(url.pathname, JSON.parse(Buffer.concat(parts).toString()));
      }
      return res.end(JSON.stringify(approvals.get(url.pathname) || null));
    }
    const named = url.pathname.match(
      /^\/(buma|openai|anthropic|openrouter|deepseek|mistral|groq)\//,
    )?.[1];
    const claude = named === "anthropic";
    const expects = named ? "fixture-" + named : "fixture-key";
    const auth = claude
      ? req.headers["x-api-key"] === expects &&
        req.headers["anthropic-version"] === "2023-06-01" &&
        !req.headers.authorization
      : req.headers.authorization === "Bearer " + expects &&
        !req.headers["x-api-key"];
    requests.push({
      path: url.pathname,
      method: req.method,
      authenticated: auth,
    });
    if (
      !auth &&
      !(named === "openrouter" && url.pathname.endsWith("/models"))
    ) {
      res.writeHead(401);
      res.end('{"error":{"message":"Test key required"}}');
      return;
    }
    if (url.pathname.endsWith("/key")) {
      res.end('{"data":{"label":"fixture"}}');
      return;
    }
    if (url.pathname.endsWith("/images/generations")) {
      const parts = [];
      for await (const part of req) parts.push(part);
      calls.push(JSON.parse(Buffer.concat(parts).toString()));
      const png = readFileSync(new URL("../public/brand/icon.png", import.meta.url));
      res.end(JSON.stringify({data:[{b64_json:png.toString("base64")}]}));
      return;
    }
    if (url.pathname.endsWith("/models")) {
      const id =
        named === "openai"
          ? "gpt-5.1"
          : named === "anthropic"
            ? "claude-fixture"
            : "fixture-model";
      res.end(JSON.stringify({ data: [{ id }], has_more: false }));
      return;
    }
    if (
      !(named === "openai" && url.pathname.endsWith("/responses")) &&
      !(claude
        ? url.pathname.endsWith("/messages")
        : url.pathname.endsWith("/chat/completions"))
    ) {
      res.writeHead(404);
      res.end("{}");
      return;
    }
    const chunks = [];
    for await (const ch of req) chunks.push(ch);
    const b = JSON.parse(Buffer.concat(chunks).toString());
    calls.push(b);
    if (b.model === "fixture-limited-editor" && b.tools?.length) {
      const instruction = b.messages.at(-1).content;
      const retry = limitedInstructions.has(instruction);
      limitedInstructions.add(instruction);
      const message = retry
        ? {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: "edit",
                type: "function",
                function: {
                  name: "propose_files",
                  arguments: JSON.stringify({
                    summary: "Updated the portal name.",
                    edits: [
                      {
                        name: "index.html",
                        find: "Ruang Reka",
                        replace: "Kelas Mengaji Merlimau",
                        all: true,
                      },
                    ],
                  }),
                },
              },
            ],
          }
        : {
            role: "assistant",
            content: null,
            reasoning_content: "Test-only reasoning",
          };
      res.end(
        JSON.stringify({
          id: "limited-editor",
          model: b.model,
          object: "chat.completion",
          created: 1,
          choices: [
            {
              index: 0,
              finish_reason: retry ? "tool_calls" : "length",
              message,
            },
          ],
          usage: {
            prompt_tokens: 23925,
            completion_tokens: 4096,
            total_tokens: 28021,
          },
        }),
      );
      return;
    }
    const input =
      b.messages?.at(-1)?.content ??
      (Array.isArray(b.input) ? b.input.at(-1) : b.input);
    const attendance =
      b.tools?.length && JSON.stringify(input || "").includes(attendancePrompt)
        ? attendanceProposal()
        : null;
    if (url.pathname.endsWith("/responses")) {
      const hasTool = b.tools?.some((t) => t.name === "propose_files");
      res.end(
        JSON.stringify({
          id: "resp_fixture",
          object: "response",
          created_at: 1740000000,
          status: "completed",
          model: b.model,
          usage: { input_tokens: 43, output_tokens: 21, total_tokens: 64 },
          output: hasTool
            ? [
                {
                  type: "function_call",
                  id: "fc_fixture",
                  call_id: "call_fixture",
                  name: "propose_files",
                  arguments: JSON.stringify(
                    attendance || {
                      summary: "Added a working counter.",
                      files: [
                        {
                          name: "index.html",
                          content: "<h1>Project counter</h1>",
                        },
                      ],
                    },
                  ),
                },
              ]
            : [
                {
                  type: "message",
                  id: "msg_fixture",
                  role: "assistant",
                  content: [
                    { type: "output_text", text: "OK", annotations: [] },
                  ],
                },
              ],
        }),
      );
      return;
    }
    if (claude) {
      const tool = b.tools?.find((t) => t.name === "propose_files");
      res.end(
        JSON.stringify({
          id: "msg_fixture",
          type: "message",
          role: "assistant",
          model: b.model,
          stop_reason: tool ? "tool_use" : "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 43, output_tokens: 21 },
          content: tool
            ? [
                {
                  type: "tool_use",
                  id: "toolu_fixture",
                  name: "propose_files",
                  input: attendance || {
                    summary: "Added a working counter.",
                    files: [
                      {
                        name: "index.html",
                        content: "<h1>Project counter</h1>",
                      },
                    ],
                  },
                },
              ]
            : [{ type: "text", text: "OK" }],
        }),
      );
      return;
    }
    if (b.messages.at(-1).content.includes("fixture-failure")) {
      res.writeHead(503);
      res.end('{"error":{"message":"Fixture unavailable"}}');
      return;
    }
    if (b.messages.at(-1).content.includes("fixture-slow"))
      await new Promise((r) => setTimeout(r, 500));
    const inline = b.tools?.some(t => t.function?.name === "replace_selection");
    const edits = b.tools?.some(t => t.function?.name === "propose_files");
    const clarify = typeof input === "string" && input.startsWith('{"instruction":"fixture-question') &&
      !JSON.parse(input).clarifications;
    const design = b.messages?.[0]?.content?.includes("Design a Buma Automation workflow");
    const automation = b.messages?.[0]?.content?.includes("Transform text for one workflow step");
    const message = design ? {
      role: "assistant", content: JSON.stringify({
        name: JSON.parse(input).workflow ? "Updated request sorter" : "AI summary",
        nodes: [
          {id:"request",type:"manual",config:{}},
          {id:"summarise",type:"ai",config:{prompt:"Summarise {{text}}"}},
          {id:"receive",type:"inbox",config:{title:"Summary for review"}},
        ],
        edges: [
          {from:"request",to:"summarise",port:"next"},
          {from:"summarise",to:"receive",port:"next"},
        ],
      }),
    } : automation ? {role:"assistant",content:"Summary of the sample request."} : clarify && !b.tools ? {
      role: "assistant",
      content: JSON.stringify({ ask_user: { questions: [{ question: "What kind of hint?", options: [] }] } }),
    } : clarify && b.tools?.some(t => t.function?.name === "ask_user") ? {
      role: "assistant", content: null,
      tool_calls: [{
        id: "ask", type: "function",
        function: { name: "ask_user", arguments: JSON.stringify({questions: [
          {question: "Who can view attendance?", options: ["Teachers", "Everyone"]},
          {question: "What should the heading say?", options: []},
        ]}) },
      }],
    } : inline
      ? {
          role: "assistant", content: null,
          tool_calls: [{
            id: "inline", type: "function",
            function: { name: "replace_selection", arguments: JSON.stringify({
              summary: "Rename the selected heading.", replacement: "Updated title",
            }) },
          }],
        }
      : edits
      ? {
          role: "assistant",
          content: null,
          tool_calls: [
            {
              id: "proposal",
              type: "function",
              function: {
                name: "propose_files",
                arguments: JSON.stringify(
                  attendance || {
                    summary: "Added a working counter.",
                    files: [
                      {
                        name: "index.html",
                        content:
                          '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Counter</title></head><body><h1>Project counter</h1><button id="count">0</button><script src="app.js"></script></body></html>',
                      },
                      {
                        name: "app.js",
                        content:
                          'document.querySelector("#count").onclick = e => { e.target.textContent = Number(e.target.textContent) + 1; };',
                      },
                    ],
                  },
                ),
              },
            },
          ],
        }
      : {
          role: "assistant",
          content: "Try tracing how the click handler updates the value.",
        };
    res.end(
      JSON.stringify({
        id: "fixture-completion",
        created: Math.floor(Date.now() / 1000),
        object: "chat.completion",
        model: "fixture-model",
        choices: [
          {
            index: 0,
            finish_reason: message.tool_calls ? "tool_calls" : "stop",
            message,
          },
        ],
        usage: { prompt_tokens: 43, completion_tokens: 21, total_tokens: 64 },
      }),
    );
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return {
    origin: "http://127.0.0.1:" + server.address().port,
    calls,
    requests,
    close: () =>
      new Promise((r) => {
        server.close(r);
        server.closeAllConnections();
      }),
  };
}
