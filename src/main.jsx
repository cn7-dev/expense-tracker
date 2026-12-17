import React from "react";
import { createRoot } from "react-dom/client";
import { Wallet } from "lucide-react";
import Page from "./Expenses";
import "./style.css";
createRoot(document.querySelector("#root")).render(
  <>
    <header>
      <nav>
        <strong>
          <Wallet /> Expense Tracker
        </strong>
        <small>LOCAL STORAGE</small>
      </nav>
    </header>
    <main>
      <Page />
    </main>
  </>,
);
