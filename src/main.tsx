import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/doto/latin-900.css";
import "@fontsource-variable/victor-mono/wght.css";
import "./styles/story.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
