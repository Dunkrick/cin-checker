# FileSure CIN & LLPIN Checker

A browser-based tool for checking and decoding Indian CINs (Corporate Identity Numbers) and LLPINs (Limited Liability Partnership Identification Numbers). Paste one number per line—straight from Excel, email, or a document—to check its format, see what each part means, and spot typos with exact character positions.

**Live demo:** https://dunkrick.github.io/cin-checker/

## How it works

- `data.js` — Holds the closed lists of `STATE_CODES` and `COMPANY_TYPES` copied from `RULES.md`.
- `parser.js` — Pure JavaScript module (no DOM code) exporting `checkList(text, currentYear)` to clean lines, identify types, validate fields, detect duplicates/warnings, and return six `parts` for every 21-character CIN.
- `ui.js` — Connects the page to `checkList()`, updates counts across all lines, handles the "Show only invalid" toggle and 200-row pagination, and renders collapsible `<details>` rows using `textContent` only (never `innerHTML`).

**Path from text box to result:**

1. `ui.js` reads the textarea and passes the text to `checkList()` in `parser.js` (also handles empty or blank-only input).
2. `parser.js` splits lines, strips invisible characters, skips blank lines, and rejects any line with a tab, comma, or semicolon between other text as multiple items on one line.
3. Each line is uppercased and cleaned (en/em dashes to hyphens, spaces removed, surrounding quotes and a trailing `,`, `;`, or `.` removed) without changing letters or digits.
4. Each cleaned line is identified in order: LLPIN (`AAA-...` or `AAA1234`), foreign company number (`F` + 5 digits, not checked), 21-character CIN, wrong-length line starting with `L`/`U` (length only), or `"Not a CIN or LLPIN"`.
5. CINs are checked part by part against `STATE_CODES`, `COMPANY_TYPES`, digit rules (flagging letter `O` in digit positions), and year (`1850` through the device's current year). Duplicates are flagged against earlier cleaned lines (`same as line N`), and `L` paired with `PTC`/`OPC` keeps `"Format valid"` with a warning.
6. `ui.js` renders counts (valid, invalid, not checked) for all lines, scrolls to the counts bar, keeps valid/not-checked rows collapsed, and opens invalid or warned rows automatically.

Full specification and sources live in [RULES.md](RULES.md) and [test-cases.md](test-cases.md).

## Run locally

Because `ui.js` uses ES modules (`type="module"`), serve the folder over HTTP instead of opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. No install or build step is needed.

To run the unit tests (requires Node.js; zero external packages):

```bash
node --test
```

## Limits

- **Format check only:** Checks structure and code lists, not whether a company actually exists, is active, or matches the name you expect.
- **Industry code is a number only:** Positions 2–6 of a CIN are validated as 5 digits and displayed without a sector description.
- **Some codes come from an unofficial source:** Official MoSPI documentation covers the structure and type codes, and the PIB press release confirms the February 2026 RoC offices and date (not the code letters). Additional state/ROC codes and newer type codes come from an unofficial source listed in `RULES.md`.
- **Foreign company numbers (`F` + 5 digits):** Recognized and marked as not checked.
- **Unknown codes are rejected:** State or company type codes outside the closed lists are marked invalid as `"not in our list"` instead of guessed.

## My decisions

1. There's no backend for this project, instead of a server and a database we use the browser itself as everything we decode is inside the number, and pasted lists stay in the browser.
2. We chose to go with Plain HTML, CSS, and JavaScript instead of React and TypeScript because this is a smaller app and this decision leaves me with just enough parts to explain.
3. We chose to say "Format valid" instead of "Valid Company" because we cannot know whether the company exists.
