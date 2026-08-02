import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { initializeDatabase } from "./services/inventoryDb";
import "./styles.css";

initializeDatabase().catch(console.error);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster position="top-right" toastOptions={{ className: "gaming-toast", duration: 3500 }} />
    </BrowserRouter>
  </React.StrictMode>,
);
