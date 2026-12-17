import React, { useEffect, useState, useRef } from "react";
import Chart from "chart.js/auto";
import {
  Plus,
  Download,
  Tags,
  Pencil,
  Trash2,
  ReceiptText,
  ArrowUpRight,
} from "lucide-react";
import { Modal, download } from "./common";
const colors = [
  "#28685e",
  "#ee915b",
  "#9e92dc",
  "#e9bc49",
  "#cd737e",
  "#7894b4",
];
const seed = {
  expenses: [],
  categories: [
    "Food",
    "Transport",
    "Bills",
    "Shopping",
    "Entertainment",
    "Other",
  ].map((name, id) => ({ name, id: String(id), color: colors[id] })),
};
function useLocalStorage() {
  const [data, set] = useState(
    () => JSON.parse(localStorage.getItem("ledger")) || seed,
  );
  const latest = useRef(data);
  latest.current = data;
  useEffect(() => {
    const save = () =>
      localStorage.setItem("ledger", JSON.stringify(latest.current));
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      save();
    };
  }, []);
  useEffect(() => {
    let timer = setTimeout(
      () => localStorage.setItem("ledger", JSON.stringify(data)),
      250,
    );
    return () => clearTimeout(timer);
  }, [data]);
  return [data, set];
}
function Plot({ type, labels, data, backgroundColor }) {
  const ref = useRef();
  useEffect(() => {
    const c = new Chart(ref.current, {
      type,
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor,
            borderWidth: 0,
            borderRadius: 6,
            maxBarThickness: 36,
          },
        ],
      },
      options: {
        animation: false, maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        ...(type === "bar"
          ? {
              scales: {
                x: { grid: { display: false } },
                y: { beginAtZero: true, ticks: { maxTicksLimit: 5 } },
              },
            }
          : { cutout: "72%" }),
      },
    });
    return () => c.destroy();
  }, [type, data]);
  return (
    <div className="chart">
      <canvas ref={ref} />
    </div>
  );
}
const money = (n) =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const now = new Date(),
  today = new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
function Dot({ c }) {
  return (
    <svg width="10" height="10">
      <circle cx="5" cy="5" r="5" fill={c.color} />
    </svg>
  );
}
export default function Expenses() {
  const [{ expenses, categories }, set] = useLocalStorage();
  const [month, select] = useState(today.slice(0, 7)),
    [modal, open] = useState(""),
    [edit, pick] = useState(null);
  const close = () => {
    open("");
    pick(null);
  };
  const months = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 6 + i, 1))
      .toISOString()
      .slice(0, 7),
  );
  const sum = (a) =>
    Math.round(a.reduce((s, e) => s + e.amount, 0) * 100) / 100;
  const list = (m) =>
    expenses
      .filter((e) => e.date.startsWith(m))
      .sort((a, b) => b.date.localeCompare(a.date));
  const rows = list(month),
    total = sum(rows),
    prev = sum(list(months[4]));
  const cat = (id) => categories.find((c) => c.id === id);
  const parts = categories
    .map((c) => ({ ...c, value: sum(rows.filter((e) => e.category === c.id)) }))
    .filter((c) => c.value);
  function save(e) {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (modal === "Categories") {
      v.name = v.name.trim();
      if (
        !v.name ||
        categories.some(
          (c) =>
            c.id !== edit?.id && c.name.toLowerCase() === v.name.toLowerCase(),
        )
      )
        return alert("Choose a unique category name.");
      set({
        expenses,
        categories: edit
          ? categories.map((c) => (c === edit ? { ...edit, ...v } : c))
          : [...categories, { ...v, id: crypto.randomUUID() }],
      });
      pick(null);
      e.target.reset();
      return;
    }
    v.amount = Number(v.amount);
    if (!(v.amount > 0 && cat(v.category) && v.note.length <= 120 && v.date))
      return;
    set({
      categories,
      expenses: [{ id: crypto.randomUUID(), ...v }, ...expenses],
    });
    select(v.date.slice(0, 7));
    close();
  }
  function csv() {
    download(
      [
        "Date,Category,Amount,Note",
        ...expenses.map((e) =>
          [e.date, cat(e.category).name, e.amount, e.note]
            .map(
              (x) =>
                '"' +
                String(x)
                  .replace(/^[=+@\-\t\r]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(","),
        ),
      ].join("\r\n"),
      "expenses.csv",
    );
  }
  return (
    <>
      <div className="row">
        <div>
          <small>PROGRAM 05 / PERSONAL FINANCE</small>
          <h1>Expense tracker</h1>
        </div>
        <div className="actions">
          <button onClick={() => open("Categories")}>
            <Tags />
            Categories
          </button>
          <button className="primary" onClick={() => open("Add expense")}>
            <Plus />
            Add expense
          </button>
        </div>
      </div>
      <section className="dashboard">
        <article className="hero">
          <div className="row">
            Total spent
            <ArrowUpRight />
          </div>
          <h1>{money(total)}</h1>
          <p>
            {prev
              ? ((total / prev - 1) * 100).toFixed(1) + "% vs last month"
              : "No spending last month"}
          </p>
          <input
            type="month"
            min="1000-01"
            max="9999-12"
            value={month}
            onChange={(e) =>
              e.target.validity.valid &&
              e.target.value &&
              select(e.target.value)
            }
          />
        </article>
        <article>
          <h3>By category</h3>
          <div className="breakdown">
            <Plot
              type="doughnut"
              labels={parts.map((c) => c.name)}
              data={parts.length ? parts.map((c) => c.value) : [1]}
              backgroundColor={
                parts.length ? parts.map((c) => c.color) : ["#edf0ee"]
              }
            />
            <div>
              {(parts.length ? parts : categories).map((c) => (
                <p key={c.id}>
                  <Dot c={c} /> {c.name} {c.value ? money(c.value) : ""}
                </p>
              ))}
            </div>
          </div>
        </article>
        <article>
          <h3>Six-month trend</h3>
          <Plot
            type="bar"
            labels={months.map((m) =>
              new Date(m + "-15").toLocaleString("en", { month: "short" }),
            )}
            data={months.map((m) => sum(list(m)))}
            backgroundColor={months.map((m) =>
              m === month ? colors[0] : "#a9d6c4",
            )}
          />
        </article>
      </section>
      <article>
        <div className="row">
          <h2>Transactions · {rows.length}</h2>
          <button onClick={csv}>
            <Download />
            Export CSV
          </button>
        </div>
        {!rows.length ? (
          <div className="empty">
            <ReceiptText />
            <h3>No expenses this month</h3>Add an expense or choose another
            month.
          </div>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Note</th>
                  <th>Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td>{e.date}</td>
                    <td>
                      <span className="tag">
                        <Dot c={cat(e.category)} /> {cat(e.category).name}
                      </span>
                    </td>
                    <td>{e.note}</td>
                    <td>
                      <b>{money(e.amount)}</b>
                    </td>
                    <td>
                      <button
                        className="icon"
                        aria-label="Delete expense"
                        onClick={() =>
                          confirm("Delete this expense?") &&
                          set({
                            categories,
                            expenses: expenses.filter((x) => x !== e),
                          })
                        }
                      >
                        <Trash2 />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
      {modal && (
        <Modal title={modal} close={close}>
          {modal === "Categories" &&
            categories.map((c) => (
              <div className="row" key={c.id}>
                <span>
                  <Dot c={c} /> {c.name}
                </span>
                <div className="actions">
                  <button
                    className="icon"
                    aria-label="Edit category"
                    onClick={() => pick(c)}
                  >
                    <Pencil />
                  </button>
                  <button
                    className="icon"
                    aria-label="Delete category"
                    onClick={() => {
                      if (expenses.some((e) => e.category === c.id))
                        return alert("Category in use");
                      if (confirm("Remove category?")) {
                        pick(null);
                        set({
                          expenses,
                          categories: categories.filter((x) => x !== c),
                        });
                      }
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            ))}
          <form key={edit?.id} onSubmit={save}>
            {modal === "Categories" ? (
              <>
                <label>
                  Category name
                  <input
                    name="name"
                    maxLength="32"
                    required
                    defaultValue={edit?.name}
                  />
                </label>
                <label>
                  Colour
                  <input
                    type="color"
                    name="color"
                    defaultValue={edit?.color || colors[0]}
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  Amount (₹)
                  <input
                    name="amount"
                    type="number"
                    min=".01"
                    step=".01"
                    max="999999999"
                    required
                  />
                </label>
                <label>
                  Category
                  <select required name="category">
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Date
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={today}
                    min="1000-01-01"
                    max="9999-12-31"
                  />
                </label>
                <label>
                  Note
                  <input name="note" maxLength="120" />
                </label>
              </>
            )}
            <button className="primary">
              {edit
                ? "Save changes"
                : modal === "Categories"
                  ? "Add category"
                  : "Save expense"}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

