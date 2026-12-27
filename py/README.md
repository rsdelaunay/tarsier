# Tarsier engine on the phone

The phone grades a company with the same Python code as the PC, run in the browser with Pyodide.

- `pyodide/` – Pyodide 314.0.8 runtime (Python 3.14 in WebAssembly), Mozilla Public License 2.0.
- `wheels/` – openpyxl 3.1.5 and et_xmlfile 2.0.0 (MIT), used by the engine.
- `engine.zip` – the PC's `engine` folder (no GUI files, no publish code, no config, no tokens).
  Entry point: `engine/phone_engine.py` → `grade(ticker, facts_json, submissions_json, price, time)`.

When the engine changes on the PC, rebuild `engine.zip` and update it here through a pull request,
so the phone and the PC keep giving the same grade.

Since Dec 2026 the zip also carries `zones.py` (the monthly DCA zones and position building), `listing.py`
(the company's currency and the ticker you trade) and `market.py` (exchange rates).

Rebuilt on 27 Dec 2026 from the PC's v198: every module the grading, the projections and the entry page import (sector
rules, one-offs, economy, segments). Left out: windows (`gui*`), publishing, `private.py`, the broker's transactions and Today.
The economy's readings do not travel in the zip: each company's history in `data.json` carries the ones its projection uses.

The app itself: `index.html` (first pages and helpers), `pages.js` and `pages.css` (Today, Most Wanted, Calendar, More, the line
beside the ticker, the projection with three inputs). `wanted.json` and `private.json` are locked with the passphrase.
