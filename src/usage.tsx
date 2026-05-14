import React from "react";
import ReactDOM from "react-dom/client";
import { ThemeProvider } from "./contexts/ThemeContext";
import { UsagePage } from "./pages/UsagePage";
import "./styles/globals.css";

import "./utils/demoBackend";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <UsagePage />
    </ThemeProvider>
  </React.StrictMode>
);
