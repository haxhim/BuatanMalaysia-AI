import { useEffect, useState } from "react";
import { api } from "../ui";

// Entries live outside the dashboard's shared notes and records envelope.
// Page by stable ID and never let a previous workspace's request replace this one.
export function useBusinessLibrary(integration, kind) {
  const path =
    integration && "integrations/" + integration + "/business/" + kind;
  const [state, setState] = useState(null);
  const [version, refresh] = useState(0);
  useEffect(() => {
    if (!path) return;
    let active = true;
    async function read() {
      const items = [];
      let cursor = null;
      do {
        const page = await api(
          path + (cursor ? "?after=" + encodeURIComponent(cursor) : ""),
        );
        if (!active) return;
        items.push(...page.items);
        cursor = page.next;
      } while (cursor);
      setState({ path, items });
    }
    read().catch((error) => {
      if (active) setState({ path, error: error.message, items: [] });
    });
    return () => {
      active = false;
    };
  }, [path, version]);

  async function change(previous, next) {
    const payload = next
      ? { ...next, revision: previous?.revision }
      : { id: previous.id, revision: previous.revision };
    let result;
    try {
      result = await api(
        path,
        !next ? "DELETE" : previous ? "PUT" : "POST",
        payload,
      );
    } catch (error) {
      if (error.status === 409) refresh((n) => n + 1);
      throw error;
    }
    setState((current) =>
      current?.path !== path
        ? current
        : {
            path,
            items: !previous
              ? [...current.items, result.item]
              : current.items.flatMap((item) =>
                  item.id !== previous.id ? [item] : next ? [result.item] : [],
                ),
          },
    );
  }
  return {
    items: state?.path === path ? state.items : [],
    loading: !!path && state?.path !== path,
    error: state?.path === path ? state.error : null,
    retry: () => refresh((n) => n + 1),
    change,
  };
}
