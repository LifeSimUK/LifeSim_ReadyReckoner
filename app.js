/* ==========================================================================
   app.js — Ready Reckoner prototype interactivity (vanilla JS).
   Mirrors the reactive structure of the R Shiny build: selection → generate
   → render tabs. No framework, no animation libraries.
   ========================================================================== */

const SERIES_COLORS = ["#0d82c4", "#1c1e54", "#1F8A5B", "#b8742a", "#7a4fd0", "#c43c6b", "#0f9aa0", "#6b7a1f", "#8a5a44", "#e0922b"];
let MAX_COMPARATORS = 4;

/* ---- Tweaks bridge: applied by the React tweaks panel via window.RR ---- */
const FONT_STACKS = {
  inter:   "'Inter', system-ui, -apple-system, sans-serif",
  system:  "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif"
};
function _hexToRgb(h){ h = h.replace('#',''); if (h.length===3) h = h.split('').map(c=>c+c).join(''); const n = parseInt(h,16); return [n>>16&255, n>>8&255, n&255]; }
function _rgbToHex(r,g,b){ return '#' + [r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join(''); }
function _mix(a,b,t){ const A=_hexToRgb(a), B=_hexToRgb(b); return _rgbToHex(A[0]+(B[0]-A[0])*t, A[1]+(B[1]-A[1])*t, A[2]+(B[2]-A[2])*t); }
function applyTweaks(t){
  const root = document.documentElement;
  if (t.accent){
    root.style.setProperty('--che', t.accent);
    root.style.setProperty('--che-deep',  _mix(t.accent, '#000000', 0.22));
    root.style.setProperty('--che-bright', _mix(t.accent, '#ffffff', 0.18));
    root.style.setProperty('--che-wash',   _mix(t.accent, '#ffffff', 0.90));
  }
  if (t.chrome){
    root.style.setProperty('--navy', t.chrome);
    root.style.setProperty('--navy-soft', _mix(t.chrome, '#ffffff', 0.12));
  }
  if (t.font) root.style.setProperty('--font', FONT_STACKS[t.font] || t.font);
  if (typeof t.radius === 'number'){
    root.style.setProperty('--r-lg', t.radius + 'px');
    root.style.setProperty('--r',    Math.max(4, t.radius*0.7).toFixed(1) + 'px');
    root.style.setProperty('--r-sm', Math.max(3, t.radius*0.45).toFixed(1) + 'px');
  }
  document.body.dataset.density = t.density || 'regular';
  document.body.dataset.hideCi  = (t.showCI === false) ? '1' : '';
  if (typeof t.maxComp === 'number' && t.maxComp !== MAX_COMPARATORS) setMaxComparators(t.maxComp);
}
function setMaxComparators(n){
  MAX_COMPARATORS = n;
  if (state.comparators.length > n){ state.comparators = state.comparators.slice(0, n); markStale(); save(); }
  if (document.getElementById('comparatorOptions')){ buildComparators(); syncSelectionUI(); }
}
window.RR = { applyTweaks, setMaxComparators };

const state = {
  primary: null,
  comparators: [],
  scen: {},
  disc: "undisc",
  generated: false,
  stale: false,
  snap: { primary: null, comparators: [], scen: {} },
  tab: "home"
};

/* ---- persistence ---- */
function save() {
  try { localStorage.setItem("rr_state", JSON.stringify({
    primary: state.primary, comparators: state.comparators, scen: state.scen, disc: state.disc,
    generated: state.generated, snap: state.snap, tab: state.tab
  })); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem("rr_state") || "null");
    if (s) {
      state.primary = s.primary || null;
      state.comparators = Array.isArray(s.comparators) ? s.comparators.slice(0, MAX_COMPARATORS) : [];
      state.scen = (s.scen && typeof s.scen === "object") ? s.scen : {};
      state.generated = !!s.generated;
      state.snap = s.snap || { primary: null, comparators: [] };
      state.tab = s.tab || "home";
    }
  } catch (e) {}
}

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };

/* ---- icons ---- */
const IC = {
  info:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>',
  chev:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4L19 7"/></svg>',
  play:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4l14 8-14 8z"/></svg>',
  down:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/></svg>',
  copy:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  xls:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13l3 5m0-5l-3 5" stroke-width="1.5"/></svg>',
  x:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  menu:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  about: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>',
  book:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M19 17H6a2 2 0 0 0-2 2"/></svg>',
  lock:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>',
  calc:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18h4"/></svg>'
};

const TABS = [
  { id: "home",     label: "Home",             result: false },
  { id: "main",     label: "Main Table",       result: true },
  { id: "graph",    label: "Main Graph",       result: true },
  { id: "lifetime", label: "Lifetime Details", result: true },
  { id: "childhood",label: "Childhood Details",result: true },
  { id: "subgroup", label: "Subgroup Details", result: true }
];

/* =====================================================================
   SIDEBAR
   ===================================================================== */
function buildSidebar() {
  buildPrimary();
  buildComparators();
  syncSelectionUI();
}

function buildPrimary() {
  const wrap = $("#primaryOptions");
  wrap.innerHTML = "";
  Object.entries(EFFECTS).forEach(([group, list]) => {
    wrap.appendChild(el("div", "optgroup__title", group));
    list.forEach(e => {
      const lab = el("label", "opt");
      lab.dataset.id = e.id;
      lab.innerHTML =
        `<input type="radio" name="primary" value="${e.id}" ${state.primary === e.id ? "checked" : ""}>
         <span class="box radio">${IC.check}</span>
         <span class="name">${e.label} <span style="color:var(--mute)">${e.age}</span></span>`;
      lab.querySelector("input").addEventListener("change", () => {
        state.primary = e.id;
        // a primary cannot also be a comparator
        state.comparators = state.comparators.filter(c => c !== e.id);
        markStale(); buildPrimary(); buildComparators(); syncSelectionUI(); save();
      });
      wrap.appendChild(lab);
      if (state.primary === e.id && SCENARIO_EFFECTS.includes(e.id)) wrap.appendChild(scenarioRow(e.id));
    });
  });
}

function scenarioRow(effectId) {
  const row = el("div", "scen-row");
  row.appendChild(el("span", "scen-row__lab", "Compare with scenarios"));
  const picked = state.scen[effectId] || [];
  ADDON_SCENARIOS.forEach(s => {
    const b = el("button", "scen" + (picked.includes(s.n) ? " on" : ""), s.name);
    b.type = "button";
    b.title = s.title;
    b.setAttribute("aria-pressed", picked.includes(s.n) ? "true" : "false");
    b.addEventListener("click", () => {
      const cur = state.scen[effectId] || [];
      state.scen[effectId] = cur.includes(s.n) ? cur.filter(x => x !== s.n) : [...cur, s.n].sort();
      markStale(); buildPrimary(); buildComparators(); save();
    });
    row.appendChild(b);
  });
  return row;
}

function buildComparators() {
  const wrap = $("#comparatorOptions");
  wrap.innerHTML = "";
  const atMax = state.comparators.length >= MAX_COMPARATORS;
  Object.entries(EFFECTS).forEach(([group, list]) => {
    wrap.appendChild(el("div", "optgroup__title", group));
    list.forEach(e => {
      const isPrimary = state.primary === e.id;
      const checked = state.comparators.includes(e.id);
      const disabled = isPrimary || (!checked && atMax);
      const lab = el("label", "opt" + (disabled ? " disabled" : ""));
      lab.dataset.id = e.id;
      lab.title = isPrimary ? "Already selected as the Primary Effect" : (disabled ? "Up to four comparators" : "");
      lab.innerHTML =
        `<input type="checkbox" value="${e.id}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}>
         <span class="box check">${IC.check}</span>
         <span class="name">${e.label} <span style="color:var(--mute)">${e.age}</span></span>`;
      lab.querySelector("input").addEventListener("change", (ev) => {
        if (ev.target.checked) {
          if (!state.comparators.includes(e.id) && state.comparators.length < MAX_COMPARATORS) state.comparators.push(e.id);
        } else {
          state.comparators = state.comparators.filter(c => c !== e.id);
        }
        markStale(); buildComparators(); syncSelectionUI(); save();
      });
      wrap.appendChild(lab);
      if (checked && SCENARIO_EFFECTS.includes(e.id)) wrap.appendChild(scenarioRow(e.id));
    });
  });
}

function syncSelectionUI() {
  $("#compCount").innerHTML = `<b>${state.comparators.length}</b> / ${MAX_COMPARATORS} selected`;
  $("#primaryCount").textContent = state.primary ? "1 selected" : "none selected";
  $("#genBtn").disabled = !state.primary;
  $("#genBtn").style.opacity = state.primary ? "1" : ".5";
  $("#genBtn").style.cursor = state.primary ? "pointer" : "not-allowed";
  $("#clearComp").style.display = state.comparators.length ? "inline" : "none";
}

function markStale() { if (state.generated) { state.stale = true; renderTabsBar(); } }

/* =====================================================================
   TABS BAR
   ===================================================================== */
function renderTabsBar() {
  const bar = $("#tabsBar");
  bar.innerHTML = "";
  TABS.forEach(t => {
    const b = el("button", "tab" + (state.tab === t.id ? " active" : "") + (t.result && state.generated ? " has-results" : ""));
    b.innerHTML = `${t.label}<span class="dot"></span>`;
    b.addEventListener("click", () => { state.tab = t.id; save(); renderTabsBar(); renderMain(); });
    bar.appendChild(b);
  });
}

/* =====================================================================
   GENERATE
   ===================================================================== */
function generate() {
  if (!state.primary) { toast("Select a Primary Effect first"); return; }
  state.generated = true;
  state.stale = false;
  state.snap = { primary: state.primary, comparators: state.comparators.slice(), scen: JSON.parse(JSON.stringify(state.scen)) };
  state.tab = "main";
  save();
  renderTabsBar(); renderMain();
  toast("Results generated");
}

function selectedEffects() {
  // order: primary first, then comparators (from the generated snapshot)
  // each effect's Baseline, followed by any scenarios (1–4) picked for it
  const s = state.snap;
  const sc = s.scen || {};
  return [s.primary, ...s.comparators].filter(Boolean)
    .flatMap(id => [id, ...(SCENARIO_EFFECTS.includes(id) ? (sc[id] || []) : []).map(n => `${id}#s${n}`)]);
}

/* =====================================================================
   MAIN PANEL RENDER
   ===================================================================== */
function renderMain() {
  const m = $("#mainContent");
  m.innerHTML = "";
  if (state.tab === "home") { m.appendChild(renderHome()); return; }

  if (!state.generated) { m.appendChild(renderEmpty()); return; }

  if (state.tab === "subgroup")  m.appendChild(renderSubgroup());
  if (state.tab === "main")      m.appendChild(renderMainTable());
  if (state.tab === "graph")     m.appendChild(renderGraph());
  if (state.tab === "lifetime")  m.appendChild(renderLifetime());
  if (state.tab === "childhood") m.appendChild(renderChildhood());
}

function staleBanner() {
  if (!state.stale) return "";
  return `<div class="banner"><span>${IC.spark}</span><p><b>Selection changed.</b> These results reflect your last run. Click <b>Generate Results</b> to refresh them.</p></div>`;
}

/* ---- Home ---- */
function renderHome() {
  const wrap = el("div", "home");
  wrap.innerHTML = `
    <div class="hero">
      <div class="hero__eyebrow">Lifetime policy appraisal</div>
      <h1>Turn a <b>one-unit policy effect</b> into its lifetime consequences.</h1>
      <p contenteditable="true">This tool tells you the lifetime consequences of various one-unit beneficial UK policy effects in early childhood and adolescence — for wellbeing, health, and the public finances.</p>
    </div>
    <div class="steps">
      <div class="step"><div class="step__n">1</div><h4>Choose your effects</h4><p>Select <b>one</b> Primary Effect and up to <b>four</b> Comparator Effects from the Input Menu.</p></div>
      <div class="step"><div class="step__n">2</div><h4>Generate results</h4><p>Click <b>Generate Results</b> to run the model for your selected effects.</p></div>
      <div class="step"><div class="step__n">3</div><h4>Explore the tabs</h4><p>View the findings across the five result tabs above the main panel.</p></div>
      <div class="step"><div class="step__n">4</div><h4>Download</h4><p>Export the full results as an Excel spreadsheet for your own analysis.</p></div>
    </div>
    <div class="home-note">
      ${IC.calc}
      <p contenteditable="true">You can then calculate the long-term consequences of a policy that achieves a beneficial effect of <b>Y units</b> for <b>N people</b> by scaling the per-unit results below.</p>
    </div>`;
  return wrap;
}

/* ---- Empty (result tabs before generate) ---- */
function renderEmpty() {
  const c = el("div", "card");
  c.innerHTML = `<div class="card__body"><div class="empty">
    <div class="ic">${IC.spark}</div>
    <h3>No results yet</h3>
    <p>Select a Primary Effect (and optionally up to four Comparator Effects) in the Input Menu, then click <b>Generate Results</b> to populate this tab.</p>
  </div></div>`;
  return c;
}

/* ---- shared card scaffold for result tabs ---- */
function resultCard({ eyebrow, title, sub, infoKey, body }) {
  const c = el("div", "card");
  c.innerHTML = `
    <div class="card__head">
      <div class="tt">
        <div class="card__eyebrow">${eyebrow}</div>
        <h2 class="card__title">${title}</h2>
        ${sub ? `<p class="card__sub">${sub}</p>` : ""}
      </div>
      <div class="seg" role="group" aria-label="Discounting">
        <button type="button" data-disc="disc" class="${state.disc !== "undisc" ? "on" : ""}" aria-pressed="${state.disc !== "undisc"}">Discounted</button>
        <button type="button" data-disc="undisc" class="${state.disc === "undisc" ? "on" : ""}" aria-pressed="${state.disc === "undisc"}">Undiscounted</button>
      </div>
      <button class="info-dot" data-info="${infoKey}" title="About this view" aria-label="Information">${IC.info}</button>
    </div>
    <div class="card__body">${staleBanner()}${body}</div>
    <div class="card__foot">
      <span class="foot-note">Values shown per one-unit effect. For details of all variables, click the information icon on the top right corner of the table.</span>
      <span class="sp"></span>
      <button class="minibtn" data-copy="${infoKey}">${IC.copy} Copy</button>
      <button class="minibtn" data-xls="${infoKey}">${IC.xls} Excel</button>
    </div>`;
  c.querySelector("[data-info]").addEventListener("click", () => openInfo(infoKey));
  c.querySelectorAll("[data-disc]").forEach(b => b.addEventListener("click", () => {
    if (state.disc === b.dataset.disc) return;
    state.disc = b.dataset.disc; save(); renderMain();
  }));
  c.querySelector("[data-copy]").addEventListener("click", (e) => copyTable(e.target.closest(".card")));
  c.querySelector("[data-xls]").addEventListener("click", () => downloadTab(infoKey));
  return c;
}

/* ---- Main Table (one table: outcomes as rows; each effect's Baseline and selected scenarios as columns) ---- */
function renderMainTable() {
  return renderColumnTable({
    eyebrow: "Result · Main Table", title: "Main lifetime outcomes, " + discWord(),
    sub: "Per one-unit policy effect.",
    infoKey: "main_table", rows: MAIN_COLS, effects: selectedEffects(), cellFn: mainCell
  });
}

/* ---- Lifetime Details (outcomes as rows, effects as columns) ---- */
function renderLifetime() {
  return renderColumnTable({
    eyebrow: "Result · Lifetime Details", title: "Detailed lifetime outcomes, " + discWord(),
    infoKey: "lifetime", rows: LIFETIME_ROWS, effects: selectedEffects()
  });
}

/* ---- Childhood Details (early-years only) ---- */
function renderChildhood() {
  const eyEffects = selectedEffects().filter(id => EFFECT_BY_ID[id].earlyYears);
  if (eyEffects.length === 0) {
    const c = el("div", "card");
    c.innerHTML = `
      <div class="card__head">
        <div class="tt"><div class="card__eyebrow">Result · Childhood Details</div>
        <h2 class="card__title">Detailed childhood outcomes, ${discWord()}</h2></div>
        <button class="info-dot" data-info="childhood">${IC.info}</button>
      </div>
      <div class="card__body"><div class="empty">
        <div class="ic">${IC.lock}</div>
        <h3>No Early Years effects selected</h3>
        <p>Childhood Details are only produced when at least one <b>Early Years Effect</b> (e.g. Child poverty, Maternal depression, Cognitive delay or Disability) is chosen as the primary or a comparator. Add one and re-run <b>Generate Results</b>.</p>
      </div></div>`;
    c.querySelector("[data-info]").addEventListener("click", () => openInfo("childhood"));
    return c;
  }
  return renderColumnTable({
    eyebrow: "Result · Childhood Details", title: "Detailed childhood outcomes, " + discWord(),
    sub: "Shown for the selected Early Years effects only.",
    infoKey: "childhood", rows: CHILDHOOD_ROWS, effects: eyEffects
  });
}

function renderColumnTable({ eyebrow, title, sub, infoKey, rows, effects, cellFn = lifetimeCell }) {
  let head = `<tr><th class="lead">Outcomes</th>` + effects.map(id => {
    const e = EFFECT_BY_ID[id]; const isP = id === state.snap.primary;
    return `<th${e.scenario ? "" : ' class="base-col"'}>${e.label} ${e.age}<br><span style="color:var(--mute);font-weight:400">${e.scenario ? `Scenario ${e.scenario}` : BASELINE_LABEL}</span>${isP ? '<br><span class="pTag" style="color:var(--che);font-weight:600;font-size:9.5px;letter-spacing:.08em">PRIMARY</span>' : ""}</th>`;
  }).join("") + `</tr>`;
  let body = rows.map(r => {
    const cells = effects.map(id => {
      const d = cellFn(id, r.key);
      const s = fmtCell(id, d, r.fmt);
      return `<td${isBaselineKey(id) ? ' class="base-col"' : ""}><span class="val">${s.v}</span><span class="ci">${s.ci}</span></td>`;
    }).join("");
    return `<tr><td class="lead"><span class="rname">${r.name}</span><span class="rtag">${r.unit}</span></td>${cells}</tr>`;
  }).join("");
  const html = `<div class="tbl-wrap"><table class="data"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
  return resultCard({ eyebrow, title, sub, infoKey, body: html });
}

/* ---- Subgroup Details (chosen Primary Effect only) ----
   One table for the Baseline (always), then one per Scenario 1–4 picked for the Primary Effect. */
function subgroupKeys() {
  const pid = state.snap.primary;
  if (!pid) return [];
  const sc = (state.snap.scen && state.snap.scen[pid]) || [];
  return [pid, ...sc.slice().sort((a, b) => a - b).map(n => `${pid}#s${n}`)];
}
// Signed (+/−) values to 2 d.p. for scenarios; Baseline and the Q1 share (%) are unsigned
function sgFmt(d, g, c, key) {
  if (g.pct) return { v: fmtVal(d.v, "pct"), ci: fmtCI(d.lo, d.hi, "pct") };
  return fmtCell(key, d, c.fmt);
}
function subgroupTable(key) {
  const bc = isBaselineKey(key) ? ' class="base-col"' : "";   // grey Baseline (levels) table
  const head = `<tr><th class="lead">Group</th>` +
    SUBGROUP_COLS.map(c => `<th${bc}>${c.name}<br><span style="color:var(--mute);font-weight:400">${c.unit}</span></th>`).join("") + `</tr>`;
  const body = SUBGROUP_ROWS.map(g => {
    const cells = SUBGROUP_COLS.map(c => {
      const d = subgroupCell(key, g.id, c.key), s = sgFmt(d, g, c, key);
      return `<td${bc}><span class="val">${s.v}</span><span class="ci">${s.ci}</span></td>`;
    }).join("");
    return `<tr><td class="lead"><span class="rname">${g.name}</span>${g.tag ? `<span class="rtag">${g.tag}</span>` : ""}</td>${cells}</tr>`;
  }).join("");
  return `<div class="tbl-wrap"><table class="data"><thead>${head}</thead><tbody>${body}</tbody></table></div>`;
}
function renderSubgroup() {
  const pe = EFFECT_BY_ID[state.snap.primary];
  const effName = pe ? `${pe.label} (${pe.age})` : "the Primary Effect";
  const w = el("div"); w.style.cssText = "display:flex;flex-direction:column;gap:24px";
  subgroupKeys().forEach(key => {
    const e = EFFECT_BY_ID[key], n = e.scenario;
    const label = n ? `Scenario ${n}` : BASELINE_LABEL;
    const note = n ? "" : `<div class="banner"><span>${IC.info}</span><p>Showing results for the chosen Primary Effect only: <b>${effName}</b>. A table appears below for each scenario selected for it in the Input Menu. Change the selection and click <b>Generate Results</b> to update this view.</p></div>`;
    w.appendChild(resultCard({
      eyebrow: `Result · Subgroup Details · ${label}`,
      title: `${label}: main lifetime outcomes by sex and income, ` + discWord(),
      sub: `Distributional breakdown for ${effName}${n ? ` — ${SCENARIOS[n - 1].title}` : ""}.`,
      infoKey: "subgroup", body: note + subgroupTable(key)
    }));
  });
  return w;
}

/* =====================================================================
   MODALS
   ===================================================================== */
function openModal(html, wide) {
  const scrim = $("#scrim");
  scrim.innerHTML = `<div class="modal${wide ? " modal--wide" : ""}">${html}</div>`;
  scrim.classList.add("open");
  scrim.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", closeModal));
  scrim.addEventListener("mousedown", onScrim);
}
function onScrim(e) { if (e.target.id === "scrim") closeModal(); }
function closeModal() { const s = $("#scrim"); s.classList.remove("open"); s.removeEventListener("mousedown", onScrim); s.innerHTML = ""; }

function modalShell({ icon, title, bodyHtml, wide, editHint }) {
  return `
    <div class="modal__head">
      <span class="mi">${icon}</span>
      <h3>${title}</h3>
      <button class="x" data-close aria-label="Close">${IC.x}</button>
    </div>
    <div class="modal__body">
      ${editHint ? `<div class="edit-hint">${IC.spark} Click any text to edit — fully editable in the R code</div>` : ""}
      ${bodyHtml}
    </div>
    <div class="modal__foot"><button class="btn btn--ghost" data-close>Close</button></div>`;
}

function openInfo(key) {
  if (key === "primary") return openPrimaryInfo();
  const info = INFO[key];
  const body = info.blocks.map(([h, p]) =>
    `<h4 class="blk">${h}</h4><p class="body" contenteditable="true">${p}</p>`).join("");
  openModal(modalShell({ icon: IC.info, title: info.title, bodyHtml: body, editHint: true }));
}

function openPrimaryInfo() {
  const groups = Object.entries(EFFECTS).map(([group, list]) => {
    const items = list.map(e =>
      `<div class="def-item"><b>${e.label} ${e.age}</b> — <span contenteditable="true">${e.def}</span></div>`).join("");
    return `<div class="def-section"><h4>${group}</h4><div class="def-list">${items}</div></div>`;
  }).join("");
  const scen = `<div class="def-section"><h4>Scenarios</h4><p class="body" contenteditable="true">The Baseline is shown for every effect. Choose any of Scenarios 1–4 to compare with it.</p><div class="def-list">${
    SCENARIOS.map(s => `<div class="def-item"><b>${s.name}: ${s.title}</b> — <span contenteditable="true">${s.def}</span></div>`).join("")}</div></div>`;
  const body = `<p class="body">Variable definitions for primary and comparator effects.</p>${groups}${scen}`;
  openModal(modalShell({ icon: IC.info, title: "Variable definitions", bodyHtml: body, wide: true, editHint: true }), true);
}

function openAbout() {
  const body = ABOUT.map(([h, p]) =>
    `<h4 class="blk">${h}</h4><p class="body" contenteditable="true">${p}</p>`).join("");
  openModal(modalShell({ icon: IC.about, title: "About this application", bodyHtml: body, wide: true, editHint: true }), true);
}
function openReferences() {
  const items = REFERENCES.map(r => `<li contenteditable="true">${r}</li>`).join("");
  openModal(modalShell({ icon: IC.book, title: "Key references", bodyHtml: `<ol class="ref-list">${items}</ol>`, editHint: true }));
}

/* =====================================================================
   COPY / EXCEL / DOWNLOAD
   ===================================================================== */
function tableToTSV(card) {
  const t = card.querySelector("table.data");
  if (!t) return "";
  return [...t.querySelectorAll("tr")].map(tr =>
    [...tr.querySelectorAll("th,td")].map(c => c.innerText.replace(/\s+/g, " ").trim()).join("\t")
  ).join("\n");
}
function copyTable(card) {
  const tsv = tableToTSV(card);
  if (navigator.clipboard) navigator.clipboard.writeText(tsv).then(() => toast("Table copied to clipboard"), () => toast("Copied"));
  else toast("Table copied");
}
function tableToCSV(card) {
  const t = card.querySelector("table.data");
  if (!t) return "";
  return [...t.querySelectorAll("tr")].map(tr =>
    [...tr.querySelectorAll("th,td")].map(c => `"${c.innerText.replace(/\s+/g, " ").trim().replace(/"/g, '""')}"`).join(",")
  ).join("\n");
}
function dl(name, text, type) {
  const blob = new Blob([text], { type: type || "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
}
function downloadTab(key) {
  // Subgroup Details: all its tables (Baseline + each selected scenario) in one file
  if (key === "subgroup") { dl(`ready-reckoner_${key}.csv`, sheetSubgroup()); toast("Excel (.csv) downloaded"); return; }
  const card = $("#mainContent .card");
  const csv = tableToCSV(card);
  dl(`ready-reckoner_${key}.csv`, csv);
  toast("Excel (.csv) downloaded");
}
function downloadAll() {
  if (!state.generated) { toast("Generate results first"); return; }
  const primary = EFFECT_BY_ID[state.snap.primary];
  toast("Full results workbook downloading…");
  // In the prototype we emit a single combined CSV; the R build emits a 5-sheet .xlsx.
  let out = `LifeSim Ready Reckoner — full results\nPrimary effect:,${primary ? fullName(primary) : ""}\n\n`;
  out += "[Sheet 1 — Main Table]\n" + sheetMain() + "\n\n";
  out += "[Sheet 4 — Subgroup Details]\n" + sheetSubgroup() + "\n";
  dl("ready-reckoner_full-results.csv", out);
}
function sheetMain() {
  // outcomes as rows, effects as columns (matches the on-screen Main Table)
  const eff = selectedEffects();
  const head = ["Outcome", ...eff.map(id => `"${fullName(EFFECT_BY_ID[id])}"`)].join(",");
  const rows = MAIN_COLS.map(c =>
    [`"${c.name} (${c.unit})"`, ...eff.map(id => { const s = fmtCell(id, mainCell(id, c.key), c.fmt); return `"${s.v} ${s.ci}"`; })].join(","));
  return [head, ...rows].join("\n");
}
function sheetSubgroup() {
  const head = ["Group", ...SUBGROUP_COLS.map(c => `${c.name} (${c.unit})`)].join(",");
  return subgroupKeys().map(key => {
    const rows = SUBGROUP_ROWS.map(g =>
      [`"${g.name}"`, ...SUBGROUP_COLS.map(c => { const s = sgFmt(subgroupCell(key, g.id, c.key), g, c, key); return `"${s.v} ${s.ci}"`.replace(" \"", "\""); })].join(","));
    return [`"${fullName(EFFECT_BY_ID[key])}"`, head, ...rows].join("\n");
  }).join("\n\n");
}

/* ---- toast ---- */
let toastT;
function toast(msg) {
  const t = $("#toast");
  t.innerHTML = `${IC.check}<span>${msg}</span>`;
  t.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("show"), 2200);
}

/* =====================================================================
   INIT
   ===================================================================== */
function init() {
  load();
  // header icons
  $("#aboutBtn").innerHTML = IC.about + "<span>About</span>";
  $("#refBtn").innerHTML = IC.book + "<span>References</span>";
  $("#aboutBtn").addEventListener("click", openAbout);
  $("#refBtn").addEventListener("click", openReferences);

  // panel header icon + accordion info icons
  $("#panelIcon").innerHTML = IC.menu;
  $("#primaryInfo").innerHTML = IC.info;
  $("#compInfo").innerHTML = IC.info;
  $("#primaryChev").innerHTML = IC.chev;
  $("#compChev").innerHTML = IC.chev;
  $("#primaryInfo").addEventListener("click", (e) => { e.stopPropagation(); openInfo("primary"); });
  $("#compInfo").addEventListener("click", (e) => { e.stopPropagation(); openInfo("primary"); });

  // accordion toggles
  $("#primaryHead").addEventListener("click", () => $("#primaryAcc").classList.toggle("open"));
  $("#compHead").addEventListener("click", () => $("#compAcc").classList.toggle("open"));

  $("#clearComp").addEventListener("click", (e) => { e.stopPropagation(); state.comparators = []; markStale(); buildComparators(); syncSelectionUI(); save(); });

  // buttons
  $("#genBtn").innerHTML = IC.play + "<span>Generate Results</span>";
  $("#dlBtn").innerHTML = IC.down + "<span>Download Results (.xlsx)</span>";
  $("#genBtn").addEventListener("click", generate);
  $("#dlBtn").addEventListener("click", downloadAll);

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  buildSidebar();
  renderTabsBar();
  renderMain();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else setTimeout(init, 0);
