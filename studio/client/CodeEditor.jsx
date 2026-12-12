import React, { useEffect, useLayoutEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { Decoration, WidgetType } from "@codemirror/view";
import { Annotation, Compartment, EditorState } from "@codemirror/state";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { openSearchPanel } from "@codemirror/search";
import { useStudio, dictionaries } from "./ui";
const languages = { html, css, js: javascript, json };
const ghost = new Compartment();
const fromProject = Annotation.define();
class Suggestion extends WidgetType {
  constructor(text) {
    super();
    this.text = text;
  }
  toDOM() {
    const span = document.createElement("span");
    span.className = "code-suggestion";
    span.textContent = this.text;
    return span;
  }
}

export function CodeEditor({ file, value, onChange, searchRef, selectionRef, jump, onJumped, completion, onComplete }) {
  const node = useRef(null),
    view = useRef(null),
    cb = useRef(onChange),
    latest = useRef(value);
  useLayoutEffect(() => {
    cb.current = onChange;
    latest.current = value;
  }, [onChange, value]);
  const { t, theme, lang } = useStudio();
  useEffect(() => {
    const language = languages[file.split(".").pop()];
    const editor = new EditorView({
      parent: node.current,
      state: EditorState.create({
        doc: latest.current,
        extensions: [
          basicSetup,
          ghost.of([]),
          EditorState.phrases.of(dictionaries[lang]),
          ...(language ? [language()] : []),
          ...(theme === "dark" ? [oneDark] : []),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            "aria-label": t("Source editor") + " · " + file,
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged && !u.transactions.some(tr => tr.annotation(fromProject)))
              cb.current(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    searchRef.current = () => openSearchPanel(editor);
    selectionRef.current = () => {
      const { from, to } = editor.state.selection.main;
      return { path: file, from, to, line: editor.state.doc.lineAt(from).number };
    };
    return () => {
      editor.destroy();
      view.current = null;
      searchRef.current = null;
      selectionRef.current = null;
    };
  }, [file, theme, lang, t, searchRef, selectionRef]);
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value.replace(/\r\n?/g, "\n"))
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: value },
        annotations: fromProject.of(true),
      });
  }, [value]);
  useEffect(() => {
    const editor = view.current;
    if (!editor || jump?.path !== file) return;
    const { doc } = editor.state;
    const line = jump.column && jump.line && doc.line(Math.min(doc.lines, jump.line));
    const from = line ? Math.min(line.to, line.from + jump.column - 1) : jump.from;
    const to = line ? Math.min(line.to, from + 1) : jump.to;
    if (from >= 0 && from <= to && to <= doc.length) {
      editor.dispatch({ selection: { anchor: from, head: to }, scrollIntoView: true });
      editor.focus();
    }
    onJumped(null);
  }, [jump, file, onJumped]);
  useEffect(() => {
    const editor = view.current;
    if (!editor || !completion) return;
    const { from, text } = completion;
    const marks = Decoration.set([Decoration.widget({
      widget: new Suggestion(text), side: 1,
    }).range(from)]);
    const doc = editor.state.doc;
    editor.dispatch({
      effects: ghost.reconfigure(EditorView.decorations.of(v => v.state.doc === doc ? marks : Decoration.none)),
      scrollIntoView: true,
    });
    return () => {
      if (editor === view.current) editor.dispatch({ effects: ghost.reconfigure([]) });
    };
  }, [completion, file, theme, lang, t]);
  return <div onKeyDownCapture={e => {
    if (!completion || e.isComposing || e.shiftKey || e.metaKey || e.altKey || e.ctrlKey) return;
    const range = view.current.state.selection.main;
    if (e.key === "Escape" || (e.key === "Tab" && range.empty && range.from === completion.from)) {
      e.preventDefault();
      e.stopPropagation();
      onComplete(e.key === "Tab");
    }
  }} className="cm-container" ref={node} />;
}
