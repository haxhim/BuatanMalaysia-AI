import {
  artworkIn,
  artworkPattern,
  isArtworkPath,
  pageFile,
  pageRoute,
  visibleSource,
} from "./app-files.js";
// The host owns the session. Editable project scripts execute inside an opaque iframe.
const projectOrigin = "https://studio-project.invalid";
const sandboxPolicy =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; worker-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'";

export function pageLocation(files, route = "") {
  try {
    const url = new URL(route, projectOrigin + "/");
    if (url.origin !== projectOrigin) return null;
    const file = pageFile(files, decodeURIComponent(url.pathname));
    if (!file) return null;
    const path = pageRoute(file).split("/").map(encodeURIComponent).join("/");
    return {
      file,
      path,
      search: url.search,
      hash: url.hash,
      route: path + url.search + url.hash,
    };
  } catch {
    return null;
  }
}

function pageLinks(files) {
  const aliases = new Set();
  for (const file of Object.keys(files).filter((name) =>
    name.endsWith(".html"),
  )) {
    const clean = pageRoute(file);
    for (const path of [
      file,
      file.slice(0, -5),
      clean,
      clean.replace(/\/$/, ""),
    ])
      aliases.add(path);
    if (clean && !clean.endsWith("/")) aliases.add(clean + "/");
  }
  const result = Object.create(null);
  for (const alias of aliases) {
    const file = pageFile(files, alias);
    if (file)
      result[alias] = pageRoute(file)
        .split("/")
        .map(encodeURIComponent)
        .join("/");
  }
  return result;
}

// Also serialized into the isolated document. Only declared public pages are navigation targets.
function linkRoute(value, config) {
  if (typeof value !== "string") return null;
  try {
    let ref = value.trim();
    for (const prefix of [config.fullBase, config.publicBase]) {
      if (prefix && ref.startsWith(prefix)) {
        ref = "/" + ref.slice(prefix.length);
        break;
      }
    }
    const url = new URL(ref, config.projectUrl);
    if (url.origin !== "https://studio-project.invalid") return undefined;
    const path = decodeURIComponent(url.pathname.slice(1));
    return Object.hasOwn(config.pages, path)
      ? config.pages[path] + url.search + url.hash
      : null;
  } catch {
    return null;
  }
}

function startFrame(config, artwork, resolveLink) {
  const { channel, page, query, hash } = config;
  const waiting = new Map();
  let next = 0;
  const tell = (data) => parent.postMessage({ channel, ...data }, "*");
  function resolveAsset(ref) {
    if (typeof ref !== "string") return "";
    if (Object.hasOwn(artwork, ref)) return artwork[ref];
    if (/^data:(?:image|font)\//.test(ref)) return ref;
    try {
      const path = new URL(ref, "https://studio-project.invalid/" + page);
      if (path.origin === "https://studio-project.invalid")
        return (
          artwork["file:" + decodeURIComponent(path.pathname.slice(1))] || ""
        );
    } catch {}
    return "";
  }
  const sdk = {
    query,
    asset: resolveAsset,
    request(action, payload = {}) {
      return new Promise((resolve, reject) => {
        const requestId = ++next;
        waiting.set(requestId, { resolve, reject });
        tell({ kind: "request", requestId, action, payload });
      });
    },
    navigate(href) {
      tell({ kind: "navigate", href: String(href) });
    },
    checkout(href) {
      tell({ kind: "checkout", href: String(href) });
    },
  };
  Object.defineProperty(window, "StudioApp", { value: Object.freeze(sdk) });
  function resolveAnchor(link) {
    const ref = link.getAttribute("href");
    const route = resolveLink(ref, config);
    if (typeof route === "string" && ref !== config.publicBase + route)
      link.setAttribute("href", config.publicBase + route);
  }
  function jump(fragment) {
    if (!fragment) {
      window.scrollTo(0, 0);
      return;
    }
    let id;
    try {
      id = decodeURIComponent(fragment.slice(1));
    } catch {
      return;
    }
    (
      document.getElementById(id) || document.getElementsByName(id)[0]
    )?.scrollIntoView();
  }
  // Also resolve assets assigned by scripts after the initial document has been constructed.
  function resolveImage(image) {
    const src = image.getAttribute("src");
    if (!src || src.startsWith("data:")) return;
    const url = resolveAsset(src);
    if (url) image.setAttribute("src", url);
  }
  new MutationObserver((changes) => {
    for (const change of changes) {
      if (change.type === "attributes") {
        if (change.target.matches("img,source")) resolveImage(change.target);
        if (change.target.matches("a[href]")) resolveAnchor(change.target);
      }
      for (const node of change.addedNodes) {
        if (node.nodeType !== 1) continue;
        if (node.matches("img,source")) resolveImage(node);
        node.querySelectorAll("img[src],source[src]").forEach(resolveImage);
        if (node.matches("a[href]")) resolveAnchor(node);
        node.querySelectorAll("a[href]").forEach(resolveAnchor);
      }
    }
  }).observe(document, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["src", "href"],
  });
  addEventListener("message", (event) => {
    if (event.source !== parent || event.data?.channel !== channel) return;
    if (event.data.kind === "fragment" && typeof event.data.hash === "string") {
      jump(event.data.hash);
      return;
    }
    if (event.data.kind !== "response") return;
    const handler = waiting.get(event.data.requestId);
    if (!handler) return;
    waiting.delete(event.data.requestId);
    if (event.data.error) handler.reject(Error(event.data.error));
    else handler.resolve(event.data.result);
  });
  addEventListener("click", (e) => {
    const link = e.target.closest?.("a[href]");
    if (!link || e.defaultPrevented || e.button !== 0) return;
    const href = link.getAttribute("href");
    e.preventDefault();
    sdk.navigate(href);
  });
  for (const kind of ["log", "warn", "info", "error"]) {
    const original = console[kind];
    console[kind] = (...args) => {
      original.apply(console, args);
      tell({
        kind: "log",
        level: kind,
        text: args
          .map((x) => (typeof x === "object" ? "[object]" : String(x)))
          .join(" ")
          .slice(0, 1200),
      });
    };
  }
  addEventListener("error", (e) =>
    tell({
      kind: "log",
      level: "error",
      text: e.message || "A resource failed to load.",
    }),
  );
  addEventListener("unhandledrejection", () =>
    tell({ kind: "log", level: "error", text: "Unhandled promise rejection" }),
  );
  addEventListener(
    "DOMContentLoaded",
    () => {
      if (hash) jump(hash);
      tell({ kind: "log", level: "ready", text: "Preview ready" });
    },
    { once: true },
  );
}
function draw(
  files,
  page,
  config,
  policy,
  setup,
  artwork,
  pattern,
  pencilSetup,
  resolveLink,
) {
  if (pencilSetup) {
    // Establish a private capability before parsing or evaluating any project source.
    const pair = new MessageChannel();
    Object.defineProperty(window, config.channel + "-pencil", {
      configurable: true,
      value: pair.port1,
    });
    parent.postMessage(
      { channel: config.channel, kind: "builder-pencil-port" },
      "*",
      [pair.port2],
    );
  }
  const doc = new DOMParser().parseFromString(files[page], "text/html");
  if (config.visual) {
    for (const el of doc.querySelectorAll(
      "script,noscript,iframe,frame,object,embed,base,meta[http-equiv],link:not([rel~=stylesheet])",
    )) {
      // An inert comment keeps text on either side of a removed script in separate source segments.
      el.replaceWith(doc.createComment(""));
    }
    for (const el of doc.querySelectorAll("*")) {
      for (const a of [...el.attributes])
        if (
          /^on/i.test(a.name) ||
          ["srcdoc", "autofocus", "formaction"].includes(a.name)
        )
          el.removeAttribute(a.name);
      if (el.hasAttribute("contenteditable"))
        el.setAttribute("contenteditable", "false");
      if (
        el.hasAttribute("hidden") &&
        el.matches("article,section,main,aside,div,form") &&
        el.textContent.trim()
      )
        el.removeAttribute("hidden");
      if (el.matches("[data-loading],[id$='-loading']")) el.hidden = true;
    }
  }
  function local(ref) {
    const target = new URL(ref, "https://studio-project.invalid/" + page);
    if (target.origin !== "https://studio-project.invalid") return;
    return files[decodeURIComponent(target.pathname.slice(1))];
  }
  function resource(ref, parentFile) {
    try {
      const url = new URL(ref, "https://studio-project.invalid/" + parentFile);
      return (
        (url.origin === "https://studio-project.invalid" &&
          artwork["file:" + decodeURIComponent(url.pathname.slice(1))]) ||
        ref
      );
    } catch {
      return ref;
    }
  }
  function media(text) {
    return text.replace(new RegExp(pattern, "g"), (ref) => artwork[ref] || ref);
  }
  function cssMedia(text, base) {
    return media(text).replace(
      /url\(\s*(["']?)([^"')]+)\1\s*\)/gi,
      (original, _quote, ref) => {
        const asset = resource(ref.trim(), base);
        return asset === ref.trim() ? original : 'url("' + asset + '")';
      },
    );
  }
  for (const link of doc.querySelectorAll("a[href]")) {
    const route = resolveLink(link.getAttribute("href"), config);
    if (typeof route === "string")
      link.setAttribute("href", config.publicBase + route);
  }
  for (const style of doc.querySelectorAll("style"))
    style.textContent = cssMedia(style.textContent, page);
  for (const link of doc.querySelectorAll('link[rel~="stylesheet"][href]')) {
    const css = local(link.getAttribute("href"));
    if (css === undefined) {
      link.remove();
      continue;
    }
    const style = doc.createElement("style");
    const sheet = new URL(
      link.getAttribute("href"),
      "https://studio-project.invalid/" + page,
    );
    style.textContent = cssMedia(css, sheet.pathname.slice(1)).replace(
      /<\/style/gi,
      "<\\/style",
    );
    link.replaceWith(style);
  }
  for (const node of doc.querySelectorAll("[src],[srcset],[style]")) {
    for (const attr of ["src", "srcset", "style"])
      if (node.hasAttribute(attr) && node.tagName !== "SCRIPT") {
        const value = node.getAttribute(attr);
        if (attr === "src")
          node.setAttribute(attr, resource(media(value), page));
        if (attr === "style") node.setAttribute(attr, cssMedia(value, page));
        if (attr === "srcset" && !value.includes("data:"))
          node.setAttribute(
            attr,
            value
              .split(",")
              .map((candidate) => {
                const [ref, ...size] = candidate.trim().split(/\s+/);
                return [resource(media(ref), page), ...size].join(" ");
              })
              .join(", "),
          );
      }
  }
  for (const script of doc.querySelectorAll("script[src]")) {
    const js = local(script.getAttribute("src"));
    if (js === undefined) {
      script.remove();
      continue;
    }
    script.removeAttribute("src");
    if (script.hasAttribute("defer")) {
      script.removeAttribute("defer");
      doc.body.append(script);
    }
    script.textContent = media(js).replace(/<\/script/gi, "<\\/script");
  }
  const csp = doc.createElement("meta");
  csp.httpEquiv = "Content-Security-Policy";
  csp.content = policy;
  const boot = doc.createElement(config.visual ? "meta" : "script");
  const code =
    "(" +
    (pencilSetup
      ? "function(config,art,link){(" +
        pencilSetup +
        ")(config,art);(" +
        setup +
        ")(config,art,link)}"
      : setup) +
    ")(..." +
    JSON.stringify([config, artwork]).replace(/</g, "\\u003c") +
    "," +
    resolveLink.toString() +
    ")";
  if (config.visual) boot.setAttribute("data-editor-bootstrap", config.nonce);
  else boot.textContent = code;
  doc.head.prepend(csp, boot);
  let html = "<!doctype html>" + doc.documentElement.outerHTML;
  if (config.visual) {
    // A nonce on a parsed script element may be concealed by outerHTML. Set it in the emitted markup.
    html = html.replace(
      boot.outerHTML,
      () =>
        '<script nonce="' +
        config.nonce +
        '">' +
        code.replace(/<\/script/gi, "<\\/script") +
        "</script>",
    );
  }
  document.open();
  document.write(html);
  document.close();
}
const artCache = new Map();
async function imageData(ref, credentials = "omit") {
  const response = await fetch(ref, { credentials });
  if (!response.ok) return "";
  const blob = await response.blob();
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve("");
    reader.readAsDataURL(blob);
  });
}
export function mountProject(
  frame,
  {
    files,
    assets = [],
    mediaBase,
    route = "",
    publicBase = "/",
    request,
    navigate,
    checkout,
    visual,
    pencil,
    log = () => {},
  },
) {
  const visible = visibleSource(files);
  const target = pageLocation(visible, route);
  const page = target?.file;
  const channel = Array.from(crypto.getRandomValues(new Uint32Array(4))).join(
    "-",
  );
  const config = {
    channel,
    page,
    query: target?.search || "",
    hash: target?.hash || "",
    projectUrl: projectOrigin + "/" + (target?.route || ""),
    pages: pageLinks(visible),
    publicBase,
    fullBase: new URL(publicBase, location.href).href,
  };
  if (pencil) config.pencil = pencil.wire;
  if (visual) {
    config.visual = visual.wire;
    config.nonce = Array.from(
      crypto.getRandomValues(new Uint8Array(18)),
      (byte) => byte.toString(16).padStart(2, "0"),
    ).join("");
  }
  const payments = new Set();
  let closed = false,
    renderedHash,
    queue = Promise.resolve(),
    pencilPort;
  async function receive(e) {
    const msg = e.data;
    if (closed || e.source !== frame.contentWindow || msg?.channel !== channel)
      return;
    if (pencil && msg.kind === "builder-pencil-port") {
      if (!pencilPort && e.ports?.length === 1) {
        pencilPort = e.ports[0];
        pencilPort.onmessage = (event) => {
          if (!closed && typeof event.data?.kind === "string")
            pencil.receive(event.data);
        };
        pencil.connect((message) => {
          if (!closed) pencilPort.postMessage(message);
        });
        pencilPort.start();
      }
      return;
    }
    if (visual) {
      if (typeof msg.kind === "string" && msg.kind.startsWith("visual-"))
        visual.receive(msg);
      return;
    }
    if (msg.kind === "log") {
      if (msg.level === "ready" && renderedHash !== config.hash)
        setFragment(config.hash);
      log(msg.level, String(msg.text).slice(0, 1200));
      return;
    }
    if (msg.kind === "navigate" && typeof msg.href === "string") {
      const next = linkRoute(msg.href, config);
      if (typeof next === "string") {
        if (
          navigate?.(next) !== false &&
          next.split("#")[0] === target.path + target.search
        ) {
          setFragment(next.includes("#") ? next.slice(next.indexOf("#")) : "");
        }
      } else if (next === null) log("warning", "Page unavailable.");
      return;
    }
    if (msg.kind === "checkout") {
      if (payments.has(msg.href)) checkout?.(msg.href);
      return;
    }
    if (
      msg.kind !== "request" ||
      typeof msg.action !== "string" ||
      !Number.isInteger(msg.requestId)
    )
      return;
    queue = queue.then(async () => {
      if (closed) return;
      const response = { channel, kind: "response", requestId: msg.requestId };
      try {
        response.result = await request(msg.action, msg.payload || {});
        if (
          response.result?.checkoutUrl &&
          ["shop.checkout", "shop.pay", "billing.checkout"].includes(msg.action)
        )
          payments.add(response.result.checkoutUrl);
      } catch (e) {
        response.error = e.message || "Request unavailable.";
      }
      if (!closed) frame.contentWindow?.postMessage(response, "*");
    });
  }
  addEventListener("message", receive);
  if (visual)
    visual.connect((message) => {
      if (!closed)
        frame.contentWindow?.postMessage({ ...message, channel }, "*");
    });
  const escape = (value) => JSON.stringify(value).replace(/</g, "\\u003c");
  async function show() {
    if (!page) {
      log("error", "Page unavailable.");
      return;
    }
    const refs = new Set([
      ...artworkIn(files),
      ...assets.filter(isArtworkPath),
    ]);
    const art = {};
    const binaryFiles = Object.entries(visible).filter(
      ([name, value]) =>
        /\.(png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|[ot]tf)$/i.test(name) &&
        /^asset:[a-f0-9]{64}$/.test(value),
    );
    if (mediaBase)
      await Promise.all(
        binaryFiles.map(async ([name, ref]) => {
          const url =
            mediaBase +
            "?file=" +
            encodeURIComponent(name) +
            "&v=" +
            ref.slice(6);
          if (!artCache.has(url))
            artCache.set(
              url,
              imageData(url, "same-origin").catch(() => ""),
            );
          art["file:" + name] = await artCache.get(url);
        }),
      );
    await Promise.all(
      [...refs].map(async (ref) => {
        if (art["file:" + ref.slice(1)]) {
          art[ref] = art["file:" + ref.slice(1)];
          return;
        }
        if (!artCache.has(ref))
          artCache.set(
            ref,
            imageData(ref).catch(() => ""),
          );
        art[ref] = await artCache.get(ref);
      }),
    );
    if (closed) return;
    const policy = visual
      ? sandboxPolicy.replace(
          "script-src 'unsafe-inline'",
          "script-src 'nonce-" + config.nonce + "'",
        )
      : sandboxPolicy;
    const frameFiles = visual
      ? {
          ...Object.fromEntries(
            Object.entries(visible).filter(([name]) => name.endsWith(".css")),
          ),
          [page]: visual.html,
        }
      : pencil
        ? { ...visible, [page]: pencil.html }
        : visible;
    renderedHash = config.hash;
    const args = [
      frameFiles,
      page,
      config,
      policy,
      (visual ? visual.setup : startFrame).toString(),
      art,
      artworkPattern,
      pencil ? pencil.setup.toString() : null,
    ]
      .map(escape)
      .join(",");
    frame.srcdoc =
      '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
      policy +
      '"><script' +
      (visual ? ' nonce="' + config.nonce + '"' : "") +
      ">(" +
      draw.toString().replace(/<\/script/gi, "<\\/script") +
      ")(" +
      args +
      "," +
      linkRoute.toString().replace(/<\/script/gi, "<\\/script") +
      ")<\/script>";
  }
  show().catch(() => log("error", "Preview could not start."));
  function setFragment(hash) {
    config.hash = hash;
    if (!closed)
      frame.contentWindow?.postMessage(
        { channel, kind: "fragment", hash },
        "*",
      );
  }
  function close() {
    closed = true;
    pencilPort?.close();
    removeEventListener("message", receive);
  }
  close.setFragment = setFragment;
  return close;
}

async function startPublished(frame) {
  const base = frame.dataset.base;
  const frameTemplate = frame.cloneNode(false);
  const res = await fetch(base + "_bundle", { credentials: "same-origin" });
  if (!res.ok) throw Error("App unavailable.");
  const bundle = await res.json();
  document.title = bundle.name;
  let close, current, fragment;
  const render = () => {
    const raw =
      location.pathname.slice(base.length) + location.search + location.hash;
    const next = pageLocation(bundle.files, raw);
    if (
      next &&
      base + next.route !== location.pathname + location.search + location.hash
    )
      history.replaceState(history.state, "", base + next.route);
    const documentRoute = next && next.path + next.search;
    if (close && documentRoute === current) {
      if (fragment !== next?.hash) close.setFragment(next?.hash || "");
      fragment = next?.hash;
      return;
    }
    if (close) {
      close();
      // A new document gets a fresh iframe, so the iframe does not contribute a
      // duplicate Back/Forward step when the outer application pushes its URL.
      const replacement = frameTemplate.cloneNode(false);
      frame.replaceWith(replacement);
      frame = replacement;
    }
    current = documentRoute;
    fragment = next?.hash;
    close = mountProject(frame, {
      files: bundle.files,
      assets: bundle.assets,
      mediaBase: base + "_media",
      publicBase: base,
      route: next?.route ?? raw,
      request: async (action, payload) => {
        const r = await fetch(base + "_api", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-App-Request": "1" },
          body: JSON.stringify({ action, payload }),
        });
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        return result;
      },
      navigate: (path) => {
        if (base + path !== location.pathname + location.search + location.hash)
          history.pushState(null, "", base + path);
        render();
      },
      checkout: (url) => location.assign(url),
    });
  };
  render();
  addEventListener("popstate", render);
}
const published =
  typeof document !== "undefined" && document.getElementById("published-app");
if (published)
  startPublished(published).catch(() => {
    document.body.textContent = "App unavailable.";
  });
