import { useEffect, useSyncExternalStore } from "react";
import { preferredLanguage } from "./ui";

const interval = 15 * 60 * 1000;
const observers = new Set();
let snapshot = { data: null, error: "", checking: false };
let lastCheck = 0;
let request = null;
let timer;

function publish(next) {
  snapshot = next;
  for (const observer of observers) observer();
}

export async function readRelease(query = "") {
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch("/api/system/updates" + query, {
      signal: controller.signal,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "X-Studio-Language": preferredLanguage() },
    });
    if (!response.ok) throw Error("The update service could not be reached.");
    const result = await response.json();
    if (typeof result.currentVersion !== "string")
      throw Error("The update service could not be reached.");
    return result;
  } finally {
    clearTimeout(deadline);
  }
}

export function checkRelease(refresh = false) {
  if (request) return request;
  lastCheck = Date.now();
  publish({ ...snapshot, checking: true });
  request = readRelease(refresh ? "?refresh=1" : "")
    .then((data) => {
      publish({
        data,
        error: data.error
          ? "GitHub release information is temporarily unavailable."
          : "",
        checking: false,
      });
      return data;
    })
    .catch(() => {
      publish({
        ...snapshot,
        error: "The update service could not be reached.",
        checking: false,
      });
      return null;
    })
    .finally(() => {
      request = null;
    });
  return request;
}
function checkWhenVisible() {
  if (
    document.visibilityState !== "hidden" &&
    Date.now() - lastCheck >= interval
  )
    void checkRelease();
}
function checkAfterReconnect() {
  if (snapshot.error && document.visibilityState !== "hidden")
    void checkRelease();
  else checkWhenVisible();
}
function subscribe(observer) {
  observers.add(observer);
  if (observers.size === 1) {
    timer = setInterval(checkWhenVisible, interval);
    document.addEventListener("visibilitychange", checkWhenVisible);
    window.addEventListener("online", checkAfterReconnect);
    checkWhenVisible();
  }
  return () => {
    observers.delete(observer);
    if (!observers.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkWhenVisible);
      window.removeEventListener("online", checkAfterReconnect);
    }
  };
}
const state = () => snapshot;
export function useStudioRelease(checkOnOpen = false) {
  const result = useSyncExternalStore(subscribe, state, state);
  useEffect(() => {
    if (checkOnOpen && document.visibilityState !== "hidden")
      void checkRelease();
  }, [checkOnOpen]);
  return result;
}
