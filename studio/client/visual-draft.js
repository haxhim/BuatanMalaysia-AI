import { useRef, useState, useLayoutEffect } from "react";
import {
  assetReference,
  assetType,
  validProjectPath,
} from "../shared/project-paths.js";

const maxImageBytes = 4 * 1024 * 1024;
const allowedImages = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

// File changes are checked individually so undo never replaces unrelated Code edits.
export function useVisualDraft({
  id,
  files,
  setFiles,
  project,
  setProject,
  saveLockRef,
  lang,
}) {
  const [history, setHistory] = useState([]);
  const [uploading, setUploading] = useState(false);
  const current = useRef({ id, files, project });
  // Workspace is keyed by the project id. Keep an event-time snapshot of the committed draft.
  useLayoutEffect(() => {
    current.current = { id, files, project };
  }, [id, files, project]);
  useLayoutEffect(
    () => () => {
      current.current = { id: null, files: {}, project: null };
    },
    [],
  );

  function write(before, after, details) {
    const changes = Object.keys(after)
      .filter((path) => before[path] !== after[path])
      .map((path) => ({ path, before: before[path], after: after[path] }));
    if (!changes.length) return false;
    const snapshot = current.current;
    if (
      snapshot.id !== id ||
      changes.some((edit) => snapshot.files[edit.path] !== edit.before)
    )
      throw Error("The page source changed. Select the element again.");
    const next = { ...snapshot.files };
    for (const change of changes) next[change.path] = change.after;
    current.current = { ...snapshot, files: next };
    setFiles(next);
    setHistory((entries) => [...entries.slice(-29), { ...details, changes }]);
    return true;
  }

  const last = history.at(-1);
  const canUndo = Boolean(
    last && last.changes.every((edit) => files[edit.path] === edit.after),
  );
  function undo() {
    const snapshot = current.current;
    if (
      !last ||
      snapshot.id !== id ||
      last.changes.some((edit) => snapshot.files[edit.path] !== edit.after)
    )
      throw Error("The page source changed. Select the element again.");
    const next = { ...snapshot.files };
    for (const change of last.changes) {
      if (change.before === undefined) delete next[change.path];
      else next[change.path] = change.before;
    }
    current.current = { ...snapshot, files: next };
    setFiles(next);
    setHistory((entries) => entries.slice(0, -1));
    return last;
  }

  async function upload(file) {
    const detected = assetType(file.name);
    if (!allowedImages.has(detected) || (file.type && file.type !== detected))
      throw Error("Choose a PNG, JPEG, WebP or GIF image.");
    if (!file.size || file.size > maxImageBytes)
      throw Error("Choose an image up to 4 MiB.");
    const baseline = current.current.project;
    if (!baseline || baseline.id !== id || saveLockRef.current)
      throw Error("A save or upload is in progress. Try again.");
    saveLockRef.current = true;
    setUploading(true);
    try {
      const query = new URLSearchParams({
        name: file.name,
        revision: String(baseline.revision),
      });
      const response = await fetch(
        "/api/projects/" + encodeURIComponent(id) + "/media-upload?" + query,
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": detected,
            "X-Studio-Request": "1",
            "X-Studio-Language": lang,
          },
          body: file,
        },
      );
      const result = await response.json().catch(() => ({}));
      if (response.status === 409)
        throw Error(
          "The saved project changed. Keep your draft and reopen the current revision before uploading.",
        );
      if (!response.ok)
        throw Error(result.error || "The image could not be uploaded.");
      if (
        !validProjectPath(result.path) ||
        !assetReference.test(result.reference) ||
        !Number.isInteger(result.revision)
      )
        throw Error("The server returned an incomplete upload.");
      if (current.current.id !== id)
        throw Error("This project is no longer open.");
      // The upload adds precisely one asset to the saved revision. All local source edits stay in the draft.
      setProject((saved) =>
        saved?.id === id
          ? {
              ...saved,
              sample: result.created ? false : saved.sample,
              revision: result.revision,
              files: { ...saved.files, [result.path]: result.reference },
            }
          : saved,
      );
      const snapshot = current.current.files;
      if (
        Object.hasOwn(snapshot, result.path) &&
        snapshot[result.path] !== result.reference
      )
        throw Error(
          "This asset name is already used by an unsaved file. Rename the image and try again.",
        );
      const next = { ...snapshot, [result.path]: result.reference };
      current.current = { ...current.current, files: next };
      setFiles(next);
      return result.path;
    } catch (error) {
      if (error instanceof TypeError)
        throw Error("Connection lost. Reconnect and try again.");
      throw error;
    } finally {
      saveLockRef.current = false;
      if (current.current.id === id) setUploading(false);
    }
  }
  return { write, undo, canUndo, upload, uploading };
}
