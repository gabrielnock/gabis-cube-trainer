# Gabis Cube Trainer

A single-page trainer for **OLL**, **F2L**, **PLL**, and **2x2 OLL**. Open `index.html`. The page contains the cases and the scripts. The layout lives in `styles.css`. 2x2 OLL behaviour lives in `oll2.js`.

## Open it

```bash
npm start
```

That serves the folder at `http://localhost:4173`. `npm run open` opens `index.html` directly in the browser. Progress is stored in the browser, so the same browser profile keeps your edits.

There is no build. `npm run build` refuses to run, because rewriting `index.html` would wipe the trainer.

## What is on the page

The header switches between four trainers. The 2x2 OLL tab sits a little apart from F2L, OLL, and PLL.

**OLL** has the 57 cases, grouped (OCLL, T, P, Fish, and the rest), rendered from JSON like PLL. Each case has a diagram, a setup, algorithms, a tip, and an order-of-permutation pill. A status pip is red (not learned), orange (learning), or green (learned). The filter chips and the group bars use those three colours. Jump-to search finds a case by number or title. Practice mode drills the cases you tick by status or group, either shuffled or in a fixed order.

**F2L** has 77 cases in eight groups, from Easy Inserts through Corner in Wrong Slot. Each card has a slot-coloured algorithm. A leading `y` rotation sets the colour: none is blue, `y` is red, `y'` is orange, and `y2` is green. Status has two options: orange **Consider** (the default) and green **Using**. The filter and the group bars count those two. The Easy inserts switch shows the trailing bracket insert in full, or replaces it with `...` while you are reading. Editing a case still keeps the full algorithm.

**PLL** has the 21 cases from the CubeHead sheet, in five groups: Edges Only, Corners Only, Adjacent Corner Swap, Diagonal Corner Swap, and G-Perms. Each card has one algorithm, a setup made by reversing that algorithm, notes, and a recognition line under the notes. The probability sits where an OLL number would. Status has three options: red **Not learned** (the default), orange **Learning**, and green **Learned**. The filter, the group bars, and practice mode use those three. Recognition traits (Full bar, Block, Headlights, No pattern) also filter the list. Jump-to search finds a case by name or id. Practice drills the cases you tick by status or group, shuffled or in a fixed order. Each algorithm can be edited, starred, hidden, or removed, and extra algorithms can be added. Edit case lets you change probability, recognition, setup, and an initial diagram rotation so leading `y` / `y'` / `y2` can stay out of the algorithms. The rotate buttons still turn the diagram temporarily without changing the algorithm. Arrows on a case can be shown with the Arrows switch.

**2x2 OLL** has the seven Ortega orientation cases: Sune, Anti-Sune, H, Pi, U, T, and L. Each card has a yellow-and-grey diagram, the setup (the inverse of the main algorithm), the main algorithm, and the sheet’s Alt algorithm. Probabilities are 4/27, except H at 2/27. A small 3×3 diagram in the corner is the better 3×3 analogue. Status, filters, practice, starring, hiding, editing, and tips work the same way as OLL. There is no case-number pill and no diagram rotate.

The group chip for the section currently on screen is highlighted. It moves on as soon as the last card of the current group leaves the top of the page, so the gap between groups does not leave the highlight behind.

## Backup

**Export** lets you choose the file name (default `all-data.json`; Chromium browsers open a Save dialog, others ask with a prompt). **Import** reads a JSON backup back. The file is a full snapshot:

- every OLL case: status, favourite algorithm, hidden algorithms, custom algorithms, tips, and order
- every F2L change: edited algorithms, the favourite, hidden algorithms, and a Using status
- every PLL change: Not learned / Learning / Learned, the favourite, hidden and removed algorithms, any algorithm you edited or added, and case edits (probability, recognition, setup, initial rotation)
- every 2x2 OLL change: status, the favourite, hidden and removed algorithms, edited algorithms, tips, and order
- settings: Easy inserts, practice shuffle, the practice status and group ticks, PLL practice choices, whether PLL arrows are shown, and 2x2 OLL practice choices

A F2L case you have only marked Using is stored as `{ "status": "green" }`. Consider is the default, so it is left out. Editing an algorithm stores that case’s algorithms; the status is stored with them.

A PLL case you have only marked Learning or Learned is stored as `{ "status": "orange" }` or `{ "status": "green" }`. Not learned is the default, so it is left out. Editing an algorithm stores that change with the case. The same `pll` block is written into the export JSON alongside OLL and F2L.

Older exports still import. A file with no `f2l` block leaves F2L as it is. A file with no `pll` block leaves PLL as it is. A file with no `oll2` block leaves 2x2 OLL as it is. A file with no `settings` block leaves the current settings as they are.

```json
{
  "version": 6,
  "updatedAt": null,
  "groups": [],
  "cases": [],
  "f2l": {},
  "pll": {},
  "settings": {
    "showInserts": false,
    "practiceShuffle": true,
    "practiceStatuses": [],
    "practiceGroups": [],
    "pllPracticeShuffle": true,
    "pllPracticeStatuses": [],
    "pllPracticeGroups": []
  }
}
```

The same browser also keeps three local stores, so a reopen restores the page before you import anything:

| Store | What it keeps |
| --- | --- |
| `oll-all-data-v3` | OLL cases |
| `f2l-data-v1` | F2L edits and Using status |
| `pll-data-v1` | PLL edits and Learning / Learned status (included in Export JSON as `pll`) |
| `gabis-trainer-prefs` | Practice shuffle and practice ticks for OLL and PLL |

Easy inserts live with the F2L store and are included in the export settings.

## Files

| File | Role |
| --- | --- |
| `index.html` | The page: markup, OLL/F2L/PLL JSON sources, and scripts |
| `styles.css` | Layout, type, and colors |
| `svg-cache/f2l/*.svg` | The 77 F2L diagrams. OLL and PLL diagrams are drawn inside the page |
| `favicon.svg`, `apple-touch-icon.png` | Icons |
| `package.json` | `npm start` and `npm run open` |
| `phone-offline/` | The same trainer with fonts and icons included, so a phone can open it with no internet |

Fonts and icons on this page load from the network (Roboto Slab and Font Awesome). The cube cases do not. `phone-offline/` uses copies of those fonts, and it includes 2x2 OLL.

Do not add a generator that writes `index.html`. Change the page itself.
