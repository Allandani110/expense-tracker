import React, { useState, useEffect, useMemo } from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

// ExpenseTracker.jsx
// Single-file React component for a complete Expense Tracker app.
// - Uses Tailwind CSS classes for styling
// - Persists data to localStorage
// - Add / Edit / Delete expenses
// - Filter by month and category
// - Simple pie chart summary using recharts

const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Entertainment",
  "Health",
  "Education",
  "Other",
];

const STORAGE_KEY = "expense_tracker_v1";

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

function formatCurrency(num) {
  return Number(num).toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export default function ExpenseTracker() {
  const [expenses, setExpenses] = useState([]);
  const [filterMonth, setFilterMonth] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [editing, setEditing] = useState(null);

  // Load from localStorage
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setExpenses(parsed);
      } catch (e) {
        console.warn("Failed to parse stored expenses", e);
      }
    }
  }, []);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses]);

  const addExpense = (payload) => {
    setExpenses((prev) => [{ id: uid(), ...payload }, ...prev]);
  };

  const updateExpense = (id, payload) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...payload } : e)));
    setEditing(null);
  };

  const deleteExpense = (id) => {
    if (!confirm("Delete this expense?")) return;
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const monthsInData = useMemo(() => {
    const set = new Set(expenses.map((e) => e.date.slice(0, 7))); // YYYY-MM
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [expenses]);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (filterMonth !== "all" && e.date.slice(0, 7) !== filterMonth) return false;
      if (filterCategory !== "all" && e.category !== filterCategory) return false;
      return true;
    });
  }, [expenses, filterMonth, filterCategory]);

  const total = filtered.reduce((s, e) => s + Number(e.amount), 0);

  // summary per category for chart
  const summary = useMemo(() => {
    const map = new Map();
    filtered.forEach((e) => {
      map.set(e.category, (map.get(e.category) || 0) + Number(e.amount));
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [filtered]);

  return (
    <div className="min-h-screen bg-slate-50 p-6 sm:p-10">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Expense Tracker</h1>
          <div className="text-sm text-slate-600">Localstorage saved • Responsive • Tailwind</div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-semibold text-lg mb-4">Add / Edit Expense</h2>
            <ExpenseForm
              categories={CATEGORIES}
              onAdd={addExpense}
              onUpdate={updateExpense}
              editing={editing}
              onCancel={() => setEditing(null)}
            />

            <div className="mt-6">
              <h3 className="font-medium mb-3">Filters</h3>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <select
                  value={filterMonth}
                  onChange={(e) => setFilterMonth(e.target.value)}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="all">All months</option>
                  {monthsInData.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="border rounded-md px-3 py-2"
                >
                  <option value="all">All categories</option>
                  {CATEGORIES.map((c) => (
                    <option value={c} key={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <div className="ml-auto flex items-center gap-3">
                  <div className="text-sm text-slate-700">Total: <strong>{formatCurrency(total)}</strong></div>
                  <button
                    onClick={() => {
                      setFilterMonth("all");
                      setFilterCategory("all");
                    }}
                    className="text-sm px-3 py-1 rounded-md border"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-medium mb-3">Expenses</h3>
              <ExpenseList
                items={filtered}
                onEdit={(id) => setEditing(expenses.find((e) => e.id === id))}
                onDelete={deleteExpense}
              />
            </div>
          </div>

          <aside className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="font-semibold text-lg mb-4">Summary</h2>
            <div className="h-56">
              {summary.length === 0 ? (
                <div className="text-sm text-slate-500">No data to show</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={summary}
                      dataKey="value"
                      nameKey="name"
                      outerRadius={80}
                      label={(entry) => `${entry.name} (${Math.round((entry.value / total) * 100)}%)`}
                    >
                      {summary.map((_, i) => (
                        <Cell key={i} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="mt-4">
              <h4 className="font-medium">Top categories</h4>
              <ul className="mt-2 space-y-2">
                {summary
                  .sort((a, b) => b.value - a.value)
                  .slice(0, 5)
                  .map((s) => (
                    <li key={s.name} className="flex justify-between text-sm">
                      <span>{s.name}</span>
                      <span className="font-semibold">{formatCurrency(s.value)}</span>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="mt-6 text-xs text-slate-500">Tip: Click an expense's Edit button to load it into the form.</div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function ExpenseForm({ categories, onAdd, editing, onUpdate, onCancel }) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState(categories[0]);

  useEffect(() => {
    if (editing) {
      setTitle(editing.title);
      setAmount(editing.amount);
      setDate(editing.date);
      setCategory(editing.category);
    } else {
      setTitle("");
      setAmount("");
      setDate("");
      setCategory(categories[0]);
    }
  }, [editing, categories]);

  const submit = (e) => {
    e.preventDefault();
    if (!title || !amount || !date) {
      alert("Please fill title, amount and date");
      return;
    }
    const payload = { title, amount: Number(amount), date, category };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    setTitle("");
    setAmount("");
    setDate("");
    setCategory(categories[0]);
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <input
        className="border rounded-md px-3 py-2"
        placeholder="Title (e.g., Lunch at cafe)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        className="border rounded-md px-3 py-2"
        placeholder="Amount"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        type="number"
        step="0.01"
      />

      <input
        className="border rounded-md px-3 py-2"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />

      <select value={category} onChange={(e) => setCategory(e.target.value)} className="border rounded-md px-3 py-2">
        {categories.map((c) => (
          <option value={c} key={c}>
            {c}
          </option>
        ))}
      </select>

      <div className="sm:col-span-2 flex gap-3 mt-1">
        <button className="px-4 py-2 rounded-2xl bg-sky-600 text-white font-medium" type="submit">
          {editing ? "Update Expense" : "Add Expense"}
        </button>
        {editing ? (
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-2xl border">
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  );
}

function ExpenseList({ items, onEdit, onDelete }) {
  if (items.length === 0) return <div className="text-sm text-slate-500">No expenses found.</div>;

  return (
    <div className="divide-y">
      {items.map((item) => (
        <div key={item.id} className="py-3 flex items-center justify-between">
          <div>
            <div className="font-medium">{item.title}</div>
            <div className="text-xs text-slate-500">{item.category} • {item.date}</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="font-semibold">{formatCurrency(item.amount)}</div>
            <button
              onClick={() => onEdit(item.id)}
              className="px-3 py-1 border rounded-md text-sm"
            >
              Edit
            </button>
            <button
              onClick={() => onDelete(item.id)}
              className="px-3 py-1 bg-red-50 border border-red-200 text-red-600 rounded-md text-sm"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
