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
  containers,
  originFor,
  verify,
  waitForStudio,
  command,
  createHost,
} = require("./host.cjs");
const { share } = require("./mobile.cjs");
const root = app.isPackaged
  ? join(process.resourcesPath, "host")
  : join(__dirname, "../..");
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
  address,
  selected,
  saved,
  available = [],
  language;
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
    port: selected,
    hosts: available.map(({ project, port, running }) => ({
      project,
      port,
      running,
    })),
  };
}
function bounds() {
  if (!view || !win) return;
  const [width, height] = win.getContentSize();
  view.setBounds({ x: 0, y: 52, width, height: Math.max(1, height - 52) });
  view.setVisible(!menuOpen);
}
function panel(screen, problem = "") {
  menuOpen = screen !== "studio";
  bounds();
  send({ ...options(), screen, problem });
  if (!menuOpen) view?.webContents.focus();
  else win?.webContents.focus();
}
function stopMobile() {
  sharing?.stop();
  sharing = null;
  send({ qr: null, paired: false, active: false });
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
    event.preventDefault();
    external(url).catch(() => {});
  }
  contents.on("will-navigate", filter);
  contents.on("will-redirect", filter);
  contents.on("will-attach-webview", (event) => event.preventDefault());
  contents.setWindowOpenHandler(({ url }) => {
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
async function openStudio(port) {
  const url = originFor(port);
  if (!(await verify(port).catch(() => false))) throw new Error("unavailable");
  if (view && address === url) {
    panel("studio");
    if (
      !view.webContents.getURL().startsWith(url + "/") ||
      view.webContents.isCrashed()
    )
      await view.webContents.loadURL(url + "/");
    return;
  }
  if (view) {
    const result = await dialog.showMessageBox(win, {
      type: "question",
      message: t("Switch Studio?", "Tukar Studio?"),
      detail: t(
        "Save your work first. Phone access will stop.",
        "Simpan kerja dahulu. Akses telefon akan dihentikan.",
      ),
      buttons: [t("Cancel", "Batal"), t("Switch", "Tukar")],
      cancelId: 0,
      defaultId: 0,
    });
    if (!result.response) return panel("studio");
  }
  dispose();
  const profile = session.fromPartition("persist:studio-" + port);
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
  writeFileSync(saved, JSON.stringify({ port: selected, lang: language }), {
    mode: 0o600,
  });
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
    if (view === next) panel("choose", "unavailable");
  });
  wc.on("did-fail-load", (_, code, _desc, _url, main) => {
    if (main && code !== -3 && view === next) panel("choose", "unavailable");
  });
  panel("studio");
  await wc.loadURL(url + "/");
}
async function discover(automatic) {
  available = [];
  let issue = "";
  try {
    available = await containers();
  } catch (e) {
    issue = ["docker-missing", "remote"].includes(e.message)
      ? e.message
      : "docker";
  }
  const preferred =
    selected || (available.length === 1 ? available[0].port : null);
  if (automatic && preferred && (await verify(preferred).catch(() => false)))
    return openStudio(preferred);
  if (automatic && !preferred && available.length === 0) {
    const ready = await Promise.all(
      [4173, 4183].map(async (p) =>
        (await verify(p).catch(() => false)) ? p : null,
      ),
    );
    if (ready.filter(Boolean).length === 1)
      return openStudio(ready.find(Boolean));
  }
  panel("choose", issue);
}
const links = {
  docker: "https://docs.docker.com/get-started/get-docker/",
  private: "https://tailscale.com/kb/1312/serve",
  release: releaseURL,
};
async function handle(type, value) {
  const wc = view?.webContents;
  if (type === "back") return wc?.navigationHistory.goBack();
  if (type === "forward") return wc?.navigationHistory.goForward();
  if (type === "reload") return wc?.reload();
  if (type === "browser" && view) return shell.openExternal(address + "/");
  if (type === "link" && Object.hasOwn(links, value))
    return shell.openExternal(links[value]);
  if (type === "lang") {
    language = language === "ms" ? "en" : "ms";
    writeFileSync(saved, JSON.stringify({ port: selected, lang: language }), {
      mode: 0o600,
    });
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
      const current = await share(selected, () => {
        sharing = null;
        send({ active: false, paired: false, qr: null });
      });
      if (!win || !view) {
        current.stop();
        return;
      }
      sharing = current;
      send({ active: true, qr: current.qr, deadline: current.deadline });
      return;
    }
    panel("loading");
    if (type === "auto" || type === "choose")
      return await discover(type === "auto");
    if (type === "create") {
      await createHost(root);
      await waitForStudio(4173);
      return await openStudio(4173);
    }
    if (type === "open") {
      const target = available.find((item) => item.port === Number(value));
      if (target && !target.running) {
        const match = (await containers()).find(
          (item) => item.id === target.id,
        );
        if (!match || !/^buatanmalaysia-studio(?:[-_].*)?$/.test(match.project))
          throw new Error("manual");
        if (!match.running) await command("docker", ["start", match.id]);
        await waitForStudio(match.port);
      }
      return await openStudio(value);
    }
    return panel("choose");
  } catch (e) {
    if (type === "pair")
      return panel(
        "phone",
        e.message === "occupied" ? "occupied" : "tailscale",
      );
    const key = ["manual", "volume", "exists", "port", "unavailable"].includes(
      e.message,
    )
      ? e.message
      : type === "create"
        ? "create"
        : "unavailable";
    panel("choose", key);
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
    originFor(pref.port);
    selected = Number(pref.port);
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
    app.quit();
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
          label: t("Choose Studio", "Pilih Studio"),
          accelerator: "CmdOrCtrl+Shift+O",
          click: () => handle("choose"),
        },
        {
          label: t("Connect phone", "Sambung telefon"),
          accelerator: "CmdOrCtrl+Shift+M",
          click: () => handle("phone"),
        },
        {
          label: t("Open in browser", "Buka dalam pelayar"),
          click: () => handle("browser"),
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
        { role: "reload" },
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
  await handle("auto");
}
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
