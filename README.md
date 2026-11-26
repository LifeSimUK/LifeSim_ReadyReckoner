# LifeSim Ready Reckoner

An interactive web tool that shows the lifetime consequences of one-unit beneficial policy effects in childhood and adolescence, covering wellbeing (WELLBYs), health, and public costs. The results come from the LifeSim microsimulation model, developed at the Centre for Health Economics, University of York.

**Live tool:** `https://lifesimuk.github.io/<repo-name>/` *(replace `<repo-name>` with this repository's name once GitHub Pages is switched on, see below)*

> **Data status:** Depression (age 17) shows real LifeSim results (Baseline and Scenarios 1–4). All other effects, and the Childhood Details tab, currently show **illustrative placeholder values** while their LifeSim results are being prepared.

---

## What's in this repository

| File | What it does |
|---|---|
| `index.html` | The page itself. GitHub Pages opens this file automatically. |
| `styles.css` | Layout, colours and fonts. |
| `content.js` | Effect list, scenario definitions, table rows and columns, info-panel text, references. |
| `data-main-table.js` | Main Table results (Depression, age 17). |
| `data-lifetime.js` | Lifetime Details results (Depression, age 17). |
| `data-subgroup.js` | Subgroup Details results (Depression, age 17). |
| `data-main.js` | Year-by-year values for the Main Graph (Depression, age 17). |
| `discount.js` | Discounting (3.5% for costs, 1.5% for health and wellbeing, from age 0) and subgroup calculations. |
| `app.js` | Input Menu, tabs and tables. |
| `chart.js` | Main Graph. |
| `tweaks-panel.jsx`, `tweaks-app.jsx` | Design-editor settings panel from the prototype. It stays hidden on the public site; it is included so the page behaves exactly like the original. |
| `assets/` | CHE and University of York logos. |

The tool is a static website: plain HTML, CSS and JavaScript, with no server, database or build step. It loads the Inter font from Google Fonts and the React and Babel libraries (for the hidden settings panel) from unpkg.com; everything else is in this repository.

---

## Credits and references

LifeSim model: Skarda I, Asaria M, Cookson R (2021). *LifeSim: A Lifecourse Dynamic Microsimulation Model of the Millennium Birth Cohort in England.* International Journal of Microsimulation. Full references are listed in the tool under **References**.

Centre for Health Economics, University of York.

<!-- Add licence, funding statement and contact details here before wider launch. -->
