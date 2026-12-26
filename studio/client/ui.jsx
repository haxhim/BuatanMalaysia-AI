import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  LayoutDashboard,
  Puzzle,
  Folder,
  GraduationCap,
  ClipboardList,
  LayoutTemplate,
  BookOpen,
  Settings,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Search,
  Sun,
  Moon,
  Menu,
  Plus,
  Command,
  Layers,
  Code2,
  Monitor,
  Smartphone,
  RefreshCw,
  ExternalLink,
  PanelLeft,
  Ellipsis,
  Clock3,
  CalendarDays,
  Globe2,
  ArrowUpRight,
  ArrowLeft,
  Download,
  Check,
  X,
  FolderOpen,
  FileCode2,
  FileText,
  Square,
  Send,
  Paperclip,
  Sparkles,
  Play,
  Copy,
  Pencil,
  Trash2,
  Save,
  UserRound,
  LogIn,
  LogOut,
  Users,
  KeyRound,
  Info,
  Terminal,
  Braces,
  SlidersHorizontal,
  MessageSquare,
  Activity,
  LifeBuoy,
  BookMarked,
  Blocks,
  PanelTop,
  FilePlus2,
  AlertCircle,
  LoaderCircle,
  ChevronsUpDown,
  PlusCircle,
  Compass,
  Grid2X2,
  Inbox,
  ClipboardCheck,
  Zap,
  Workflow,
  WifiOff,
  School,
  ChevronLeft,
} from "lucide-react";
import english from "./locales/en.json";
import malay from "./locales/ms.json";
const symbols = {
  dashboard: LayoutDashboard,
  automation: Workflow,
  integrations: Puzzle,
  projects: Folder,
  classrooms: GraduationCap,
  assignments: ClipboardList,
  templates: LayoutTemplate,
  help: BookOpen,
  settings: Settings,
  admin: ShieldCheck,
  right: ChevronRight,
  down: ChevronDown,
  search: Search,
  sun: Sun,
  moon: Moon,
  menu: Menu,
  plus: Plus,
  command: Command,
  layers: Layers,
  code: Code2,
  desktop: Monitor,
  mobile: Smartphone,
  refresh: RefreshCw,
  external: ExternalLink,
  sidebar: PanelLeft,
  more: Ellipsis,
  clock: Clock3,
  calendar: CalendarDays,
  globe: Globe2,
  launch: ArrowUpRight,
  back: ArrowLeft,
  download: Download,
  check: Check,
  close: X,
  open: FolderOpen,
  file: FileCode2,
  text: FileText,
  stop: Square,
  send: Send,
  attach: Paperclip,
  ai: Sparkles,
  play: Play,
  copy: Copy,
  edit: Pencil,
  delete: Trash2,
  save: Save,
  user: UserRound,
  login: LogIn,
  logout: LogOut,
  users: Users,
  key: KeyRound,
  connections: KeyRound,
  info: Info,
  terminal: Terminal,
  braces: Braces,
  sliders: SlidersHorizontal,
  chat: MessageSquare,
  activity: Activity,
  support: LifeBuoy,
  book: BookMarked,
  blocks: Blocks,
  preview: PanelTop,
  newfile: FilePlus2,
  warning: AlertCircle,
  loading: LoaderCircle,
  swap: ChevronsUpDown,
  add: PlusCircle,
  compass: Compass,
  grid: Grid2X2,
  inbox: Inbox,
  submit: ClipboardCheck,
  zap: Zap,
  offline: WifiOff,
  school: School,
  left: ChevronLeft,
};
export function Icon({ name, size = 18, ...rest }) {
  const Symbol = symbols[name] || FileText;
  return <Symbol size={size} strokeWidth={1.7} aria-hidden="true" {...rest} />;
}
export const Studio = createContext(null);
export const useStudio = () => useContext(Studio);
export function preferredLanguage() {
  const saved = localStorage.getItem("studio-lang");
  return saved === "en" || saved === "ms"
    ? saved
    : /^ms(?:-|$)/i.test(navigator.language)
      ? "ms"
      : "en";
}
export function LanguageSwitch() {
  const { lang, setLang } = useStudio();
  return (
    <div
      role="group"
      aria-label="Bahasa Melayu / English"
      className="language-switch"
    >
      {[
        ["ms", "BM", "Bahasa Melayu"],
        ["en", "EN", "English"],
      ].map(([value, short, label]) => (
        <button
          type="button"
          lang={value}
          title={label}
          aria-label={label}
          aria-pressed={lang === value}
          onClick={() => setLang(value)}
          key={value}
        >
          {short}
        </button>
      ))}
    </div>
  );
}
export const dictionaries = { en: english, ms: malay };
export const translator = (lang) => (s) => {
  const words = dictionaries[lang] || english;
  if (Object.hasOwn(words, s)) return words[s];
  for (const prefix of ["Stylesheet unavailable: ", "Script unavailable: "])
    if (typeof s === "string" && s.startsWith(prefix))
      return (words[prefix + "{file}"] || prefix + "{file}").replace(
        "{file}",
        () => s.slice(prefix.length),
      );
  const status =
    typeof s === "string" &&
    s.match(
      /^The provider rejected the connection \(HTTP (\d+)\)\. Check the endpoint and key\.$/,
    );
  if (status)
    return (
      words[
        "The provider rejected the connection (HTTP {status}). Check the endpoint and key."
      ] || s
    ).replace("{status}", status[1]);
  return s;
};
export function nav(path = "dashboard") {
  window.location.hash = "/" + path;
}
export async function api(path, method = "GET", body) {
  let response;
  try {
    response = await fetch("/api/" + path, {
      method,
      credentials: "same-origin",
      headers: {
        "X-Studio-Language": preferredLanguage(),
        ...(method === "GET"
          ? {}
          : { "Content-Type": "application/json", "X-Studio-Request": "1" }),
      },
      ...(method === "GET" ? {} : { body: JSON.stringify(body || {}) }),
    });
  } catch {
    throw new Error("Connection lost. Reconnect and try again.");
  }
  const data = await response
    .json()
    .catch(() => ({ error: "The server could not be reached. Try again." }));
  if (!response.ok) {
    if (response.status === 401 && data.error?.includes("expired"))
      window.dispatchEvent(new Event("studio-expired"));
    throw Object.assign(new Error(data.error), { status: response.status });
  }
  return data;
}
export { templateInfo } from "../shared/catalog.js";
export const modes = {
  developer: "Developer",
  learning: "Learning",
  assessment: "Assessment",
  none: "No AI assistance",
};
export const modeText = {
  developer: "Build and modify complete projects with AI.",
  learning: "Get explanations, hints, and guidance as you learn.",
  assessment: "Use the assistance permitted for this assignment.",
  none: "AI assistance is turned off for this assignment.",
};
export const roles = {
  student: "Student",
  lecturer: "Lecturer",
  admin: "Administrator",
  guest: "Guest",
};
export function Brand({ small = false, markBelow = small ? 1150 : undefined }) {
  const { theme } = useStudio();
  return (
    <picture className={small ? "brand small" : "brand"}>
      {markBelow && (
        <source
          media={`(max-width: ${markBelow}px)`}
          srcSet={`/brand/mark-${theme}.webp`}
          width="192"
          height="123"
        />
      )}
      <img
        src={`/brand/logo-${theme}.webp`}
        alt="BuatanMalaysia AI"
        width="1200"
        height="177"
      />
    </picture>
  );
}
export function Btn({ icon, children, variant = "", ...p }) {
  return (
    <button type="button" className={"btn " + variant} {...p}>
      {icon && <Icon name={icon} size={16} />} {children}
    </button>
  );
}
export function Tool({ icon, label, ...p }) {
  return (
    <button
      type="button"
      className="tool"
      title={label}
      aria-label={label}
      {...p}
    >
      <Icon name={icon} />
    </button>
  );
}
export function Modal({ title, children, close, wide = false }) {
  const ref = useRef(null);
  const { t } = useStudio();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"modal " + (wide ? "wide" : "")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const r = ref.current.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            close();
        }
      }}
      aria-label={title}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <Tool icon="close" label={t("Close")} onClick={close} />
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ icon = "inbox", title, detail, action }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon name={icon} size={24} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{detail}</p>
        {action}
      </div>
    </div>
  );
}
export function Err({ error }) {
  const { t } = useStudio();
  return error ? (
    <div className="error" role="alert">
      <Icon name="warning" />
      <span>{t(typeof error === "string" ? error : error.message)}</span>
    </div>
  ) : null;
}
export function Busy() {
  const { t } = useStudio();
  return (
    <div className="busy" role="status">
      <Icon className="spin" name="loading" />
      {t("Loading BuatanMalaysia AI…")}
    </div>
  );
}
export function useLoad(path, stamp = 0) {
  const [result, set] = useState({ data: null, error: null }),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    set({ data: null, error: null });
    if (!path) return;
    api(path)
      .then((data) => live && set({ data, error: null }))
      .catch((error) => live && set({ data: null, error }));
    return () => {
      live = false;
    };
  }, [path, stamp, retry]);
  return { ...result, reload: () => setRetry((n) => n + 1) };
}
export function LoadError({ error, reload }) {
  const { t } = useStudio();
  return (
    <div className="padded">
      <Err error={error} />
      <Btn icon="refresh" onClick={reload}>
        {t("Try again")}
      </Btn>
    </div>
  );
}
export function Form({ onSubmit, children, label, icon = "check" }) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { t } = useStudio();
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setError("");
        setBusy(true);
        try {
          await onSubmit(Object.fromEntries(new FormData(e.currentTarget)));
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <Err error={error} />
      {label && (
        <button
          type="submit"
          className="btn primary form-submit"
          disabled={busy}
        >
          <Icon name={busy ? "loading" : icon} size={16} />
          {t(busy ? "Working…" : label)}
        </button>
      )}
    </form>
  );
}
export function Field({ label, children }) {
  const inputId = React.useId();
  return (
    <div className="field">
      <label htmlFor={inputId}>{label}</label>
      {React.cloneElement(React.Children.only(children), { id: inputId })}
    </div>
  );
}
export function LinkBtn({ to, children, icon }) {
  return (
    <a className="link-btn" href={"#/" + to}>
      {children}
      {icon && <Icon name={icon} size={15} />}
    </a>
  );
}
export function PageHead({ title, sub, action }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
export function dateText(n, lang, short = false) {
  return new Intl.DateTimeFormat(
    lang === "ms" ? "ms-MY" : "en-GB",
    short
      ? { day: "numeric", month: "short" }
      : { day: "numeric", month: "short", year: "numeric" },
  ).format(n);
}
export function ago(n, lang) {
  const ms = Date.now() - n;
  const [amount, unit] =
    ms < 60000
      ? [0, "minute"]
      : ms < 3600000
        ? [-Math.floor(ms / 60000), "minute"]
        : ms < 86400000
          ? [-Math.floor(ms / 3600000), "hour"]
          : [-Math.floor(ms / 86400000), "day"];
  if (amount === 0) return lang === "ms" ? "Baru sahaja" : "Just now";
  return new Intl.RelativeTimeFormat(lang === "ms" ? "ms" : "en", {
    numeric: "auto",
  }).format(amount, unit);
}
