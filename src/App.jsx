import { useState, useEffect, useRef, useMemo, useCallback } from "react";

const MOCK_API_EXPENSES = [
  { id: 1, description: "Grocery Shopping", amount: 84.5, category: "Food", date: "2026-05-01" },
  { id: 2, description: "Netflix Subscription", amount: 15.99, category: "Entertainment", date: "2026-05-02" },
  { id: 3, description: "Electricity Bill", amount: 120.0, category: "Utilities", date: "2026-05-03" },
  { id: 4, description: "Gym Membership", amount: 49.0, category: "Health", date: "2026-05-05" },
  { id: 5, description: "Uber Ride", amount: 18.75, category: "Transport", date: "2026-05-07" },
  { id: 6, description: "Coffee & Snacks", amount: 22.4, category: "Food", date: "2026-05-08" },
  { id: 7, description: "Book Purchase", amount: 34.0, category: "Education", date: "2026-05-10" },
  { id: 8, description: "Internet Bill", amount: 59.99, category: "Utilities", date: "2026-05-12" },
];

const CATEGORIES = ["Food", "Transport", "Entertainment", "Utilities", "Health", "Education", "Shopping", "Other"];

const CATEGORY_COLORS = {
  Food: "#E24B4A",
  Transport: "#378ADD",
  Entertainment: "#7F77DD",
  Utilities: "#1D9E75",
  Health: "#D4537E",
  Education: "#BA7517",
  Shopping: "#D85A30",
  Other: "#888780",
};

const fetchMockExpenses = () =>
  new Promise((resolve) => setTimeout(() => resolve(MOCK_API_EXPENSES), 900));

let nextId = MOCK_API_EXPENSES.length + 1;

export default function App() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ description: "", amount: "", category: "Food", date: "" });
  const [filterCategory, setFilterCategory] = useState("All");
  const [sortBy, setSortBy] = useState("date-desc");
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [notification, setNotification] = useState(null);

  const descriptionRef = useRef(null);

  useEffect(() => {
    fetchMockExpenses().then((data) => {
      setExpenses(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (showForm && descriptionRef.current) {
      setTimeout(() => descriptionRef.current?.focus(), 50);
    }
  }, [showForm]);

  const handleFormChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const showNotif = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 2500);
  };

  const handleSubmit = useCallback(() => {
    if (!form.description.trim() || !form.amount || !form.date) {
      showNotif("Please fill in all fields.", "error");
      return;
    }
    const amt = parseFloat(form.amount);
    if (isNaN(amt) || amt <= 0) {
      showNotif("Enter a valid amount.", "error");
      return;
    }
    const newExpense = { id: nextId++, description: form.description.trim(), amount: amt, category: form.category, date: form.date };
    setExpenses((prev) => [newExpense, ...prev]);
    setForm({ description: "", amount: "", category: "Food", date: "" });
    setShowForm(false);
    showNotif("Expense added!");
  }, [form]);

  const handleDelete = useCallback((id) => {
    setDeletingId(id);
    setTimeout(() => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      setDeletingId(null);
      showNotif("Expense removed.");
    }, 300);
  }, []);

  const filteredSorted = useMemo(() => {
    let result = filterCategory === "All" ? expenses : expenses.filter((e) => e.category === filterCategory);
    return [...result].sort((a, b) => {
      if (sortBy === "date-desc") return new Date(b.date) - new Date(a.date);
      if (sortBy === "date-asc") return new Date(a.date) - new Date(b.date);
      if (sortBy === "amount-desc") return b.amount - a.amount;
      if (sortBy === "amount-asc") return a.amount - b.amount;
      return 0;
    });
  }, [expenses, filterCategory, sortBy]);

  const stats = useMemo(() => {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const thisMonth = expenses.filter((e) => e.date.startsWith("2026-05")).reduce((s, e) => s + e.amount, 0);
    const byCategory = CATEGORIES.reduce((acc, cat) => {
      acc[cat] = expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0);
      return acc;
    }, {});
    const topCat = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
    return { total, thisMonth, count: expenses.length, topCat };
  }, [expenses]);

  const chartData = useMemo(() => {
    const byCategory = CATEGORIES.map((cat) => ({
      cat,
      total: expenses.filter((e) => e.category === cat).reduce((s, e) => s + e.amount, 0),
    })).filter((d) => d.total > 0).sort((a, b) => b.total - a.total);
    const max = byCategory[0]?.total || 1;
    return byCategory.map((d) => ({ ...d, pct: (d.total / max) * 100 }));
  }, [expenses]);

  const today = new Date().toISOString().split("T")[0];

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif", maxWidth: 780, margin: "0 auto", padding: "2rem 1rem", minHeight: "100vh", color: "var(--color-text-primary)" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;1,9..40,300&family=DM+Mono:wght@400;500&display=swap');
        .expense-row { transition: opacity 0.28s, transform 0.28s; }
        .expense-row.deleting { opacity: 0; transform: translateX(18px); }
        .form-panel { animation: slideDown 0.22s ease; }
        @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .notif { animation: fadeUp 0.2s ease; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .add-btn:hover { background: var(--color-background-secondary) !important; }
        .del-btn { opacity: 0; transition: opacity 0.15s; }
        .expense-row:hover .del-btn { opacity: 1; }
        input, select { background: var(--color-background-primary) !important; color: var(--color-text-primary) !important; border: 0.5px solid var(--color-border-secondary) !important; border-radius: 8px !important; padding: 8px 12px !important; font-size: 14px !important; font-family: inherit !important; outline: none; }
        input:focus, select:focus { border-color: var(--color-border-primary) !important; box-shadow: 0 0 0 2px rgba(55,138,221,0.15); }
        .pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 20px; font-size: 12px; font-weight: 500; }
      `}</style>

      {notification && (
        <div className="notif" style={{ position: "fixed", bottom: 28, right: 28, zIndex: 999, padding: "10px 20px", borderRadius: 10, background: notification.type === "error" ? "#FCEBEB" : "#EAF3DE", color: notification.type === "error" ? "#A32D2D" : "#3B6D11", border: `0.5px solid ${notification.type === "error" ? "#F7C1C1" : "#C0DD97"}`, fontSize: 14, fontWeight: 500, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
          {notification.type === "error" ? "⚠ " : "✓ "}{notification.msg}
        </div>
      )}

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2rem" }}>
        <div>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "var(--color-text-tertiary)", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4 }}>May 2026</div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 500, letterSpacing: -0.5 }}>Expense Tracker</h1>
        </div>
        <button onClick={() => setShowForm((v) => !v)} style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 18px", borderRadius: 10, border: "0.5px solid var(--color-border-secondary)", background: showForm ? "var(--color-background-secondary)" : "var(--color-background-primary)", cursor: "pointer", fontSize: 14, fontWeight: 500, color: "var(--color-text-primary)", transition: "all 0.15s" }}>
          <span style={{ fontSize: 18, lineHeight: 1 }}>{showForm ? "✕" : "+"}</span>
          {showForm ? "Cancel" : "Add Expense"}
        </button>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="form-panel" style={{ background: "var(--color-background-secondary)", borderRadius: 14, border: "0.5px solid var(--color-border-tertiary)", padding: "1.25rem 1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr 1fr", gap: 10, alignItems: "end" }}>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 500 }}>Description</label>
              <input ref={descriptionRef} name="description" value={form.description} onChange={handleFormChange} placeholder="What did you spend on?" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 500 }}>Amount (₹)</label>
              <input name="amount" type="number" min="0" value={form.amount} onChange={handleFormChange} placeholder="0.00" style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 500 }}>Category</label>
              <select name="category" value={form.category} onChange={handleFormChange} style={{ width: "100%", boxSizing: "border-box" }}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 500 }}>Date</label>
              <input name="date" type="date" value={form.date} max={today} onChange={handleFormChange} style={{ width: "100%", boxSizing: "border-box" }} />
            </div>
          </div>
          <div style={{ marginTop: 14, display: "flex", justifyContent: "flex-end" }}>
            <button onClick={handleSubmit} style={{ padding: "9px 22px", borderRadius: 9, border: "none", background: "#378ADD", color: "#fff", fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
              Add Expense
            </button>
          </div>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: "1.5rem" }}>
        {[
          { label: "Total Spent", value: `₹${stats.total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
          { label: "This Month", value: `₹${stats.thisMonth.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` },
          { label: "Transactions", value: stats.count },
        ].map(({ label, value }) => (
          <div key={label} style={{ background: "var(--color-background-secondary)", borderRadius: 10, padding: "1rem", textAlign: "center" }}>
            <div style={{ fontSize: 12, color: "var(--color-text-secondary)", marginBottom: 5, fontWeight: 500 }}>{label}</div>
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 22, fontWeight: 500 }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      {!loading && chartData.length > 0 && (
        <div style={{ background: "var(--color-background-secondary)", borderRadius: 12, border: "0.5px solid var(--color-border-tertiary)", padding: "1.25rem 1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--color-text-secondary)", marginBottom: "1rem" }}>Spending by category</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {chartData.map(({ cat, total, pct }) => (
              <div key={cat} style={{ display: "grid", gridTemplateColumns: "100px 1fr 80px", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 13, color: "var(--color-text-secondary)" }}>{cat}</span>
                <div style={{ height: 6, borderRadius: 3, background: "var(--color-background-primary)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", borderRadius: 3, background: CATEGORY_COLORS[cat] || "#888", transition: "width 0.5s ease" }} />
                </div>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, textAlign: "right", color: "var(--color-text-primary)" }}>₹{total.toFixed(0)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: "1rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", flex: 1 }}>
          {["All", ...CATEGORIES].map((cat) => (
            <button key={cat} onClick={() => setFilterCategory(cat)} style={{ padding: "5px 12px", borderRadius: 20, border: `0.5px solid ${filterCategory === cat ? "var(--color-border-primary)" : "var(--color-border-tertiary)"}`, background: filterCategory === cat ? "var(--color-background-primary)" : "transparent", color: filterCategory === cat ? "var(--color-text-primary)" : "var(--color-text-secondary)", fontSize: 12, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s" }}>
              {cat}
            </button>
          ))}
        </div>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} style={{ fontSize: 12, padding: "5px 10px" }}>
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
          <option value="amount-desc">Highest amount</option>
          <option value="amount-asc">Lowest amount</option>
        </select>
      </div>

      {/* Expense List */}
      <div style={{ background: "var(--color-background-primary)", borderRadius: 14, border: "0.5px solid var(--color-border-tertiary)", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 14 }}>
            <div style={{ marginBottom: 10, fontSize: 24 }}>⟳</div>
            Loading expenses…
          </div>
        ) : filteredSorted.length === 0 ? (
          <div style={{ padding: "3rem", textAlign: "center", color: "var(--color-text-tertiary)", fontSize: 14 }}>
            No expenses found.
          </div>
        ) : (
          filteredSorted.map((expense, i) => (
            <div key={expense.id} className={`expense-row${deletingId === expense.id ? " deleting" : ""}`} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", borderBottom: i < filteredSorted.length - 1 ? "0.5px solid var(--color-border-tertiary)" : "none", position: "relative" }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: CATEGORY_COLORS[expense.category] + "22", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontSize: 16 }}>{
                  { Food: "🍽", Transport: "🚌", Entertainment: "🎬", Utilities: "💡", Health: "❤️", Education: "📚", Shopping: "🛍", Other: "📌" }[expense.category] || "💸"
                }</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{expense.description}</div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="pill" style={{ background: CATEGORY_COLORS[expense.category] + "22", color: CATEGORY_COLORS[expense.category] }}>{expense.category}</span>
                  <span style={{ fontSize: 12, color: "var(--color-text-tertiary)" }}>{new Date(expense.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                </div>
              </div>
              <div style={{ fontFamily: "'DM Mono', monospace", fontWeight: 500, fontSize: 16, flexShrink: 0 }}>
                ₹{expense.amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <button className="del-btn" onClick={() => handleDelete(expense.id)} style={{ padding: "5px 8px", borderRadius: 7, border: "0.5px solid var(--color-border-tertiary)", background: "transparent", cursor: "pointer", color: "var(--color-text-tertiary)", fontSize: 14, lineHeight: 1, fontFamily: "inherit" }} aria-label="Delete expense">✕</button>
            </div>
          ))
        )}
      </div>

      {!loading && filteredSorted.length > 0 && (
        <div style={{ marginTop: 12, textAlign: "right", fontFamily: "'DM Mono', monospace", fontSize: 13, color: "var(--color-text-secondary)" }}>
          {filteredSorted.length} transaction{filteredSorted.length !== 1 ? "s" : ""} · Total: ₹{filteredSorted.reduce((s, e) => s + e.amount, 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      )}
    </div>
  );
}

