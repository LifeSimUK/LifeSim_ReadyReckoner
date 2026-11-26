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

## How to publish the tool with GitHub Pages (step by step)

You only need a web browser. You need permission to add files to this repository and to change its settings (the repository's **Admin** role, or an organisation owner).

### Step 1. Upload the files

1. Unzip `ready-reckoner-site.zip` on your computer. You should see `index.html`, `README.md`, the `.js`, `.jsx` and `.css` files, and an `assets` folder.
2. Open the repository on GitHub: `https://github.com/LifeSimUK/<repo-name>`.
3. Click **Add file** (top right of the file list) → **Upload files**.
   - In a brand-new empty repository, click the link **"uploading an existing file"** on the repository's start page instead.
4. Open the unzipped folder and select **everything inside it**: all the files *and* the `assets` folder. Drag them into the upload box.
   - Drag the *contents* of the folder, not the folder itself. `index.html` must end up at the top level of the repository, not inside a subfolder.
   - Check the list of files GitHub shows before committing. It should include `assets/logo-che.png` and `assets/logo-york.png`. If the `assets` folder didn't upload (some browsers skip folders), upload the two logos separately: open the repository's `assets` folder, or type `assets/` in the file-name box, and upload them there.
5. At the bottom, under **Commit changes**, type a short message such as `Add Ready Reckoner site`. Leave **Commit directly to the `main` branch** selected, and click **Commit changes**.
6. Refresh the repository page. You should see `index.html`, `README.md`, the other files and the `assets` folder at the top level.

### Step 2. Make sure the repository is public

GitHub Pages sites from organisation repositories on the free plan must come from a **public** repository.

1. Go to the repository's **Settings** tab.
2. Scroll to the bottom (**Danger Zone**). If it says **Change repository visibility → Make public**, the repository is private. Click it and follow the prompts.
   - If it offers **Make private** instead, the repository is already public and nothing needs to change.

### Step 3. Switch on GitHub Pages

1. Still in **Settings**, click **Pages** in the left-hand menu (under *Code and automation*).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Under **Branch**, choose **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait 1–3 minutes, then refresh the Pages settings page. A box will appear saying **"Your site is live at https://lifesimuk.github.io/<repo-name>/"** with a **Visit site** button.
   - You can follow progress in the repository's **Actions** tab, where a job called *pages build and deployment* runs. A green tick means it's done.
   - If **Pages** is missing or greyed out, the organisation may have restricted it. An organisation owner can allow it under **Organisation Settings → Pages / Member privileges**.

### Step 4. Check the live site

1. Open the address from Step 3.
2. Check that all eight effects appear in the Input Menu. Select **Depression age 17**, tick one or more scenarios, and click **Generate Results**. Then check each tab: Main Table, Main Graph, Lifetime Details, Childhood Details and Subgroup Details.
3. If the page is blank or the logos are missing, see *Troubleshooting* below.

### Step 5. Link the site from the repository and the organisation

1. On the repository's main page, click the **⚙ gear** next to **About** (right-hand side).
2. Tick **Use your GitHub Pages website** (or paste the site address into **Website**), add a short description, and click **Save changes**. The link now appears at the top of the repository.
3. Optional: to show the repository on the LifeSimUK organisation's front page, go to `https://github.com/LifeSimUK` → **Customize pins**, and select this repository. This needs an organisation owner.
4. Paste the site address into the *Live tool* line at the top of this README. Edit the file on GitHub with the ✏️ pencil icon and commit the change.

---

## Updating the tool later

Each time you commit a change to the `main` branch, GitHub republishes the site automatically, usually within 1–3 minutes.

**To replace a file** (for example, new results in `data-lifetime.js`):

1. Click **Add file → Upload files**, drag in the new version with **exactly the same file name**, and commit.
2. GitHub replaces the old file. Its history is kept, so you can always go back.

**To make a small text edit:** open the file on GitHub, click the ✏️ pencil, edit, and **Commit changes**.

**If visitors still see the old version,** ask them to hard-refresh the page (Ctrl + F5 on Windows, Cmd + Shift + R on a Mac).

### Replacing placeholder values with real results

When LifeSim results for another effect are ready, add them to the data files (`data-main-table.js`, `data-lifetime.js`, `data-subgroup.js` and, for the graph, `data-main.js`) using the same layout as the Depression (age 17) entries, then upload the updated files. Any effect without entries in these files keeps showing placeholder values.

---

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| **404 "There isn't a GitHub Pages site here"** | Pages isn't switched on yet, or the build is still running. Recheck Step 3 and wait a few minutes. Also check the address: it is lowercase and ends with the repository name and a `/`. |
| **The page shows this README instead of the tool** | `index.html` isn't at the top level. Make sure it isn't inside a subfolder (e.g. `ready-reckoner-site/index.html`). If it is, upload the files again at the top level and delete the subfolder. |
| **Page loads but is unstyled, or tables are empty** | One of the `.css` / `.js` files is missing or was renamed. Compare the file list with the table above. Names are case-sensitive. |
| **Logos missing** | The `assets` folder or its two `.png` files didn't upload. See Step 1, item 4. |
| **Old results still showing** | Wait for the *pages build and deployment* job in **Actions** to finish, then hard-refresh. |

---

## Credits and references

LifeSim model: Skarda I, Asaria M, Cookson R (2021). *LifeSim: A Lifecourse Dynamic Microsimulation Model of the Millennium Birth Cohort in England.* International Journal of Microsimulation. Full references are listed in the tool under **References**.

Centre for Health Economics, University of York.

<!-- Add licence, funding statement and contact details here before wider launch. -->
