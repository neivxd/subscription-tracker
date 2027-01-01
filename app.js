"use strict";

const STORAGE_KEY = "subtrack-subscriptions-v1";
const SETTINGS_KEY = "subtrack-settings-v1";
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

const settings = (() => {
  try {
    return { currency: "₹", theme: "dark", budget: 1000, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch (_) {
    return { currency: "₹", theme: "dark", budget: 1000 };
  }
})();

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

const money = (n) => settings.currency + Math.round(n).toLocaleString("en-IN");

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
  renderBudget();
  renderUpcoming();
  renderInsights();
  renderTimeline();
  renderCategoryFilter();
  renderSubs();
}

function renderBudget() {
  const monthly = active().reduce((sum, s) => sum + monthlyCost(s), 0);
  const budget = Number(settings.budget) || 0;
  $("budgetInput").value = budget || "";
  const pct = budget > 0 ? Math.min(100, monthly / budget * 100) : 0;
  const fill = $("budgetFill");
  fill.style.width = pct + "%";
  fill.classList.toggle("over", budget > 0 && monthly > budget);
  $("budgetNote").textContent = budget > 0
    ? monthly > budget
      ? `${money(monthly)} of ${money(budget)} — ${money(monthly - budget)} over budget. Cutting one overlapping plan could fix this.`
      : `${money(monthly)} of ${money(budget)} — ${money(budget - monthly)} of headroom left this month.`
    : "Set a monthly budget to see how your subscriptions stack up against it.";
}

function renderTimeline() {
  const items = active()
    .map((s) => ({ ...s, days: daysUntil(s.date) }))
    .filter((s) => s.days >= 0 && s.days <= 30)
    .sort((a, b) => a.days - b.days);
  const total = items.reduce((sum, s) => sum + s.cost, 0);
  $("timelineTotal").textContent = items.length ? `${money(total)} going out` : "nothing due";
  $("timeline").innerHTML = items.length
    ? items.map((s) => `
      <div class="timeline-day">
        <span class="timeline-date">${formatDate(s.date)}</span>
        <span class="timeline-dot" style="background:${CATEGORY_COLORS[s.category] || CATEGORY_COLORS.Other}"></span>
        <span class="timeline-name">${escapeHtml(s.name)}${s.trial ? `<span class="badge trial">TRIAL ENDS</span>` : ""}</span>
        <span class="timeline-amount">${money(s.cost)}</span>
      </div>`).join("")
    : `<p class="meta">No charges in the next 30 days.</p>`;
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
  return `<div class="avatar" aria-hidden="true" style="background:${color}">${escapeHtml(sub.name.trim().charAt(0).toUpperCase() || "S")}</div>`;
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

  const totalSpend = rows.reduce((sum, [, amount]) => sum + amount, 0);
  let cursor = 0;
  const segments = rows.map(([category, amount]) => {
    const start = cursor;
    cursor += totalSpend ? amount / totalSpend * 360 : 0;
    return `${CATEGORY_COLORS[category] || CATEGORY_COLORS.Other} ${start}deg ${cursor}deg`;
  });
  $("categoryDonut").style.background = segments.length
    ? `conic-gradient(${segments.join(", ")})`
    : "rgba(127, 140, 180, 0.18)";
  $("donutCentre").textContent = totalSpend ? money(totalSpend) + "/mo" : "—";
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
        <button class="mini-btn" data-action="edit" data-id="${escapeHtml(s.id)}" type="button" aria-label="Edit ${escapeHtml(s.name)}">Edit</button>
        <button class="mini-btn" data-action="toggle" data-id="${escapeHtml(s.id)}" type="button" aria-label="${s.paused ? "Resume" : "Pause"} ${escapeHtml(s.name)}">${s.paused ? "Resume" : "Pause"}</button>
        <button class="mini-btn danger" data-action="delete" data-id="${escapeHtml(s.id)}" type="button" aria-label="Delete ${escapeHtml(s.name)}">Delete</button>
      </div>
    </article>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function focusCardAction(id, action) {
  const target = [...$("subsGrid").querySelectorAll("[data-action]")].find(
    (button) => button.dataset.id === id && button.dataset.action === action,
  );
  (target || $("searchInput")).focus();
}

let toastTimer = null;

function toast(message, undo = null) {
  const el = $("toast");
  $("toastText").textContent = message;
  const action = $("toastAction");
  action.hidden = !undo;
  action.onclick = () => {
    if (undo) undo();
    action.hidden = true;
    el.classList.remove("show");
  };
  el.classList.add("show");
  clearTimeout(toastTimer);
  // Keep Undo available until the next notification instead of hiding it
  // while keyboard users are trying to reach it.
  if (!undo) toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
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
  if (id) focusCardAction(id, "edit");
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
    focusCardAction(sub.id, "toggle");
  }
  if (button.dataset.action === "delete") {
    const removed = sub;
    subscriptions = subscriptions.filter((s) => s.id !== sub.id);
    render();
    toast(`${removed.name} deleted`, () => {
      subscriptions.push(removed);
      render();
      focusCardAction(removed.id, "delete");
    });
    $("toastAction").focus();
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

$("importBtn").addEventListener("click", () => $("importInput").click());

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

  /* ---------- Settings: theme, currency, budget ---------- */

function applyTheme() {
  document.body.classList.toggle("light", settings.theme === "light");
  $("themeBtn").textContent = settings.theme === "light" ? "🌙 Dark" : "☀️ Light";
}

$("themeBtn").addEventListener("click", () => {
  settings.theme = settings.theme === "light" ? "dark" : "light";
  saveSettings();
  applyTheme();
});

$("currencySelect").value = settings.currency;
$("currencySelect").addEventListener("change", (event) => {
  settings.currency = event.target.value;
  saveSettings();
  render();
});

$("budgetInput").addEventListener("change", (event) => {
  settings.budget = Number(event.target.value) || 0;
  saveSettings();
  renderBudget();
});

/* ---------- Renewal reminders ---------- */

function checkReminders() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  for (const sub of active()) {
    const days = daysUntil(sub.date);
    if (days >= 0 && days <= 2) {
      new Notification(
        sub.trial ? `${sub.name} trial ends ${dueLabel(days)}` : `${sub.name} renews ${dueLabel(days)}`,
        { body: `${money(sub.cost)} will be charged on ${formatDate(sub.date)}.${sub.trial ? " Cancel before then to avoid it." : ""}` }
      );
    }
  }
}

$("notifyBtn").addEventListener("click", async () => {
  if (!("Notification" in window)) {
    toast("Notifications are not supported in this browser");
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    toast("Reminders on — we'll flag renewals due within 2 days");
    checkReminders();
  } else {
    toast("Reminders blocked in browser settings");
  }
});

/* ---------- Keyboard shortcuts ---------- */

document.addEventListener("keydown", (event) => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || "");
  if (typing || dialog.open) return;
  if (event.key.toLowerCase() === "n") openDialog();
  if (event.key === "/") {
    event.preventDefault();
    $("searchInput").focus();
  }
});

/* ---------- PWA: offline support ---------- */

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("service-worker.js").catch(() => {});
}

applyTheme();
render();
checkReminders();
