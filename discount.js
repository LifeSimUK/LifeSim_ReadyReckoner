/* ==========================================================================
   discount.js — built-in discounting calculator.
   Undiscounted values are the input; discounted values are derived here:
     discounted = Σ_t  flow_t / (1 + r)^t      (t = years after the policy)
   Costs at 3.5% a year, health and wellbeing at 1.5% a year (HM Treasury).
   ========================================================================== */

const DISCOUNT_RATES = { cost: 0.035, health: 0.015 };

// Which rate each outcome uses: "cost" | "health" | "none" (not discounted) | "sum" (sum of parts)
const DISC_TYPE = {
  // Main Table / Subgroup / Graph
  wellby: "health", mon_wellby: "health", cost_save: "cost", total: "sum",
  // Lifetime Details
  qaly: "health", life_years: "health", annual_health_qual: "none",
  lifetime_income: "cost", income: "none", unemp: "cost", employed: "cost", p_employed: "none", poverty: "cost", prison: "cost",
  dep_years: "health", chd: "health", uni: "none",
  // Childhood Details (probabilities are not discounted)
  tot_wellby: "health", wellbeing17: "health"
};
const TOTAL_PARTS = ["cost_save", "mon_wellby"];

/* ---- Undiscounted inputs --------------------------------------------------
   Paste real undiscounted values here when available; anything missing falls
   back to placeholder numbers. Shape:
     UNDISC_DATA["depression_17"]["cost_save"] = { v, lo, hi, flows: [year0, year1, …] }
     UNDISC_DATA["depression_17#s2"][...]         (scenario keys)
     UNDISC_SUBGROUP["depression_17"]["male"]["cost_save"] = { v, lo, hi, flows }   (effect → group → metric)
   `flows` (yearly undiscounted values, year 0 = policy year) is optional; if
   omitted a placeholder timing profile is used. */
const UNDISC_DATA = {};
const UNDISC_SUBGROUP = {};
const MAIN_AVG = {};

// Load real Main Table data (data-main.js): cumulative series → yearly flows.
// sc1–sc4 map to "<effect>#s1" … "#s4" (Baseline has no yearly series yet).
if (typeof MAIN_UNDISC !== "undefined") Object.entries(MAIN_UNDISC).forEach(([sc, d]) => {
  const n = +sc.replace("sc", "");
  const key = `${MAIN_DATA_EFFECT}#s${n}`;
  const cell = c => { const v = c[c.length - 1]; return { v, lo: v, hi: v, flows: c.map((x, i) => i ? x - c[i - 1] : x) }; };
  UNDISC_DATA[key] = { mon_wellby: cell(d.mon_wellby), cost_save: cell(d.cost_save), total: cell(d.total), startAge: d.startAge || 0 };
  // Main Table: average across years 0–82 (ages 18–100); discounted = average of each year's value / (1+r)^t
  const avg = (c, rf) => c.reduce((s, x, t) => s + x / Math.pow(1 + rf(t, x), t), 0) / c.length;
  const H = DISCOUNT_RATES.health, C = DISCOUNT_RATES.cost;
  const pack = (u, dsc) => ({ u: { v: u, lo: u, hi: u }, d: { v: dsc, lo: dsc, hi: dsc } });
  MAIN_AVG[key] = {
    mon_wellby: pack(avg(d.mon_wellby, () => 0), avg(d.mon_wellby, () => H)),
    cost_save:  pack(avg(d.cost_save, () => 0),  avg(d.cost_save, () => C)),
    total: pack(avg(d.total, () => 0),
      d.total.reduce((s, x, t) => s + d.mon_wellby[t] / Math.pow(1 + H, t) + (x - d.mon_wellby[t]) / Math.pow(1 + C, t), 0) / d.total.length)
  };
});
// Provided totals: wellbeing part discounted at 1.5%, remainder (costs) at 3.5%
function providedTotalFlows(key) {
  const d = UNDISC_DATA[key]; if (!d || !d.total || !d.mon_wellby) return null;
  return d.total.flows.map((f, t) => ({ w: d.mon_wellby.flows[t], c: f - d.mon_wellby.flows[t] }));
}

function discWord() { return state.disc === "undisc" ? "undiscounted" : "discounted"; }
function rateFor(metric) { const t = DISC_TYPE[metric]; return t === "cost" || t === "health" ? DISCOUNT_RATES[t] : null; }

// Present value of a stream of yearly flows
function presentValue(flows, r) { return flows.reduce((s, f, t) => s + f / Math.pow(1 + r, t), 0); }

function startAgeOf(key) { const e = EFFECT_BY_ID[key]; const m = e && e.age.match(/\d+/); return m ? +m[0] : 0; }

// Placeholder timing profile: yearly weights (sum = 1) across years 0–99 after the policy
function timingProfile(seedKey, metric, startAge) {
  const w = new Array(100).fill(0);
  const to17 = Math.max(0, 17 - startAge);
  if (metric === "wellbeing17") { w[to17] = 1; return w; }
  if (metric === "tot_wellby") { for (let t = 0; t <= to17; t++) w[t] = 1 / (to17 + 1); return w; }
  const rnd = seeded("series:" + seedKey);
  const mid = 30 + rnd() * 25, steep = 6 + rnd() * 7;
  let s = 0;
  for (let t = 0; t < 100; t++) { const z = Math.exp(-(t - mid) / steep); w[t] = z / ((1 + z) * (1 + z)); s += w[t]; }
  return w.map(x => x / s);
}

function flowsFor(u, seedKey, metric, startAge) {
  if (Array.isArray(u.flows) && u.flows.length) return u.flows;
  return timingProfile(seedKey, metric, startAge).map(x => x * u.v);
}

function discountCell(u, seedKey, metric, startAge) {
  const r = rateFor(metric);
  if (state.disc === "undisc" || r == null || !u.v) return u;
  const f = presentValue(flowsFor(u, seedKey, metric, startAge), r) / u.v;
  return { v: u.v * f, lo: u.lo * f, hi: u.hi * f };
}
const sumCells = cs => cs.reduce((a, c) => ({ v: a.v + c.v, lo: a.lo + c.lo, hi: a.hi + c.hi }), { v: 0, lo: 0, hi: 0 });

/* ---- Public API used by the tabs ---- */
function mainCell(key, metric) {
  const t = typeof MAIN_TABLE_VALUES !== "undefined" && MAIN_TABLE_VALUES[key] && MAIN_TABLE_VALUES[key][metric];
  if (t) { const [v, lo, hi] = t[state.disc === "undisc" ? "u" : "d"]; return { v, lo, hi }; }
  const a = MAIN_AVG[key] && MAIN_AVG[key][metric];
  return a ? (state.disc === "undisc" ? a.u : a.d) : resultCell(key, metric);
}
function lifetimeCell(key, metric) {
  const t = typeof LIFETIME_VALUES !== "undefined" && LIFETIME_VALUES[key] && LIFETIME_VALUES[key][metric];
  if (t) { const [v, lo, hi] = t[state.disc === "undisc" ? "u" : "d"]; return { v, lo, hi }; }
  return resultCell(key, metric);
}
function resultCell(key, metric) {
  const pt = metric === "total" && providedTotalFlows(key);
  if (pt) {
    if (state.disc === "undisc") return UNDISC_DATA[key].total;
    const v = pt.reduce((s, f, t) => s + f.w / Math.pow(1 + DISCOUNT_RATES.health, t) + f.c / Math.pow(1 + DISCOUNT_RATES.cost, t), 0);
    return { v, lo: v, hi: v };
  }
  if (DISC_TYPE[metric] === "sum") return sumCells(TOTAL_PARTS.map(m => resultCell(key, m)));
  const u = (UNDISC_DATA[key] && UNDISC_DATA[key][metric]) || genCell(key, metric);
  return discountCell(u, key, metric, startAgeOf(key));
}
/* ---- Subgroup Details from real data (data-subgroup.js; discounted values only) ----
   Undiscounted = reverse of discounting, using the population-level Main Table ratio
   (undiscounted ÷ discounted) for the same effect/scenario and outcome. This assumes each
   subgroup's benefits fall over time in the same pattern as the whole population.
   Total monetized benefit (undiscounted) = discounted total + change in monetized wellbeing
   − change in public costs (public costs keep the source's signs; negative = cost reduced).
   Calculated rows: Sex Gap = Male − Female; Rich-Poor Gap = Q5 − Q1;
   Q1 % of total = Q1 ÷ (Q1+Q2+Q3+Q4+Q5) × 100 (equal-sized quintiles). Approximate CIs: see below. */
function subgroupRatio(effectKey, metric) {
  const t = typeof MAIN_TABLE_VALUES !== "undefined" && MAIN_TABLE_VALUES[effectKey] && MAIN_TABLE_VALUES[effectKey][metric];
  return t && t.d[0] ? t.u[0] / t.d[0] : null;
}
function subgroupBase(effectKey, groupId, metric) {
  const src = SUBGROUP_VALUES_D[effectKey][groupId];
  const [v, lo, hi] = src[metric];
  if (state.disc !== "undisc") return { v, lo, hi };
  if (metric === "total") {
    const shift = ["mon_wellby", "cost_save"].reduce((s, m) => {
      const r = subgroupRatio(effectKey, m), x = src[m][0];
      return s + (m === "cost_save" ? -1 : 1) * (r == null ? 0 : x * r - x);
    }, 0);
    return { v: v + shift, lo: lo + shift, hi: hi + shift };
  }
  const r = subgroupRatio(effectKey, metric);
  return r == null ? { v, lo, hi } : { v: v * r, lo: lo * r, hi: hi * r };
}
/* 95% CIs for the calculated rows, approximated from the groups' own 95% CIs:
     SE of a group = (upper − lower) ÷ (2 × 1.96)
     Gaps (A − B): SE = √(SE_A² + SE_B²)          — groups treated as independent
     Q1 share R = Q1 ÷ S, S = Q1+…+Q5 (delta method, independent quintiles):
       Var(R) ≈ ((S − Q1)/S²)² · SE_Q1² + (Q1/S²)² · Σ_{j=2..5} SE_Qj²
     CI = estimate ± 1.96 × SE */
const Z95 = 1.959964;
const seOf = c => (c.hi - c.lo) / (2 * Z95);
const ciFrom = (v, se) => ({ v, lo: v - Z95 * se, hi: v + Z95 * se });
function subgroupGap(effectKey, a, b, metric) {
  const A = subgroupBase(effectKey, a, metric), B = subgroupBase(effectKey, b, metric);
  return ciFrom(A.v - B.v, Math.sqrt(seOf(A) ** 2 + seOf(B) ** 2));
}
function subgroupReal(effectKey, groupId, metric) {
  if (groupId === "gender_gap") return subgroupGap(effectKey, "male", "female", metric);
  if (groupId === "rp_gap")     return subgroupGap(effectKey, "q5", "q1", metric);
  if (groupId === "q1_pct") {
    const q = ["q1", "q2", "q3", "q4", "q5"].map(g => subgroupBase(effectKey, g, metric));
    const S = q.reduce((a, c) => a + c.v, 0), q1 = q[0].v;
    if (!S) return { v: 0, lo: 0, hi: 0 };
    const S2 = S * S;
    const varR = ((S - q1) / S2) ** 2 * seOf(q[0]) ** 2
               + (q1 / S2) ** 2 * q.slice(1).reduce((a, c) => a + seOf(c) ** 2, 0);
    return ciFrom(q1 / S * 100, Math.sqrt(varR) * 100);
  }
  return subgroupBase(effectKey, groupId, metric);
}

// Subgroup Details: values for one effect (the chosen Primary Effect) by subgroup
function subgroupCell(effectKey, groupId, metric) {
  if (typeof SUBGROUP_VALUES_D !== "undefined" && SUBGROUP_VALUES_D[effectKey]) return subgroupReal(effectKey, groupId, metric);
  if (DISC_TYPE[metric] === "sum") return sumCells(TOTAL_PARTS.map(m => subgroupCell(effectKey, groupId, m)));
  const real = UNDISC_SUBGROUP[effectKey] && UNDISC_SUBGROUP[effectKey][groupId] && UNDISC_SUBGROUP[effectKey][groupId][metric];
  const u = real || genSubgroup(effectKey, groupId, metric);
  return discountCell(u, "sub:" + effectKey + ":" + groupId, metric, startAgeOf(effectKey));
}
// Main Graph: cumulative value by year post-policy (year 0 = first year of the series).
// Discounting starts at AGE 0: a flow in year t at age (startAge + t) is divided by (1 + r)^(startAge + t).
// Depression (17) series start at age 18, so year 0 is discounted by 18 years.
function graphDiscStart(key) { return (UNDISC_DATA[key] && UNDISC_DATA[key].startAge != null) ? UNDISC_DATA[key].startAge : startAgeOf(key); }
function genSeries(key, metric = "total") {
  const off = graphDiscStart(key);
  const pt = metric === "total" && providedTotalFlows(key);
  if (pt) {
    const u = state.disc === "undisc"; let cum = 0;
    return pt.map((f, t) => { cum += u ? f.w + f.c : f.w / Math.pow(1 + DISCOUNT_RATES.health, t + off) + f.c / Math.pow(1 + DISCOUNT_RATES.cost, t + off); return { age: t, v: cum }; });
  }
  if (DISC_TYPE[metric] === "sum") {
    const parts = TOTAL_PARTS.map(m => genSeries(key, m));
    return parts[0].map((p, i) => ({ age: p.age, v: parts.reduce((s, q) => s + q[i].v, 0) }));
  }
  const u = (UNDISC_DATA[key] && UNDISC_DATA[key][metric]) || genCell(key, metric);
  const flows = flowsFor(u, key, metric, startAgeOf(key));
  const r = state.disc === "undisc" ? 0 : (rateFor(metric) || 0);
  let cum = 0;
  return flows.map((f, t) => { cum += f / Math.pow(1 + r, t + off); return { age: t, v: cum }; });
}
