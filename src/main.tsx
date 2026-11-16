import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles/global.css";
import "./styles/gallery.css";
import "./styles/modal.css";
import "./styles/pages.css";
import "./styles/exhibition.css";
import "./styles/info.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
