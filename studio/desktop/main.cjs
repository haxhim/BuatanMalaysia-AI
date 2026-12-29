const {
  app,
  BrowserWindow,
  WebContentsView,
  Menu,
  dialog,
  ipcMain,
  shell,
  session,
} = require("electron");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { readFileSync, writeFileSync } = require("node:fs");
const {
  startHost,
  hostSettings,
  controlCode,
  originFor,
} = require("./host.cjs");
const { share, networks } = require("./mobile.cjs");
const root = app.isPackaged
  ? join(process.resourcesPath, "runtime")
  : join(__dirname, "..");
const node = app.isPackaged
  ? join(root, process.platform === "win32" ? "node.exe" : "node")
  : process.env.npm_node_execpath;
const local = pathToFileURL(join(__dirname, "shell.html")).href;
const releaseURL =
  "https://github.com/haxhim/BuatanMalaysia-AI/releases/latest";
const prefs = {
  sandbox: true,
  contextIsolation: true,
  nodeIntegration: false,
  webSecurity: true,
  webviewTag: false,
};
let win,
  view,
  menuOpen = false,
  sharing,
  pending = false,
  runtime,
  settings,
  address,
  selected,
  saved,
  desktopKey,
  language,
  quitting = false;
let state = { screen: "loading" };
const send = (props = {}) => {
  Object.assign(state, props);
  if (win && !win.isDestroyed()) win.webContents.send("studio:state", state);
};
const t = (en, ms) => (language === "ms" ? ms : en);
function options() {
  return {
    connected: !!view,
    version: app.getVersion(),
    lang: language,
    networks: networks().map(({ address, name }) => ({ address, name })),
  };
}
function bounds() {
  if (!view || !win) return;
  const [width, height] = win.getContentSize();
  view.setBounds({ x: 0, y: 52, width, height: Math.max(1, height - 52) });
  view.setVisible(!menuOpen);
}
function panel(screen, problem = "") {
  if (quitting || !win) return;
  menuOpen = screen !== "studio";
  bounds();
  send({ ...options(), screen, problem });
  if (!menuOpen) view?.webContents.focus();
  else win?.webContents.focus();
}
function stopMobile() {
  sharing?.stop();
  sharing = null;
  send({ qr: null, paired: false, active: false, fingerprint: null });
}
async function external(url) {
  let link;
  try {
    link = new URL(url);
  } catch {
    return;
  }
  if (link.protocol !== "https:" || link.username || link.password) return;
  const result = await dialog.showMessageBox(win, {
    type: "question",
    message: t("Open in your browser?", "Buka dalam pelayar?"),
    detail: link.hostname,
    buttons: [t("Cancel", "Batal"), t("Open", "Buka")],
    cancelId: 0,
    defaultId: 0,
  });
  if (result.response === 1) await shell.openExternal(link.href);
}
function protect(contents, base, allowBlank = false) {
  function filter(event, url) {
    if (url.startsWith(base + "/") || (allowBlank && url === "about:blank"))
      return;
    // The sign-in popup must come back to the same private session.
    if (allowBlank && /^https:\/\/(auth\.openai\.com|chatgpt\.com)\//.test(url))
      return;
    event.preventDefault();
    external(url).catch(() => {});
  }
  contents.on("will-navigate", filter);
  contents.on("will-redirect", filter);
  contents.on("will-attach-webview", (event) => event.preventDefault());
  contents.setWindowOpenHandler(({ url }) => {
    // Only the Studio sign-in screen may open a Buma approval in the system
    // browser without the generic external-link dialog. No local cookie travels.
    const page = contents.getURL();
    if (!allowBlank && page.startsWith(base + "/") &&
        /^#\/(login|register|recover)$/.test(new URL(page).hash) &&
        /^https:\/\/platform\.buma-ai\.com\/\?view=studio&intent=(login|register|recover)#studio=[a-f0-9]{64}$/.test(url)) {
      shell.openExternal(url).catch(() => {});
      return { action: "deny" };
    }
    const blank = url === "about:blank";
    if (!allowBlank && (url.startsWith(base + "/") || blank)) {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          parent: win,
          autoHideMenuBar: true,
          webPreferences: { ...prefs, session: contents.session },
        },
      };
    }
    external(url).catch(() => {});
    return { action: "deny" };
  });
  contents.on("did-create-window", (child) =>
    protect(child.webContents, base, true),
  );
}
function dispose() {
  stopMobile();
  if (view) {
    const current = view;
    view = null;
    win?.contentView.removeChildView(current);
    current.webContents.close();
  }
}
async function openStudio({ port, key }) {
  if (quitting || !win) return;
  const url = originFor(port);
  if (
    view &&
    address === url &&
    desktopKey === key &&
    !view.webContents.isCrashed()
  ) {
    panel("studio");
    return;
  }
  dispose();
  desktopKey = key;
  const profile = session.fromPartition("persist:studio-desktop");
  // Attach the private runtime capability only to requests for this child.
  // It is never part of a URL, cookie, DOM, phone QR, or redirect off-device.
  profile.webRequest.onBeforeSendHeaders((details, reply) => {
    const headers = details.requestHeaders;
    for (const k of Object.keys(headers))
      if (k.toLowerCase() === "x-buma-desktop") delete headers[k];
    if (desktopKey && new URL(details.url).origin === address)
      headers["X-Buma-Desktop"] = desktopKey;
    reply({ requestHeaders: headers });
  });
  profile.setPermissionRequestHandler((_wc, permission, reply, details) => {
    reply(
      ["clipboard-sanitized-write", "fullscreen"].includes(permission) &&
        details.requestingUrl?.startsWith(url + "/") === true,
    );
  });
  profile.setPermissionCheckHandler(
    (_wc, permission, requestingOrigin) =>
      requestingOrigin === url &&
      ["clipboard-sanitized-write", "fullscreen"].includes(permission),
  );
  const next = new WebContentsView({
    webPreferences: { ...prefs, session: profile },
  });
  win.contentView.addChildView(next);
  view = next;
  address = url;
  selected = Number(port);
  writeFileSync(
    saved,
    JSON.stringify({ localPort: selected, lang: language }),
    {
      mode: 0o600,
    },
  );
  const wc = next.webContents;
  protect(wc, url);
  const history = () => {
    if (view === next)
      send({
        back: wc.navigationHistory.canGoBack(),
        forward: wc.navigationHistory.canGoForward(),
      });
  };
  wc.on("did-navigate-in-page", history);
  wc.on("did-navigate", history);
  wc.on("render-process-gone", () => {
    if (view === next) panel("failed", "unavailable");
  });
  wc.on("did-fail-load", (_, code, _desc, _url, main) => {
    if (main && code !== -3 && view === next) panel("failed", "unavailable");
  });
  bounds();
  await wc.loadURL(url + "/");
  if (view === next) panel("studio");
}
async function launch() {
  panel("loading");
  if (runtime) {
    if (view && !view.webContents.isCrashed()) {
      await view.webContents.loadURL(address + "/");
      return panel("studio");
    }
    await runtime.stop();
  }
  settings = await hostSettings(
    root,
    join(app.getPath("userData"), "workspace"),
    node,
  );
  runtime = startHost(settings, selected || 4173, {
    onReady(info) {
      openStudio(info).catch(() => panel("failed", "unavailable"));
    },
    onExit(code) {
      if (code !== 0) console.error("Runtime exited", code);
      runtime = null;
      desktopKey = null;
      if (quitting) return;
      dispose();
      panel(code === 0 ? "stopped" : "failed", code === 0 ? "" : "unavailable");
    },
  });
}
// An invite is a route on this computer. Never navigate to a pasted host.
async function openInvitation() {
  if (!view) return;
  const text = require("electron").clipboard.readText().trim();
  const route = /(?:^|\/)#\/invite\/([a-f0-9]{64})$/.exec(text);
  if (!route)
    return dialog.showErrorBox(
      "Buma AI Studio",
      t(
        "Copy a Studio invitation link first.",
        "Salin pautan jemputan Studio dahulu.",
      ),
    );
  await view.webContents.loadURL(address + "/#/invite/" + route[1]);
  if (view) panel("studio");
}
async function hostCode() {
  if (!settings || !view) return;
  try {
    const code = await controlCode(settings);
    await dialog
      .showMessageBox(win, {
        type: "info",
        message: t("Host control code", "Kod kawalan hos"),
        detail:
          code +
          "\n\n" +
          t(
            "Single use. Expires in 10 minutes.",
            "Sekali guna. Tamat dalam 10 minit.",
          ),
        buttons: [t("Close", "Tutup"), t("Copy code", "Salin kod")],
        cancelId: 0,
      })
      .then(({ response }) => {
        if (response === 1) require("electron").clipboard.writeText(code);
      });
  } catch {
    dialog.showErrorBox(
      "Buma AI Studio",
      t("Could not create a code.", "Kod tidak dapat dijana."),
    );
  }
}
const links = {
  private: "https://tailscale.com/kb/1312/serve",
  release: releaseURL,
};
async function handle(type, value) {
  const wc = view?.webContents;
  if (type === "back") return wc?.navigationHistory.goBack();
  if (type === "forward") return wc?.navigationHistory.goForward();
  if (type === "reload") return wc?.reload();
  if (type === "code") return hostCode();
  if (type === "link" && Object.hasOwn(links, value))
    return shell.openExternal(links[value]);
  if (type === "lang") {
    language = language === "ms" ? "en" : "ms";
    writeFileSync(
      saved,
      JSON.stringify({ localPort: selected, lang: language }),
      {
        mode: 0o600,
      },
    );
    return send({ lang: language });
  }
  if (pending) return;
  if (type === "resume" && view) return panel("studio");
  if (type === "phone" && view) return panel("phone");
  if (type === "off") return stopMobile();
  pending = true;
  try {
    if (type === "pair" && view && !sharing) {
      send({ busy: true, problem: "" });
      const initial = runtime;
      const current = await share(selected, desktopKey, value, () => {
        sharing = null;
        send({ active: false, paired: false, qr: null, fingerprint: null });
      });
      if (
        !win ||
        !view ||
        quitting ||
        initial !== runtime ||
        current.closed()
      ) {
        current.stop();
        return;
      }
      sharing = current;
      send({ active: true, qr: current.qr, fingerprint: current.fingerprint });
      return;
    }
    if (type === "start" && state.screen !== "studio") await launch();
  } catch (e) {
    if (type === "pair")
      return panel(
        "phone",
        value === "tailscale"
          ? e.message === "occupied"
            ? "occupied"
            : "tailscale"
          : "network",
      );
    console.error("Desktop startup failed", e.code || e.name);
    panel("failed", "unavailable");
  } finally {
    pending = false;
    send({ busy: false });
  }
}
async function start() {
  saved = join(app.getPath("userData"), "studio.json");
  language = app.getLocale().startsWith("ms") ? "ms" : "en";
  try {
    const pref = JSON.parse(readFileSync(saved, "utf8"));
    if (["ms", "en"].includes(pref.lang)) language = pref.lang;
    originFor(pref.localPort);
    selected = Number(pref.localPort);
  } catch {
    selected = null;
  }
  win = new BrowserWindow({
    title: "Buma AI Studio",
    width: 1340,
    height: 880,
    minWidth: 740,
    minHeight: 520,
    icon: app.isPackaged
      ? join(process.resourcesPath, "buma.png")
      : join(__dirname, "../scripts/buma.png"),
    autoHideMenuBar: true,
    show: false,
    backgroundColor: "#f7f8fb",
    ...(process.platform === "darwin"
      ? { titleBarStyle: "hiddenInset", trafficLightPosition: { x: 17, y: 18 } }
      : {}),
    webPreferences: { ...prefs, preload: join(__dirname, "preload.cjs") },
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.on("resize", bounds);
  win.once("ready-to-show", () => win.show());
  win.once("closed", () => {
    win = null;
    dispose();
    if (!quitting) app.quit();
  });
  ipcMain.handle("studio:action", (event, type, value) => {
    if (
      event.sender !== win?.webContents ||
      event.senderFrame !== win.webContents.mainFrame ||
      event.senderFrame.url !== local
    )
      return;
    return handle(type, value);
  });
  const menu = Menu.buildFromTemplate([
    ...(process.platform === "darwin" ? [{ role: "appMenu" }] : []),
    {
      label: "Studio",
      submenu: [
        {
          label: t("Host control code", "Kod kawalan hos"),
          click: hostCode,
        },
        {
          label: t("Show workspace folder", "Tunjukkan folder ruang kerja"),
          click: () => {
            if (settings) void shell.openPath(settings.env.STUDIO_DATA_DIR);
          },
        },
        {
          label: t("Connect phone", "Sambung telefon"),
          accelerator: "CmdOrCtrl+Shift+M",
          click: () => handle("phone"),
        },
        {
          label: t("Open copied invitation", "Buka jemputan yang disalin"),
          click: () =>
            openInvitation().catch(() => panel("failed", "unavailable")),
        },
        {
          label: t("Desktop releases", "Keluaran desktop"),
          click: () => handle("link", "release"),
        },
        { type: "separator" },
        { role: "close" },
      ],
    },
    { role: "editMenu" },
    {
      label: t("View", "Paparan"),
      submenu: [
        {
          label: t("Reload Studio", "Muat semula Studio"),
          accelerator: "CmdOrCtrl+R",
          click: () => handle("reload"),
        },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
  ]);
  Menu.setApplicationMenu(menu);
  await win.loadFile(join(__dirname, "shell.html"));
  send({ mac: process.platform === "darwin", ...options() });
  setInterval(() => {
    if (sharing?.paired() && !state.paired) send({ paired: true, qr: null });
  }, 1000).unref();
  await handle("start");
}
app.on("before-quit", (event) => {
  if (quitting) return;
  quitting = true;
  stopMobile();
  if (runtime) {
    event.preventDefault();
    runtime.stop().finally(() => app.quit());
  }
});
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  app
    .whenReady()
    .then(start)
    .catch(() => {
      dialog.showErrorBox(
        "Buma AI Studio",
        "Unable to launch Studio. / Studio tidak dapat dimulakan.",
      );
      app.quit();
    });
}
