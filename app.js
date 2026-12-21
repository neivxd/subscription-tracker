"use strict";

const STORAGE_KEY = "subtrack-subscriptions-v1";
const CATEGORY_COLORS = {
  Music: "#7c5cff",
  Video: "#ff5c7a",
  Cloud: "#38bdf8",
  Productivity: "#00d4a6",
  Gaming: "#f472b6",
  Fitness: "#a3e635",
  Education: "#fbbf24",
  Other: "#94a3b8",
};

const $ = (id) => document.getElementById(id);
const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

function daysFromNow(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

function toISODate(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function demoData() {
  return [
    { id: crypto.randomUUID(), name: "Music Student Plan", cost: 69, cycle: "monthly", date: daysFromNow(4), category: "Music", trial: false, paused: false, notes: "Student pricing" },
    { id: crypto.randomUUID(), name: "Music Premium Trial", cost: 155, cycle: "monthly", date: daysFromNow(11), category: "Music", trial: true, paused: false, notes: "Cancel a day before it converts" },
    { id: crypto.randomUUID(), name: "Video Streaming", cost: 149, cycle: "monthly", date: daysFromNow(6), category: "Video", trial: false, paused: false, notes: "" },
    { id: crypto.randomUUID(), name: "Cloud Storage 200 GB", cost: 130, cycle: "monthly", date: daysFromNow(16), category: "Cloud", trial: false, paused: false, notes: "Photos and backups" },
    { id: crypto.randomUUID(), name: "Fitness App Pro", cost: 999, cycle: "yearly", date: daysFromNow(42), category: "Fitness", trial: false, paused: false, notes: "" },
    { id: crypto.randomUUID(), name: "Game Pass", cost: 349, cycle: "monthly", date: daysFromNow(21), category: "Gaming", trial: false, paused: true, notes: "Paused during exams" },
  ];
}

let subscriptions = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch (_) { /* fall through to demo data */ }
  return demoData();
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(subscriptions));
}

function monthlyCost(sub) {
  if (sub.cycle === "yearly") return sub.cost / 12;
  if (sub.cycle === "weekly") return sub.cost * 52 / 12;
  return sub.cost;
}

function daysUntil(isoDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(isoDate + "T00:00:00");
  return Math.round((target - today) / 86400000);
}

function formatDate(isoDate) {
  return new Date(isoDate + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function dueLabel(days) {
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

function active() {
  return subscriptions.filter((s) => !s.paused);
}

function overlapSavings() {
  // For each category with 2+ active plans, keeping only the cheapest
  // would save the monthly cost of the rest.
  const byCategory = {};
  for (const sub of active()) {
    (byCategory[sub.category] ||= []).push(sub);
  }
  let savings = 0;
  const overlaps = [];
  for (const [category, subs] of Object.entries(byCategory)) {
    if (subs.length < 2) continue;
    const sorted = [...subs].sort((a, b) => monthlyCost(a) - monthlyCost(b));
    const saved = sorted.slice(1).reduce((sum, s) => sum + monthlyCost(s), 0);
    savings += saved;
    overlaps.push({ category, subs: sorted, saved });
  }
  return { savings, overlaps };
}

function render() {
  save();
  renderStats();
  renderUpcoming();
  renderInsights();
  renderCategoryFilter();
  renderSubs();
}

function renderStats() {
  const act = active();
  const monthly = act.reduce((sum, s) => sum + monthlyCost(s), 0);
  const dueSoon = act.filter((s) => daysUntil(s.date) >= 0 && daysUntil(s.date) <= 7);
  const dueAmount = dueSoon.reduce((sum, s) => sum + s.cost, 0);
  const { savings, overlaps } = overlapSavings();

  $("statMonthly").textContent = money(monthly);
  $("statMonthlyNote").textContent = `across ${act.length} active plan${act.length === 1 ? "" : "s"}`;
  $("statYearly").textContent = money(monthly * 12);
  $("statDue").textContent = money(dueAmount);
  $("statDueNote").textContent = dueSoon.length
    ? `${dueSoon.length} renewal${dueSoon.length === 1 ? "" : "s"} coming up`
    : "nothing due soon";
  $("statSavings").textContent = money(savings) + "/mo";
  $("statSavingsNote").textContent = overlaps.length
    ? `from ${overlaps.length} overlapping categor${overlaps.length === 1 ? "y" : "ies"}`
    : "no overlaps detected";
}

function avatar(sub) {
  const color = CATEGORY_COLORS[sub.category] || CATEGORY_COLORS.Other;
  return `<div class="avatar" style="background:${color}">${escapeHtml(sub.name.trim().charAt(0).toUpperCase() || "S")}</div>`;
}

function badges(sub) {
  let html = "";
  if (sub.trial) html += `<span class="badge trial">FREE TRIAL</span>`;
  if (!sub.paused && daysUntil(sub.date) <= 3) html += `<span class="badge soon">${dueLabel(daysUntil(sub.date)).toUpperCase()}</span>`;
  if (sub.paused) html += `<span class="badge paused">PAUSED</span>`;
  return html;
}

function renderUpcoming() {
  const upcoming = active()
    .map((s) => ({ ...s, days: daysUntil(s.date) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);

  $("upcomingCount").textContent = upcoming.length;
  $("upcomingList").innerHTML = upcoming.length
    ? upcoming.map((s) => `
      <div class="renewal">
        <div class="renewal-main">
          ${avatar(s)}
          <div>
            <h3>${escapeHtml(s.name)}${badges(s)}</h3>
            <div class="meta">${formatDate(s.date)} · ${dueLabel(s.days)}${s.trial ? " · cancel before this date" : ""}</div>
          </div>
        </div>
        <div class="amount">${money(s.cost)}<small>${s.cycle}</small></div>
      </div>`).join("")
    : `<p class="meta">No active renewals. Add a subscription to get started.</p>`;
}

function renderInsights() {
  const insights = [];
  const { overlaps } = overlapSavings();

  for (const overlap of overlaps) {
    const names = overlap.subs.map((s) => s.name).join(" + ");
    insights.push({
      level: "warn",
      text: `<strong>Overlap in ${escapeHtml(overlap.category)}:</strong> ${escapeHtml(names)}. Keeping only the cheapest saves <strong>${money(overlap.saved)}/month</strong>.`,
    });
  }

  for (const sub of active().filter((s) => s.trial)) {
    const days = daysUntil(sub.date);
    insights.push({
      level: days <= 3 ? "danger" : "warn",
      text: `<strong>${escapeHtml(sub.name)}</strong> trial converts ${dueLabel(days)} (${formatDate(sub.date)}) at ${money(sub.cost)}/${sub.cycle}. Cancel before then if you don't want the charge.`,
    });
  }

  const act = active();
  if (act.length) {
    const priciest = [...act].sort((a, b) => monthlyCost(b) - monthlyCost(a))[0];
    insights.push({
      level: "ok",
      text: `Your priciest plan is <strong>${escapeHtml(priciest.name)}</strong> at ${money(monthlyCost(priciest))}/month (${money(monthlyCost(priciest) * 12)}/year).`,
    });
  }

  if (!insights.length) {
    insights.push({ level: "ok", text: "No overlaps or expiring trials. Your subscriptions look tidy." });
  }

  $("insights").innerHTML = insights.slice(0, 4).map((i) => `
    <div class="insight"><span class="dot ${i.level === "ok" ? "" : i.level}"></span><div>${i.text}</div></div>
  `).join("");

  const byCategory = {};
  for (const sub of act) byCategory[sub.category] = (byCategory[sub.category] || 0) + monthlyCost(sub);
  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  const max = rows.length ? rows[0][1] : 1;
  $("categoryBars").innerHTML = rows.length
    ? rows.map(([category, amount]) => `
      <div class="bar-row">
        <span>${escapeHtml(category)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, amount / max * 100)}%"></div></div>
        <span class="bar-amount">${money(amount)}/mo</span>
      </div>`).join("")
    : `<p class="meta">No active spend yet.</p>`;
}

function renderCategoryFilter() {
  const select = $("categoryFilter");
  const current = select.value || "all";
  const categories = [...new Set(subscriptions.map((s) => s.category))].sort();
  select.innerHTML = `<option value="all">All categories</option>` +
    categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  select.value = categories.includes(current) ? current : "all";
}

function visibleSubs() {
  const query = $("searchInput").value.trim().toLowerCase();
  const category = $("categoryFilter").value;
  const sort = $("sortSelect").value;

  const filtered = subscriptions.filter((s) =>
    (category === "all" || s.category === category) &&
    (s.name.toLowerCase().includes(query) || s.category.toLowerCase().includes(query))
  );

  const sorters = {
    "renewal": (a, b) => daysUntil(a.date) - daysUntil(b.date),
    "cost-desc": (a, b) => monthlyCost(b) - monthlyCost(a),
    "cost-asc": (a, b) => monthlyCost(a) - monthlyCost(b),
    "name": (a, b) => a.name.localeCompare(b.name),
  };
  return filtered.sort(sorters[sort] || sorters.renewal);
}

function renderSubs() {
  const subs = visibleSubs();
  $("emptyState").hidden = subs.length > 0;
  $("subsGrid").innerHTML = subs.map((s) => {
    const days = daysUntil(s.date);
    const cycleDays = s.cycle === "yearly" ? 365 : s.cycle === "weekly" ? 7 : 30;
    const progress = Math.min(100, Math.max(4, (1 - days / cycleDays) * 100));
    return `
    <article class="sub-card ${s.paused ? "paused" : ""}">
      <div class="sub-top">
        ${avatar(s)}
        <span class="pill soft">${escapeHtml(s.category)}</span>
      </div>
      <h3 style="margin-top:12px">${escapeHtml(s.name)}${badges(s)}</h3>
      <div class="sub-price">${money(s.cost)} <small>/ ${s.cycle.replace("ly", "")} · ${money(monthlyCost(s))}/mo</small></div>
      <div class="meta">Next charge ${formatDate(s.date)} (${dueLabel(days)})</div>
      ${s.notes ? `<div class="meta">${escapeHtml(s.notes)}</div>` : ""}
      <div class="progress"><div style="width:${progress}%"></div></div>
      <div class="meta">${s.paused ? "Paused — not counted in totals" : days < 0 ? "Renewal date passed — update it" : `${days} day${days === 1 ? "" : "s"} until renewal`}</div>
      <div class="card-actions">
        <button class="mini-btn" data-action="edit" data-id="${s.id}" type="button">Edit</button>
        <button class="mini-btn" data-action="toggle" data-id="${s.id}" type="button">${s.paused ? "Resume" : "Pause"}</button>
        <button class="mini-btn danger" data-action="delete" data-id="${s.id}" type="button">Delete</button>
      </div>
    </article>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}

/* ---------- Add / edit dialog ---------- */

const dialog = $("subDialog");

function openDialog(sub = null) {
  $("dialogTitle").textContent = sub ? "Edit subscription" : "Add subscription";
  $("fieldId").value = sub?.id || "";
  $("fieldName").value = sub?.name || "";
  $("fieldCost").value = sub?.cost ?? "";
  $("fieldCycle").value = sub?.cycle || "monthly";
  $("fieldDate").value = sub?.date || daysFromNow(30);
  $("fieldCategory").value = sub?.category || "Music";
  $("fieldTrial").checked = Boolean(sub?.trial);
  $("fieldNotes").value = sub?.notes || "";
  dialog.showModal();
  $("fieldName").focus();
}

$("addBtn").addEventListener("click", () => openDialog());
$("closeDialog").addEventListener("click", () => dialog.close());
$("cancelDialog").addEventListener("click", () => dialog.close());

$("subForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const id = $("fieldId").value;
  const data = {
    name: $("fieldName").value.trim(),
    cost: Number($("fieldCost").value),
    cycle: $("fieldCycle").value,
    date: $("fieldDate").value,
    category: $("fieldCategory").value,
    trial: $("fieldTrial").checked,
    notes: $("fieldNotes").value.trim(),
  };
  if (!data.name || !(data.cost >= 0) || !data.date) return;

  if (id) {
    subscriptions = subscriptions.map((s) => (s.id === id ? { ...s, ...data } : s));
    toast("Subscription updated");
  } else {
    subscriptions.push({ id: crypto.randomUUID(), paused: false, ...data });
    toast("Subscription added");
  }
  dialog.close();
  render();
});

/* ---------- Card actions ---------- */

$("subsGrid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const sub = subscriptions.find((s) => s.id === button.dataset.id);
  if (!sub) return;

  if (button.dataset.action === "edit") openDialog(sub);
  if (button.dataset.action === "toggle") {
    sub.paused = !sub.paused;
    toast(sub.paused ? `${sub.name} paused` : `${sub.name} resumed`);
    render();
  }
  if (button.dataset.action === "delete" && confirm(`Delete ${sub.name}?`)) {
    subscriptions = subscriptions.filter((s) => s.id !== sub.id);
    toast(`${sub.name} deleted`);
    render();
  }
});

/* ---------- Search / filter / sort ---------- */

for (const id of ["searchInput", "categoryFilter", "sortSelect"]) {
  $(id).addEventListener("input", renderSubs);
}

$("resetBtn").addEventListener("click", () => {
  subscriptions = demoData();
  $("searchInput").value = "";
  render();
  toast("Demo data restored");
});

/* ---------- Export / import ---------- */

$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(subscriptions, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "subtrack-subscriptions.json";
  link.click();
  URL.revokeObjectURL(link.href);
  toast("Exported subscriptions as JSON");
});

$("importInput").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error("Expected a JSON array");
    subscriptions = data
      .filter((s) => s && s.name && s.date)
      .map((s) => ({
        id: s.id || crypto.randomUUID(),
        name: String(s.name),
        cost: Number(s.cost) || 0,
        cycle: ["monthly", "yearly", "weekly"].includes(s.cycle) ? s.cycle : "monthly",
        date: String(s.date),
        category: String(s.category || "Other"),
        trial: Boolean(s.trial),
        paused: Boolean(s.paused),
        notes: String(s.notes || ""),
      }));
    render();
    toast(`Imported ${subscriptions.length} subscriptions`);
  } catch (_) {
    toast("That file could not be imported");
  }
  event.target.value = "";
});

render();
