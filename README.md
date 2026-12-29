# Pairwise Test Designer

**[Try it in your browser →](https://shahriariqbal.com/pairwise-test-designer/)** — no installation or account required.

Build constrained pairwise test suites, then check their coverage against **feasible** interactions—not an unconstrained cross-product.

![Generated train-ticket suite with coverage diagnostics](assets/desktop.png)

## What it does

- Edit parameter names and categorical domains; add or remove dimensions.
- Express `notEqual` and `forbid` rules as declarative JSON. No executable expressions.
- Generate a deterministic greedy suite and independently recount its pair coverage.
- Import CSV to find invalid rows and missing feasible pairs; export the complete suite.

The included six-parameter train-ticket example has **2,400 raw assignments, 1,600 valid candidates, and 210 feasible pairs**. The current deterministic ordering generates **26 cases**, covering all 210 pairs with zero invalid rows.

## Run locally

The same steps work in **Windows PowerShell** and a **Linux shell**. Install Node.js 22 or newer first. There are no production dependencies or build steps.

1. Clone the repository and enter its folder:
   ```sh
   git clone https://github.com/shahriariqbal/pairwise-test-designer.git
   cd pairwise-test-designer
   ```
2. Install the locked package metadata and start the loopback server:
   ```sh
   npm ci
   npm start
   ```
   In Bash or PowerShell 7, the equivalent one-liner is `npm ci && npm start`.
3. Open **http://127.0.0.1:4173/** in a browser. Select **Generate suite**, or edit the model first. Expand **Declarative constraints** to edit rules.
4. In a second terminal in the same folder, run the tests:
   ```sh
   npm test
   ```
5. Stop the server with **Ctrl+C** in its original terminal.

If the port is occupied, use `npm start -- --port 4174`, then open the printed URL.

## How coverage works

```mermaid
flowchart LR
    UI[Editable model] --> V[Validate & bound space]
    V --> E[Enumerate valid full assignments]
    E --> G[Greedy pair selection]
    G --> C[Independent coverage recount]
    E --> C
    CSV[Imported CSV] --> C
    C --> O[Matrix · diagnostics · CSV export]
```

A pair belongs to the denominator only when at least one complete valid assignment contains it. The generator repeatedly chooses the candidate covering the most uncovered pairs; ties follow parameter/domain enumeration order. The verifier derives feasibility from full assignments and recounts coverage without trusting generator counters. Tests also use a separate brute-force oracle for small models, including pairs blocked only by higher-order constraints.

Example rules:

```json
[
  {"type": "notEqual", "left": "Departure", "right": "Arrival"},
  {"type": "forbid", "when": {"TicketType": "Child", "SeatPreference": "No preference"}}
]
```

`forbid` excludes rows matching **all** entries in `when`. Names and values are exact, case-sensitive strings. Renaming a parameter requires updating any rule references. Duplicate names/values, bad references, contradictions and oversized spaces are rejected.

## CSV behavior

- Standard comma-separated UTF-8 input supports quoted commas, escaped quotes, CRLF and embedded newlines. An optional UTF-8 BOM is accepted.
- Raw headers must exactly match parameter order. Missing/extra columns, malformed quotes and unknown values reject the file with a diagnostic. Constraint-invalid rows remain visible but contribute **no coverage**.
- **Every exported field, including headers, gets a leading apostrophe and is quoted** to make spreadsheet formula-like content text. Original apostrophes are preserved behind this prefix. The importer detects encoded headers and removes exactly one prefix from every cell, so untouched exports round-trip. Spreadsheet re-saving may change these text prefixes; use raw model headers and exact domain strings for external files.
- Exports include **all** loaded rows, even invalid ones. The matrix previews at most 200 rows; diagnostics and exports use the full suite.

## Scope

This is a static ES-module app: no backend, account, CDN, telemetry or network upload. Node only serves local files. Models and suites stay in browser memory and disappear on reload. Relative asset paths support hosting at a repository subpath, including `/pairwise-test-designer/`.

Limits: 2–10 parameters, 1–12 values each, 40 rules, 50,000 raw assignments, 50,000 suite rows, and a 2 MB CSV file. Enumeration and generation run on the browser main thread; large accepted models may briefly pause the UI. Pairwise coverage is not exhaustive testing, and greedy selection does **not** guarantee a minimum-size suite or replace a solver for large models.

The preset is an independently specified categorical teaching model inspired by combinatorial-testing coursework. Its constraints are **course modelling choices, not railway policy**. No original generated suite or course reports are bundled. The interface uses a restrained, Linear-inspired dark palette with system fonts; it includes no third-party UI assets.

Tests use Node's built-in runner. The included CI workflow runs them on Linux and Windows with Node 22 and 24; hosting deployment is intentionally separate.
