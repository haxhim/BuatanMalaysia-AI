import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { queryLimit, searchProject } from "../shared/project-search.js";
import { Icon, Modal, useStudio } from "./ui";
import "./project-search.css";

export function ProjectSearch({ files, initialMode = "file", onJump, close }) {
  const { t } = useStudio();
  const [mode, setMode] = useState(initialMode);
  const [query, setQuery] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [current, setCurrent] = useState(0);
  const input = useRef(null);
  const selected = useRef(null);
  const listId = useId();
  const { results, truncated } = useMemo(
    () => searchProject(files, mode, query, matchCase),
    [files, mode, query, matchCase],
  );
  const active = Math.min(current, results.length - 1);
  const prompt =
    mode === "file" ? t("File name or path") : t("Find text in all files");
  let status = t("Search results") + " · " + results.length;
  if (truncated) status = t("Showing the first 100 matches. Refine your search.");
  else if (mode === "text" && !query)
    status = t("Type to search across project files.");
  else if (!results.length) status = t("No results");

  useEffect(() => {
    input.current.focus();
  }, []);
  useEffect(() => {
    selected.current?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  function open({ path, from, to }) {
    close();
    onJump({ path, from, to });
  }

  function navigate(event) {
    if (event.nativeEvent.isComposing || !results.length) return;
    if (event.key === "Enter") {
      event.preventDefault();
      open(results[active]);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setCurrent((active + step + results.length) % results.length);
    }
    // The parent dialog handles Escape, including when focus is on a switch.
  }

  return (
    <Modal wide title={t("Search project")} close={close}>
      <div className="project-search">
        <div className="project-search-modes">
          {["file", "text"].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setCurrent(0);
                input.current.focus();
                input.current.select();
              }}
            >
              <Icon name={value === "file" ? "file" : "text"} size={15} />
              {value === "file" ? t("Files") : t("Text")}
            </button>
          ))}
        </div>
        <div className="filter">
          <Icon name="search" />
          <input
            ref={input}
            value={query}
            maxLength={queryLimit}
            placeholder={prompt}
            aria-label={prompt}
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls={listId}
            aria-activedescendant={active >= 0 ? listId + "-" + active : undefined}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            onChange={(e) => {
              setQuery(e.target.value);
              setCurrent(0);
            }}
            onKeyDown={navigate}
          />
          <button
            type="button"
            className="tool"
            title={t("Match case")}
            aria-label={t("Match case")}
            aria-pressed={matchCase}
            onClick={() => {
              setMatchCase(!matchCase);
              setCurrent(0);
              input.current.focus();
            }}
          >
            Aa
          </button>
        </div>
        <small role="status">{status}</small>
        <div
          role="listbox"
          aria-label={t("Search results")}
          id={listId}
          className="project-search-results"
        >
          {results.map((result, i) => (
            <button
              type="button"
              role="option"
              key={result.path + "-" + result.from}
              id={listId + "-" + i}
              ref={active === i ? selected : null}
              aria-selected={i === active}
              tabIndex={-1}
              onClick={() => open(result)}
            >
              <Icon name="file" size={16} />
              <span className="project-search-path">{result.path}</span>
              {mode === "text" && (
                <>
                  <span className="project-search-place">
                    {t("Line")} {result.line}:{result.column}
                  </span>
                  <span className="project-search-snippet">
                    <span>{result.before}</span>
                    <mark>{result.hit}</mark>
                    <span>{result.after}</span>
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
        <div className="project-search-keys">
          <kbd>↑ ↓</kbd> {t("Navigate")}
          <kbd>↵</kbd> {t("Open")}
          <kbd>Esc</kbd> {t("Close")}
        </div>
      </div>
    </Modal>
  );
}
