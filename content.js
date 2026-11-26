/* ==========================================================================
   content.js — effect definitions, info-panel text, table schemas, and a
   deterministic placeholder-data generator. In the R Shiny build every
   numeric value here is replaced by a lookup into the uploaded dataset.
   All visible prose is editable in the running prototype (contenteditable)
   and is plainly marked in the R code for you to edit.
   ========================================================================== */

/* ---- Effects (extend this list freely — UI rebuilds automatically) ---- */
const EFFECTS = {
  "Early Years Effects": [
    { id: "child_poverty_05",   label: "Child poverty",        age: "age 0–5", earlyYears: true,
      def: "child poverty during ages 0 to 5." },
    { id: "maternal_dep_0",     label: "Maternal depression",  age: "age 0",   earlyYears: true,
      def: "maternal depression around birth / infancy." },
    { id: "cognitive_delay_5",  label: "Cognitive delay",      age: "age 5",   earlyYears: true,
      def: "cognitive development below expected level at age 5." },
    { id: "disability_5",       label: "Disability",           age: "age 5",   earlyYears: true,
      def: "limiting long-term disability at age 5." }
  ],
  "Adolescent Effects": [
    { id: "depression_17",      label: "Depression",           age: "age 17",  earlyYears: false,
      def: "one case reduction in depression at age 17." },
    { id: "kessler_17",         label: "Kessler score",        age: "age 17",  earlyYears: false,
      def: "one standard deviation reduction in Kessler psychological distress score at age 17." },
    { id: "poor_education_17",  label: "Poor education",       age: "age 17",  earlyYears: false,
      def: "not achieving at least five good GCSEs including English and Mathematics." },
    { id: "conduct_17",         label: "Conduct disorder",     age: "age 17",  earlyYears: false,
      def: "one case reduction in conduct disorder at age 17." }
  ]
};

/* ---- Scenarios: each effect's Baseline is the primary row; Scenarios 1–4 are optional comparisons ---- */
const SCENARIOS = [
  { n: 1, name: "Scenario 1", title: "Mean difference scenario",
    def: "Baseline average outcome for all people with depression minus average outcome after subtracting mean difference of 9.8 Kessler points (the mean difference in Kessler score between people considered to be “depressed” (Kessler of 13 or more) and “non-depressed” (Kessler below 13)." },
  { n: 2, name: "Scenario 2", title: "Absolute difference scenario (optimistic scenario: mean + 2.2)",
    def: "Subtract 12 from all depressed people. This would eliminate all cases of depression, because 24 would go down to 12." },
  { n: 3, name: "Scenario 3", title: "Proportional difference scenario (conservative scenario: mean - 2)",
    def: "Eliminate all cases of depression by multiplying Kessler score by 0.5 for people with depression. So, the maximum of 24 goes to 12 (a gain of 12 points), which is non-depressed (below 13), and people with the minimum of 13 go to 6.5 (a gain of 6.5 points)." },
  { n: 4, name: "Scenario 4", title: "Stacking at 12",
    def: "Eliminate all cases of depression by stacking everyone at 12." }
];
const ADDON_SCENARIOS = SCENARIOS;
// effects that offer the optional scenarios (all effects; values are placeholders until data arrives)
const SCENARIO_EFFECTS = Object.values(EFFECTS).flat().map(e => e.id);

const EFFECT_BY_ID = {};
Object.values(EFFECTS).flat().forEach(e => {
  e.scenario = 0;
  EFFECT_BY_ID[e.id] = e;
  // add-on scenario keys look like "depression_17#s2"
  ADDON_SCENARIOS.forEach(s => { EFFECT_BY_ID[`${e.id}#s${s.n}`] = { ...e, id: `${e.id}#s${s.n}`, base: e.id, scenario: s.n }; });
});
const BASELINE_LABEL = "Baseline (no policy)";
const fullName = e => `${e.label} (${e.age}) — ${e.scenario ? `Scenario ${e.scenario}` : BASELINE_LABEL}`;

/* ---- Column schema for each result tab -------------------------------- */
// Main Table — effects are ROWS, these outcomes are COLUMNS
const MAIN_COLS = [
  { key: "wellby",     name: "Wellbeing",                unit: "WELLBYs", fmt: "num2" },
  { key: "mon_wellby", name: "Monetized wellbeing",      unit: "£",       fmt: "gbp"  },
  { key: "cost_save",  name: "Public cost",              unit: "£",       fmt: "gbp"  },
  { key: "total",      name: "Total monetized benefit/loss", unit: "£",  fmt: "gbp"  }
];

// Lifetime Details — outcomes are ROWS, effects are COLUMNS
const LIFETIME_ROWS = [
  { key: "cost_save",         name: "Public cost",                                   unit: "£",       fmt: "gbp"  },
  { key: "wellby",            name: "Wellbeing",                                     unit: "WELLBYs", fmt: "num2" },
  { key: "qaly",              name: "Change in health-years",                           unit: "QALYs",   fmt: "num2" },
  { key: "life_years",        name: "Change in life-years",                             unit: "years",   fmt: "num2" },
  { key: "annual_health_qual",name: "Change in annual health quality before life extension", unit: "QALYs", fmt: "num2" },
  { key: "lifetime_income",   name: "Change in lifetime income",                          unit: "2023 £",  fmt: "gbp"  },
  { key: "income",            name: "Change in annual income before life extension",      unit: "2023 £",  fmt: "gbp"  },
  { key: "employed",          name: "Change in working years in employment",           unit: "years",   fmt: "num2" },
  { key: "p_employed",        name: "Change in annual probability of employment",      unit: "Percentage points (pp)", fmt: "pp" },
  { key: "poverty",           name: "Change in life years in poverty",                 unit: "years",   fmt: "num2" },
  { key: "prison",            name: "Change in working years in prison",               unit: "years",   fmt: "num2" },
  { key: "dep_years",         name: "Change in life years with depression",            unit: "years",   fmt: "num2" },
  { key: "chd",               name: "Change in life years with coronary heart disease",unit: "years",   fmt: "num2" },
  { key: "uni",               name: "Change in probability of university degree",    unit: "Percentage points (pp)",      fmt: "pp"   }
];

// Childhood Details — outcomes are ROWS, early-years effects are COLUMNS
const CHILDHOOD_ROWS = [
  { key: "tot_wellby",   name: "Cumulative change in WELLBYs up to age 17",                                              unit: "WELLBYs", fmt: "num2" },
  { key: "wellbeing17",  name: "Change in WELLBYs at age 17",                                                            unit: "WELLBYs", fmt: "num2" },
  { key: "cog_delay",    name: "Change in probability of cognitive delay age 5",                                     unit: "pp",      fmt: "pp"   },
  { key: "conduct",      name: "Change in probability of conduct disorder at age 17",                                unit: "pp",      fmt: "pp"   },
  { key: "emotional",    name: "Change in probability of emotional disorder age 17 (based on self- and parent-report SDQ ES)", unit: "pp", fmt: "pp" },
  { key: "distress",     name: "Change in probability of psychological distress at age 17 (based on self-report Kessler)", unit: "pp", fmt: "pp"   },
  { key: "poor_edu",     name: "Change in probability of poor educational attainment at age 17",                     unit: "pp",      fmt: "pp"   },
  { key: "obesity",      name: "Change in probability of obesity at age 17",                                         unit: "pp",      fmt: "pp"   },
  { key: "smoking",      name: "Change in probability of smoking regularly at age 17",                               unit: "pp",      fmt: "pp"   },
  { key: "self_health",  name: "Change in probability of poor self-rated health at age 17",                          unit: "pp",      fmt: "pp"   }
];

// Subgroup Details — fixed groups, shown for the chosen Primary Effect only
const SUBGROUP_ROWS = [
  { id: "male",       name: "Male" },
  { id: "female",     name: "Female" },
  { id: "gender_gap", name: "Sex Gap (Male - Female)" },
  { id: "q1",         name: "Income Quintile 1", tag: "poorest 5th" },
  { id: "q2",         name: "Income Quintile 2", tag: "2nd poorest 5th" },
  { id: "q3",         name: "Income Quintile 3", tag: "middle 5th" },
  { id: "q4",         name: "Income Quintile 4", tag: "2nd richest 5th" },
  { id: "q5",         name: "Income Quintile 5", tag: "richest 5th" },
  { id: "rp_gap",     name: "Rich-Poor Income Gap (Q5 - Q1)" },
  { id: "q1_pct",     name: "Income Quintile 1 (% of total)", tag: "poorest 5th", pct: true }
];
const SUBGROUP_COLS = [
  { key: "wellby",    name: "WELLBYs",                   unit: "WELLBYs", fmt: "num2" },
  { key: "mon_wellby",name: "Monetized wellbeing",       unit: "£",       fmt: "gbp"  },
  { key: "cost_save", name: "Public cost",               unit: "£",       fmt: "gbp"  },
  { key: "total",     name: "Total monetized benefit/loss", unit: "£",   fmt: "gbp"  }
];

/* ---- Info-panel content (editable; sourced from the mockup) ----------- */
const INFO = {
  primary: {
    title: "Variable definitions",
    sub: "Definitions for primary and comparator effects."
  },
  main_table: {
    title: "Main Table — notes",
    blocks: [
      ["Discounting", "Costs are discounted at 3.5% per year and health and wellbeing effects at 1.5% per year, following HM Treasury guidance. Discounting starts at age 0. This tool's discounting differs from Skarda et al. (2021), which discounts all outcomes at 1.5%."],
      ["Interpretation", "Main lifetime outcomes are reported for the selected primary effect. 95% confidence intervals, shown in brackets, are reported only for the main lifetime outcomes."],
      ["Signs", "Scenario values are shown with + for positive and − for negative values. Baseline values are levels, not changes, so they are shown without signs (a minus appears only on the Baseline Sex Gap and Rich–Poor Gap rows, where it shows the direction of the difference). Public cost is the change in public costs: a negative value means public costs fall (a saving)."],
      ["Undiscounted values", "Undiscounted monetized wellbeing is back-calculated from the discounted value using the ratio of undiscounted to discounted WELLBYs (equivalent to £15,450 per WELLBY). Undiscounted total monetized benefit/loss = discounted total + change in monetized wellbeing − change in public cost from undiscounting."]
    ]
  },
  main_graph: {
    title: "Main Graph — notes",
    blocks: [
      ["What this shows", "The graph shows discounted total monetized benefit over time for the selected primary and comparator effects. Need to add a section for \"How to interpret the results\""],
      ["Discounting", "Costs are discounted at 3.5% per year and health and wellbeing effects at 1.5% per year, following HM Treasury guidance. Discounting starts at age 0, so values from age 18 onwards are already discounted by 18 years. This tool's discounting differs from Skarda et al. (2021), which discounts all outcomes at 1.5%."]
    ]
  },
  lifetime: {
    title: "Lifetime Details — notes",
    blocks: [
      ["Discounting", "Use the Discounted / Undiscounted switch to change view. When discounted, costs are discounted at 3.5% per year and health and wellbeing effects at 1.5% per year, following HM Treasury guidance. Discounting starts at age 0. Probabilities and annual averages are not discounted. This tool's discounting differs from Skarda et al. (2021), which discounts all outcomes at 1.5%."],
      ["QALYs", "A QALY is a quality-adjusted life year, where each life year is adjusted for health quality from 1 (full health) to 0 (a state as bad as death)."],
      ["Reporting window", "Annual health quality gain and annual income gain are reported only up to the point of life extension from the policy."],
      ["LifeSim Adulthood", "LifeSim Adulthood measures consumption rather than income."],
      ["Derived discounted values", "Public cost, WELLBYs and QALYs are supplied both discounted and undiscounted. Life-years, years with depression and years with coronary heart disease are supplied undiscounted; their discounted values use each scenario's ratio of discounted to undiscounted QALYs. Lifetime income, working years in employment, years in poverty and years in prison are supplied undiscounted; their discounted values use each scenario's ratio of discounted to undiscounted public cost."],
      ["Signs and units", "Scenario values are shown with + for positive and − for negative values. Baseline values are levels, not changes, so they are shown without signs. Probabilities are shown in percentage points (pp). All values are shown to 2 decimal places."]
    ]
  },
  childhood: {
    title: "Childhood Details — notes",
    blocks: [
      ["Discounting", "Use the Discounted / Undiscounted switch to change view. When discounted, WELLBY outcomes are discounted at 1.5% per year and costs at 3.5% per year, following HM Treasury guidance. Discounting starts at age 0. Probabilities are not discounted. This tool's discounting differs from Skarda et al. (2021), which discounts all outcomes at 1.5%."],
      ["Scope", "Childhood outcomes cover the main human-capital variables that link into LifeSim Adulthood, plus WELLBYs, smoking and self-rated health."],
      ["WELLBYs", "A WELLBY is a one-point improvement in life satisfaction for one year on a 0 to 10 scale."],
      ["Age-5 skills", "Age-5 social-emotional-behavioural skill outcomes are not reported separately because these continue evolving during childhood. Age-17 versions are used to link into adulthood."],
      ["Binary outcomes", "Binary outcomes are probabilities at recipient level and numbers of cases at cohort level."]
    ]
  },
  subgroup: {
    title: "Subgroup Details — notes",
    blocks: [
      ["Discounting", "Costs are discounted at 3.5% per year and health and wellbeing effects at 1.5% per year, following HM Treasury guidance. Discounting starts at age 0. This tool's discounting differs from Skarda et al. (2021), which discounts all outcomes at 1.5%."],
      ["Undiscounted values", "Subgroup results are supplied discounted. Undiscounted values are back-calculated using the whole-population ratio of undiscounted to discounted results (Main Table) for the same effect, scenario and outcome. This assumes each subgroup's benefits arise over time in the same pattern as the whole population's."],
      ["Signs", "Scenario values are shown with + for positive and − for negative values. Baseline values are levels, not changes, so they are shown without signs (a minus appears only on the Baseline Sex Gap and Rich–Poor Gap rows, where it shows the direction of the difference). Public cost is the change in public costs: a negative value means public costs fall (a saving)."],
      ["Interpretation", "Sex Gap = Male − Female. Rich–Poor Income Gap = Q5 − Q1. Income Quintile 1 (% of total) = Q1 ÷ (Q1 + Q2 + Q3 + Q4 + Q5) × 100, the share accruing to the poorest fifth, assuming equal-sized quintiles. "],
      ["Confidence intervals for calculated rows", "The 95% confidence intervals for the Sex Gap, Rich–Poor Income Gap and Income Quintile 1 (% of total) are approximations calculated from the groups' own 95% intervals. Each group's standard error is taken as (upper − lower) ÷ 3.92. For the gaps, SE = √(SE₁² + SE₂²); for the Q1 share, the delta method is used. Both treat the groups as independent; if the groups' results are correlated, the true intervals may be narrower or wider."]
    ]
  }
};

/* ---- Outcome definitions and references for each tab's info panel ------
   Short citations in the text; full references at the end of each panel and in the
   header's Key references list. Sources were checked against the LifeSim paper
   (Skarda et al., 2021) and records found via Consensus. */
const REF = {
  skarda2021:   "Skarda I, Asaria M, Cookson R (2021). LifeSim: A Lifecourse Dynamic Microsimulation Model of the Millennium Birth Cohort in England. International Journal of Microsimulation. Preprint: medRxiv, doi:10.1101/2021.02.12.21251642.",
  venkatesh2026:"Venkatesh S et al. (2026). LifeSim Childhood: Extrapolating Intervention Effects and Public Cost Savings from Birth to Adolescence in the UK. International Journal of Microsimulation.",
  venkateshJECH:"Venkatesh S et al. (2026). Comparative social costs of six early years disadvantages: a birth cohort microsimulation study. Journal of Epidemiology & Community Health.",
  frijters2024: "Frijters P et al. (2024). The WELLBY: a new measure of social value and progress. Humanities and Social Sciences Communications.",
  weinstein2009:"Weinstein MC et al. (2009). QALYs: The Basics. Value in Health.",
  kessler2002:  "Kessler RC et al. (2002). Short screening scales to monitor population prevalences and trends in non-specific psychological distress. Psychological Medicine.",
  kessler2003:  "Kessler RC et al. (2003). Screening for Serious Mental Illness in the General Population. Archives of General Psychiatry.",
  goodman2001:  "Goodman R (2001). Psychometric Properties of the Strengths and Difficulties Questionnaire. Journal of the American Academy of Child & Adolescent Psychiatry."
};
const defList = pairs => pairs.map(([n, t]) => `<b>${n}</b> — ${t}`).join("<br><br>");
const refList = keys => keys.map(k => REF[k]).join("<br><br>");

const DEF_MAIN = [
  ["Wellbeing (WELLBYs)", "One WELLBY (wellbeing-adjusted life year) is a one-point change in life satisfaction, on a 0–10 scale, for one person for one year (Frijters et al., 2024)."],
  ["Monetized wellbeing", "WELLBYs valued in pounds at £15,450 per WELLBY, the value used in the LifeSim outputs."],
  ["Public cost", "Change in lifetime public spending: public services (conduct disorder, prison, residential care), NHS healthcare (coronary heart disease, depression and other), and cash benefits for people in poverty or unemployed, with taxes on earnings and financial gains also modelled. A negative value means public costs fall (a saving) (Skarda et al., 2021)."],
  ["Total monetized benefit/loss", "Monetized wellbeing minus public cost."]
];

INFO.main_table.blocks.unshift(["Outcome definitions", defList(DEF_MAIN)]);
INFO.main_table.blocks.push(["References", refList(["skarda2021", "frijters2024"])]);

INFO.main_graph.blocks.unshift(["Outcome definitions", defList([
  ["Total monetized benefit", "Cumulative monetized wellbeing plus public cost savings by year after the policy (Skarda et al., 2021)."],
  ["Public cost saving", "Cumulative reduction in public spending on services, healthcare and cash benefits (Skarda et al., 2021)."],
  ["Monetized wellbeing", "Cumulative wellbeing gain valued in pounds (WELLBYs × £15,450) (Frijters et al., 2024)."]
])]);
INFO.main_graph.blocks.push(["References", refList(["skarda2021", "frijters2024"])]);

INFO.lifetime.blocks.unshift(["Outcome definitions", defList([
  ["Public cost", DEF_MAIN[2][1]],
  ["Wellbeing (WELLBYs)", DEF_MAIN[0][1]],
  ["Change in health-years (QALYs)", "Years of life weighted by health-related quality of life, from 1 (full health) to 0 (a state as bad as death) (Weinstein et al., 2009). LifeSim starts from average health quality by age, sex and area deprivation and adjusts it for coronary heart disease and depression (Skarda et al., 2021)."],
  ["Change in life-years", "Change in the total number of years lived; each simulated person is followed until death or age 100 (Skarda et al., 2021)."],
  ["Change in annual health quality before life extension", "Change in average yearly health-related quality of life (QALYs per year), counted only up to the point at which the policy extends life (Skarda et al., 2021)."],
  ["Change in lifetime income", "Change in total income over the lifetime, in 2023 prices, as simulated by LifeSim (Skarda et al., 2021)."],
  ["Change in annual income before life extension", "Change in average yearly income, in 2023 prices, counted only up to the point at which the policy extends life (Skarda et al., 2021)."],
  ["Change in working years in employment", "Change in the number of years in employment during working life (ages 19–69). Employment is calibrated to ONS employment rates by age and sex (Skarda et al., 2021)."],
  ["Change in annual probability of employment", "Change in the average yearly probability of being employed, in percentage points (Skarda et al., 2021)."],
  ["Change in life years in poverty", "Change in the number of years in poverty, defined as household income or consumption below 60% of median equivalised household income (Skarda et al., 2021)."],
  ["Change in working years in prison", "Change in the number of years in prison during working life (ages 19–69), calibrated to prison rates in England by age and sex (Skarda et al., 2021)."],
  ["Change in life years with depression", "Change in the number of years lived with depression, calibrated to Health Survey for England rates by age, sex and area deprivation (Skarda et al., 2021)."],
  ["Change in life years with coronary heart disease", "Change in the number of years lived with coronary heart disease, calibrated to Health Survey for England prevalence (Skarda et al., 2021)."],
  ["Change in probability of university degree", "Change in the probability of obtaining a university degree, in percentage points; calibrated to Department for Education estimates of higher-education participation by age 30 (Skarda et al., 2021)."]
])]);
INFO.lifetime.blocks.push(["References", refList(["skarda2021", "frijters2024", "weinstein2009"])]);

INFO.childhood.blocks.unshift(["Outcome definitions", defList([
  ["Cumulative change in WELLBYs up to age 17", "Total change in WELLBYs from the policy year up to age 17 (Venkatesh et al., 2026). In LifeSim Childhood, childhood wellbeing is proxied by parent-reported emotional problems (Venkatesh et al., 2026, JECH)."],
  ["Change in WELLBYs at age 17", "Change in WELLBYs in the year the child is 17 (Venkatesh et al., 2026)."],
  ["Change in probability of cognitive delay age 5", "Change in the probability that cognitive development is below the expected level at age 5 (Venkatesh et al., 2026)."],
  ["Change in probability of conduct disorder at age 17", "Change in the probability of conduct disorder, derived from Strengths and Difficulties Questionnaire (SDQ) conduct-problem and impact scores (Goodman, 2001; Skarda et al., 2021)."],
  ["Change in probability of emotional disorder age 17", "Change in the probability of emotional disorder, based on self- and parent-reported SDQ emotional symptoms scores (Goodman, 2001; Venkatesh et al., 2026)."],
  ["Change in probability of psychological distress at age 17", "Change in the probability of psychological distress measured with the self-reported Kessler (K6) scale; a K6 score of 13 or more is the standard threshold for serious psychological distress (Kessler et al., 2002; 2003)."],
  ["Change in probability of poor educational attainment at age 17", "Change in the probability of not achieving at least five good GCSEs including English and Mathematics (Venkatesh et al., 2026)."],
  ["Change in probability of obesity at age 17", "Change in the probability of being obese at age 17 (Venkatesh et al., 2026)."],
  ["Change in probability of smoking regularly at age 17", "Change in the probability of smoking regularly at age 17 (Venkatesh et al., 2026)."],
  ["Change in probability of poor self-rated health at age 17", "Change in the probability of reporting poor general health at age 17 (Venkatesh et al., 2026)."]
])]);
INFO.childhood.blocks.push(["References", refList(["venkatesh2026", "venkateshJECH", "skarda2021", "goodman2001", "kessler2002", "kessler2003"])]);

INFO.subgroup.blocks.unshift(["Outcome and group definitions", defList([
  ["Male / Female", "Results for males and females in the simulated cohort."],
  ["Income quintiles", "Fifths of the cohort by parental household income at birth: OECD-equivalised household income after taxes and benefits, measured in the first Millennium Cohort Study sweep (age 9 months). Quintile 1 is the poorest fifth and Quintile 5 the richest (Skarda et al., 2021)."],
  ...DEF_MAIN
])]);
INFO.subgroup.blocks.push(["References", refList(["skarda2021", "frijters2024"])]);

/* ---- About & References (editable placeholders) ----------------------- */
const ABOUT = [
  ["About this application",
   "The LifeSim Ready Reckoner translates beneficial one-unit policy effects in early childhood and adolescence into their lifetime consequences for wellbeing, health and the public finances. What is LifeSim? See Info tab for the interpretation of the results. [Edit this section in the R code — describe the model, its purpose and intended users.]"],
  ["Acknowledgements",
   "[Edit — acknowledge collaborators, advisory groups and contributing institutions here.]"],
  ["Funding statement",
   "[Edit — name the funder(s) and grant reference(s) here.]"],
  ["Legal disclaimer",
   "[Edit — add the terms of use, liability and data-handling disclaimer here.]"]
];

const REFERENCES = [
  REF.skarda2021, REF.venkatesh2026, REF.venkateshJECH, REF.frijters2024, REF.weinstein2009,
  REF.kessler2002, REF.kessler2003, REF.goodman2001,
  "[Edit] HM Treasury. The Green Book: appraisal and evaluation in central government. Year."
];

/* ======================================================================
   Placeholder data generator (deterministic). Replaced by dataset lookup
   in the R Shiny build.
   ====================================================================== */
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function vci(base, spread, rnd) {
  const v = base * (0.6 + rnd() * 0.9);
  const half = Math.abs(v) * (0.12 + rnd() * 0.18) + spread * 0.4;
  return { v, lo: v - half, hi: v + half };
}
const SCALE = {
  wellby: 18, mon_wellby: 52000, cost_save: 31000, total: 88000,
  qaly: 0.9, life_years: 0.6, income: 1400, uni: 3.2, unemp: 0.4,
  poverty: 0.5, dep_years: 0.7, tot_wellby: 6, wellbeing17: 0.4,
  distress: 2.4, self_health: 1.8, obesity: 1.5, smoking: 1.2, poor_edu: 4.5
};

function genCell(effectId, metricKey) {
  const rnd = seeded(effectId + ":" + metricKey);
  const base = (SCALE[metricKey] || 1);
  return vci(base, base, rnd);
}
function genSubgroup(effectId, groupId, metricKey) {
  const rnd = seeded("sub:" + effectId + ":" + groupId + ":" + metricKey);
  const base = groupId === "q1_pct" ? 20 : (SCALE[metricKey] || 1) * 0.9;
  return vci(base, base, rnd);
}
/* ---- Number formatting ------------------------------------------------ */
// negatives use the true minus sign (−), matching £ values
const fmtNum = (x, d) => x.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/^-/, "−");
const fmtGBP = x => (x < 0 ? "−£" : "£") + fmtNum(Math.abs(x), 2);
function fmtVal(x, fmt) {
  switch (fmt) {
    case "gbp":  return fmtGBP(x);
    case "num1": return fmtNum(x, 1);
    case "num2": return fmtNum(x, 2);
    case "pp":   return fmtNum(x, 2) + " pp";
    case "pct":  return fmtNum(x, 2) + "%";
    default:     return fmtNum(x, 1);
  }
}
function fmtCI(lo, hi, fmt) {
  const f = (x) => (fmt === "gbp" ? fmtGBP(x)
                  : fmt === "pp" ? fmtNum(x, 2)
                  : fmt === "pct" ? fmtNum(x, 2) + "%"
                  : fmt === "num2" ? fmtNum(x, 2) : fmtNum(x, 1));
  return lo === hi ? "" : `(${f(lo)} to ${f(hi)})`;
}
// Signed versions (Subgroup Details): "+" on positive values; negatives keep their minus
const plus = x => (x > 0 && fmtNum(x, 2) !== fmtNum(0, 2) ? "+" : "");
const fmtSigned = (x, fmt) => plus(x) + fmtVal(x, fmt);
function fmtCISigned(lo, hi, fmt) {
  if (lo === hi) return "";
  const f = x => plus(x) + (fmt === "gbp" ? fmtGBP(x) : fmt === "pct" ? fmtNum(x, 2) + "%" : fmt === "num1" ? fmtNum(x, 1) : fmtNum(x, 2));
  return `(${f(lo)} to ${f(hi)})`;
}
// Baseline values are levels, not changes: shown without a + sign (scenario values keep +/−).
// A minus only appears on Baseline rows that are differences (Subgroup Sex Gap / Rich–Poor Gap).
const isBaselineKey = id => !(EFFECT_BY_ID[id] && EFFECT_BY_ID[id].scenario);
function fmtCell(id, d, fmt) {
  return isBaselineKey(id)
    ? { v: fmtVal(d.v, fmt), ci: fmtCI(d.lo, d.hi, fmt) }
    : { v: fmtSigned(d.v, fmt), ci: fmtCISigned(d.lo, d.hi, fmt) };
}
