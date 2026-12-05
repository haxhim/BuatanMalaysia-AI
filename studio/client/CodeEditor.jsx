import React, { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { openSearchPanel } from "@codemirror/search";
import { useStudio, dictionaries } from "./ui";
const languages = { html, css, js: javascript, json };
export function CodeEditor({ file, value, onChange, searchRef }) {
  const node = useRef(null),
    view = useRef(null),
    cb = useRef(onChange),
    latest = useRef(value);
  cb.current = onChange;
  latest.current = value;
  const { t, theme, lang } = useStudio();
  useEffect(() => {
    const language = languages[file.split(".").pop()];
    const editor = new EditorView({
      parent: node.current,
      state: EditorState.create({
        doc: latest.current,
        extensions: [
          basicSetup,
          EditorState.phrases.of(dictionaries[lang]),
          ...(language ? [language()] : []),
          ...(theme === "dark" ? [oneDark] : []),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            "aria-label": t("Source editor") + " · " + file,
          }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) cb.current(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = editor;
    searchRef.current = () => openSearchPanel(editor);
    return () => {
      editor.destroy();
      view.current = null;
      searchRef.current = null;
    };
  }, [file, theme, lang, t, searchRef]);
  useEffect(() => {
    const editor = view.current;
    if (editor && editor.state.doc.toString() !== value)
      editor.dispatch({
        changes: { from: 0, to: editor.state.doc.length, insert: value },
      });
  }, [value]);
  return <div className="cm-container" ref={node} />;
}
