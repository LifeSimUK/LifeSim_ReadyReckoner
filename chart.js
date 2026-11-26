/* ==========================================================================
   chart.js — Main Graph (inline SVG line chart, no libraries).
   Three discounted monetary lines per selected effect / scenario:
   colour = effect or scenario, line style = measure.
   ========================================================================== */

const GRAPH_METRICS = [
  { key: "total",      name: "Total monetized benefit", dash: "" },
  { key: "cost_save",  name: "Public cost saving",      dash: "7 5" },
  { key: "mon_wellby", name: "Monetized wellbeing",     dash: "9 4 2 4" }
];
const graphHidden = new Set();

// Baseline rows are not plotted — only Scenarios 1–4
function graphSeries() {
  return selectedEffects().map((id, i) => ({
    id, name: fullName(EFFECT_BY_ID[id]), color: SERIES_COLORS[i % SERIES_COLORS.length],
    primary: id.split("#")[0] === state.snap.primary
  })).filter(s => EFFECT_BY_ID[s.id].scenario);
}

function renderGraph() {
  const series = graphSeries();
  const metrics = GRAPH_METRICS.filter(m => !graphHidden.has(m.key));
  const lines = series.flatMap(s => metrics.map(m => ({ ...s, m, pts: genSeries(s.id, m.key) })));
  const vals = lines.flatMap(l => l.pts.map(p => p.v));
  const dMax = Math.max(...vals, 0), dMin = Math.min(...vals, 0);
  const pad = (dMax - dMin || 1) * 0.06;
  const yticks = niceTicks(dMin < 0 ? dMin - pad : 0, dMax + pad, 6);
  const yLo = yticks[0], yHi = yticks[yticks.length - 1];

  const W = 920, H = 430, mL = 78, mR = 24, mT = 18, mB = 46;
  const iw = W - mL - mR, ih = H - mT - mB;
  const xMax = 99;
  const x = a => mL + (a / xMax) * iw;
  const y = v => mT + ih - ((v - yLo) / (yHi - yLo)) * ih;
  const xticks = [0, 20, 40, 60, 80, 99];

  const grid = yticks.map(t =>
    `<line x1="${mL}" x2="${W - mR}" y1="${y(t)}" y2="${y(t)}" stroke="${Math.abs(t) < 1e-9 && yLo < 0 ? "#a8b8cc" : "#e3e8ee"}" stroke-width="1"/>
     <text x="${mL - 12}" y="${y(t) + 4}" text-anchor="end" font-size="12" fill="#64748d">${t < 0 ? "−£" : "£"}${shortGBP(Math.abs(t))}</text>`).join("");
  const xlabels = xticks.map(t =>
    `<text x="${x(t)}" y="${H - mB + 22}" text-anchor="middle" font-size="12" fill="#64748d">${t}</text>`).join("");

  const paths = lines.map(l => {
    const d = l.pts.map((p, i) => `${i ? "L" : "M"}${x(p.age).toFixed(1)} ${y(p.v).toFixed(1)}`).join(" ");
    const end = l.pts[l.pts.length - 1];
    const w = l.primary ? 3 : 2;
    return `<path d="${d}" fill="none" stroke="${l.color}" stroke-width="${w}" ${l.m.dash ? `stroke-dasharray="${l.m.dash}"` : ""} stroke-linejoin="round" stroke-linecap="${l.m.dash ? "butt" : "round"}"><title>${l.name} · ${l.m.name}</title></path>
            <circle cx="${x(end.age)}" cy="${y(end.v)}" r="${l.primary ? 3.8 : 3}" fill="${l.color}"/>`;
  }).join("");

  const legend = series.map(s =>
    `<span class="item ${s.primary ? "primary" : ""}"><span class="swatch" style="background:${s.color};height:${s.primary ? 4 : 3}px"></span>
     <span class="nm">${s.name}</span>${s.primary ? '<span class="pTag">Primary</span>' : ""}</span>`).join("");
  const key = GRAPH_METRICS.map(m =>
    `<button type="button" class="mkey${graphHidden.has(m.key) ? " off" : ""}" data-metric="${m.key}" aria-pressed="${!graphHidden.has(m.key)}" title="Show / hide">
       <svg width="30" height="8" viewBox="0 0 30 8"><line x1="1" y1="4" x2="29" y2="4" stroke="currentColor" stroke-width="2.2" ${m.dash ? `stroke-dasharray="${m.dash}"` : 'stroke-linecap="round"'}/></svg>
       <span>${m.name}</span></button>`).join("");

  const svg = `
  <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monetary benefit over time">
    <text x="${mL - 58}" y="${mT + ih / 2}" transform="rotate(-90 ${mL - 58} ${mT + ih / 2})" text-anchor="middle" font-size="12.5" fill="#273951">Cumulative ${discWord()} value (£)</text>
    ${grid}
    <line x1="${mL}" x2="${mL}" y1="${mT}" y2="${mT + ih}" stroke="#cfdae6" stroke-width="1"/>
    <line x1="${mL}" x2="${W - mR}" y1="${mT + ih}" y2="${mT + ih}" stroke="#cfdae6" stroke-width="1"/>
    <clipPath id="plotClip"><rect x="${mL}" y="${mT - 4}" width="${iw + 8}" height="${ih + 8}"/></clipPath>
    ${xlabels}
    <text x="${mL + iw / 2}" y="${H - 6}" text-anchor="middle" font-size="12.5" fill="#273951">Years (post policy)</text>
    <g clip-path="url(#plotClip)">${paths}</g>
  </svg>`;

  const body = !series.length
    ? `<div class="empty"><div class="ic">${IC.info}</div><h3>No scenarios selected</h3><p>The Main Graph shows Scenarios 1–4 only. Choose one or more scenarios under <b>Compare with scenarios</b> and re-run <b>Generate Results</b>.</p></div>`
    : `<div class="graph-shell"><div class="mkeys">${key}</div><div class="legend">${legend}</div>${svg}</div>`;
  const card = resultCard({
    eyebrow: "Result · Main Graph", title: "Monetary benefit over time, " + discWord(),
    sub: "Cumulative total monetized benefit, public cost saving and monetized wellbeing by year, per one-unit effect.",
    infoKey: "main_graph", body
  });
  card.querySelectorAll("[data-metric]").forEach(b => b.addEventListener("click", () => {
    const k = b.dataset.metric;
    if (graphHidden.has(k)) graphHidden.delete(k);
    else if (graphHidden.size < GRAPH_METRICS.length - 1) graphHidden.add(k);
    renderMain();
  }));
  return card;
}

function niceTicks(min, max, count) {
  const step = niceNum((max - min) / count, true);
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = lo; v <= hi + step * 1e-6; v += step) ticks.push(Math.abs(v) < step * 1e-6 ? 0 : v);
  return ticks;
}
function niceNum(range, round) {
  const exp = Math.floor(Math.log10(range));
  const f = range / Math.pow(10, exp);
  let nf;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else       nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * Math.pow(10, exp);
}
function shortGBP(v) {
  if (v >= 1e6) return (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + "m";
  if (v >= 1e3) return (v / 1e3).toFixed(0) + "k";
  return Math.round(v).toString();
}

/* graph export: one column per effect/scenario × measure */
function graphMatrix(sep) {
  const cols = graphSeries().flatMap(s => GRAPH_METRICS.map(m => ({ label: `${s.name} — ${m.name}`, pts: genSeries(s.id, m.key) })));
  const q = t => sep === "," ? `"${t}"` : t;
  const rows = [["Age", ...cols.map(c => q(c.label))].join(sep)];
  for (let a = 0; a <= 99; a++) rows.push([a, ...cols.map(c => (c.pts[a] ? c.pts[a].v.toFixed(2) : ""))].join(sep));
  return rows.join("\n");
}

const _downloadTab = downloadTab;
downloadTab = function (key) {
  if (key !== "main_graph") return _downloadTab(key);
  dl("ready-reckoner_main-graph.csv", graphMatrix(","));
  toast("Excel (.csv) downloaded");
};

const _copyTable = copyTable;
copyTable = function (card) {
  if (state.tab !== "graph") return _copyTable(card);
  const tsv = graphMatrix("\t");
  if (navigator.clipboard) navigator.clipboard.writeText(tsv).then(() => toast("Series copied to clipboard"));
  else toast("Copied");
};
