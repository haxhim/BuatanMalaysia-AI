import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./studio.css";
import "./studio-design.css";
import { preferredLanguage, translator } from "./ui";
if (location.hash === "#/chatgpt-return") {
  window.close();
  document.getElementById("root").textContent = translator(preferredLanguage())(
    "Return to Studio to finish connecting ChatGPT. You can close this tab.",
  );
} else createRoot(document.getElementById("root")).render(<App />);
