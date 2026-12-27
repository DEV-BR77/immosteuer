# Git-Änderungshistorie

Generiert aus den vorhandenen Git-Referenzen. Ein Push-Zeitpunkt ist nicht in einem normalen Commit gespeichert; Push-/PR-Ereignisse stehen in GitHub Actions.

Snapshot auf Basis von HEAD `c25620d` (vor dem Speichern dieser Datei).

## Branches / Release-Tags / Referenzen

```text
claude/project-thread-ysyi3t c25620d Rewrite README and change log for users, move technical notes
feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
main 2a80433 Compact model settings into collapsible groups
release/0.3.0 2903012 Merge branch 'main' into release/0.3.0
release/0.4.0 b8d2f77 Merge pull request #3 from DEV-BR77/claude/project-thread-ysyi3t
origin c25620d Rewrite README and change log for users, move technical notes
v0.1.0 4306523 ImmoSteuer 0.1.0 - initial prototype
v0.2.0 caee171 ImmoSteuer 0.2.0 - local Ollama, voice and documents
v0.2.1 12818db ImmoSteuer 0.2.1 - OCR download fix
v0.2.10 fd24e7a Automatic tax analysis and opt-in official source monitoring
v0.2.2 f6e40bc ImmoSteuer 0.2.2 - startup diagnostics
v0.2.3 bfe2c63 ImmoSteuer 0.2.3 - Whisper compatibility
v0.2.4 430e845 ImmoSteuer 0.2.4 - natural speech and targeted answers
v0.2.5 cfb9c71 ImmoSteuer 0.2.5 - grouped data queries
v0.2.6 af93247 ImmoSteuer 0.2.6 - address recognition and response status
v0.2.7 9045ae2 ImmoSteuer 0.2.7 - vendor invoice extraction and supplier expense statistics
v0.2.8 b748196 ImmoSteuer 0.2.8 - optional supplier and CSV roundtrip
v0.2.9 52d8961 Demo portfolio, vehicle cost model, initial reset and import template
```

## Commits und Merges

### `c25620d` · 2026-12-27 — Rewrite README and change log for users, move technical notes

Referenzen: `HEAD -> claude/project-thread-ysyi3t, origin/claude/project-thread-ysyi3t, origin/HEAD`


### `705f943` · 2026-12-27 — Run Ollama in the background and answer more questions from the bookings

- Start Ollama without a window when it is missing, repeat a question that was cut off
- Load the model when the assistant opens and keep it for 15 minutes
- Show the true state of the local AI and a running clock while it works
- Answer past-tense, calendar year and category questions without the model
- Check this on a real Windows runner after a fresh installation


### `4f68d73` · 2026-12-27 — Separate demo and own data, guide the first start

- Start with tiles: demo or own data, then the kind of use
- Keep demo and own data in separate stores with a switch at the top; the demo can be deleted or reset
- Guided setup by hand or with the Excel template, import also into an existing portfolio
- Stay unlocked across a page reload: wrapped key in server memory, its secret only in the browser tab
- Move example data out of an existing vault on request


### `b8d2f77` · 2026-12-27 — Merge pull request #3 from DEV-BR77/claude/project-thread-ysyi3t

Merge-Parents: `39a6a84 10f06f2`

Referenzen: `release/0.4.0`

Einstieg und Menü

### `10f06f2` · 2026-12-27 — Name the New Folder button and test the start with a virtual environment


### `ae623db` · 2026-12-27 — Add stop.cmd and keep two servers from sharing a port on Windows


### `5167efb` · 2026-12-27 — Test start, replacement and installation on a real Windows runner


### `a6e8a50` · 2026-12-27 — Show the version and warn when the running server is outdated


### `4e15078` · 2026-12-27 — Replace a stale server on start and stop it with the start window

Closing the start window left the hidden server running, so an update
served new pages from an old server without the new endpoints.


### `cc282c8` · 2026-12-27 — Choose the backup folder in the system dialog and explain the record button

- Open the operating system's folder dialog, which can also create a folder
- Keep the record button clickable and say why recording is not possible
- Note demo/real switch and guided start with Excel import as next steps


### `a35e601` · 2026-12-27 — Keep master data reachable without houses


### `8dbe596` · 2026-12-27 — Add audience selection, six-item menu and assistant side panel

- Ask on first unlock what applies; hide unrelated pages without data
- Group the pages into six menu items with sub-pages
- Open the assistant as a side panel with page context
- Show next tasks on the start page and the top three tax checks first


### `3300653` · 2026-12-27 — Record receipt recognition findings from the Windows test


### `39a6a84` · 2026-12-27 — Merge pull request #2 from DEV-BR77/claude/project-thread-ysyi3t

Merge-Parents: `d3dcefb 26607be`

Fundament: Tresor in lokaler Datenbank, feste Kategorien, aufgeteilte Oberfläche

### `26607be` · 2026-12-27 — Record the requirement for automatic receipt recognition


### `b463617` · 2026-12-27 — Note receipt handling in the booking dialog for the final review


### `ac76cec` · 2026-12-27 — Build backups from a single vault revision


### `2fdbdb3` · 2026-12-27 — Merge remote-tracking branch 'origin/release/0.4.0' into claude/project-thread-ysyi3t

Merge-Parents: `df8da1f d3dcefb`

### `d3dcefb` · 2026-12-27 — Merge pull request #1 from DEV-BR77/claude/project-thread-ysyi3t

Merge-Parents: `ef9ecb0 f56ac88`

Fehler aus der Codeprüfung beheben

### `df8da1f` · 2026-12-27 — Split the interface into topic files and add fixed booking categories


### `3d18f96` · 2026-12-27 — Store the encrypted vault in SQLite on the local server


### `f56ac88` · 2026-12-27 — Correct amounts, duplicate handling, tax defaults and backup limits

Read German thousands separators, reject ambiguous amounts and negative
income, list repeated payments in CSV imports, keep vehicle repairs out of
building repairs, share one default tax rate, correct Minijob rates for
2024/2025, allow backups up to 250 MB and offer to move or delete the old
unencrypted browser data.


### `ef9ecb0` · 2026-12-27 — Merge branch 'release/0.3.0' into release/0.4.0

Merge-Parents: `8b12f6d 2903012`

### `2903012` · 2026-12-27 — Merge branch 'main' into release/0.3.0

Merge-Parents: `af428a8 2a80433`

Referenzen: `release/0.3.0`

# Conflicts:
#	CHANGELOG.md
#	dist/app.js
#	docs/HANDBUCH.md
#	tests/ui-test.cjs

### `2a80433` · 2026-12-27 — Compact model settings into collapsible groups

Referenzen: `main`

### `84cb12c` · 2026-12-27 — Refresh documentation and Git history snapshot after shared-core development

### `8b12f6d` · 2026-12-27 — Merge branch 'release/0.3.0' into release/0.4.0

Merge-Parents: `158870f af428a8`

# Conflicts:
#	dist/app.js
#	docs/HANDBUCH.md
#	docs/NEXT-STEPS.md
#	tests/ui-test.cjs

### `af428a8` · 2026-12-27 — Archive legal evidence and compare confirmed tax assessments

### `158870f` · 2026-12-27 — Merge shared formula and personal optimization into encrypted vault development

Merge-Parents: `b3cea66 8976ef2`

### `8976ef2` · 2026-12-27 — Merge updated project overview and shared core documentation

Merge-Parents: `20ed03c 74aab45`

### `74aab45` · 2026-12-27 — Refocus project README on ongoing tax optimization and separate demo data

### `20ed03c` · 2026-12-27 — Unify review formulas and add personal deduction optimization with stale-evidence checks

### `b3cea66` · 2026-12-27 — Track shared engine migration as binding scope

### `d8c3120` · 2026-12-27 — Merge branch 'release/0.3.0' into release/0.4.0

Merge-Parents: `93aa083 32e855d`

### `32e855d` · 2026-12-27 — Serve the generated rule catalogue through the local static allowlist

### `93aa083` · 2026-12-27 — Merge branch 'release/0.3.0' into release/0.4.0

Merge-Parents: `51c2f7a 201d32d`

### `201d32d` · 2026-12-27 — Introduce shared tax calculation core with versioned tariff and scenario models

### `51c2f7a` · 2026-12-27 — Stage bank statement movements and explicitly match existing payments in 0.4

### `06a77d9` · 2026-12-27 — Clear assistant and document session data when locking vault

### `11242ef` · 2026-12-27 — Merge speech dictionary and employee tax backlog into 0.4

Merge-Parents: `086d139 9e97563`

### `9e97563` · 2026-12-27 — Record employee tax return as separate future scope

### `75f5355` · 2026-12-27 — Add explicit local speech correction dictionary and employee tax backlog

### `086d139` · 2026-12-27 — Merge assistant tools and semantic search into vault development

Merge-Parents: `95d167c aeeae6f`

### `aeeae6f` · 2026-12-27 — Merge branch 'main' into release/0.3.0

Merge-Parents: `f17b7b5 9de66d4`

### `9de66d4` · 2026-12-27 — Document official BMF, BFH and EStG reference portals

### `f17b7b5` · 2026-12-27 — Add local semantic retrieval and allowlisted Ollama tools for 0.3

### `95d167c` · 2026-12-27 — Merge automatic analysis and public legal monitor into encrypted vault development

Merge-Parents: `c0f5dc8 aee08f5`

# Conflicts:
#	dist/app.js
#	docs/NEXT-STEPS.md
#	server/app.py

### `aee08f5` · 2026-12-27 — Merge automatic analysis and public legal monitor into 0.3 development

Merge-Parents: `e673a8f fd24e7a`

# Conflicts:
#	CHANGELOG.md
#	dist/app.js
#	dist/style.css

### `fd24e7a` · 2026-12-27 — Automate tax reviews and monitor official legal sources (0.2.10)

Referenzen: `tag: v0.2.10`

### `c0f5dc8` · 2026-12-27 — Develop XLSX intake, master records and encrypted vault with backup (0.4 WIP)

### `e673a8f` · 2026-12-27 — Merge stable 0.2.9 demo and vehicle improvements into release/0.3.0

Merge-Parents: `df51d73 52d8961`

# Conflicts:
#	CHANGELOG.md
#	dist/app.js

### `52d8961` · 2026-12-27 — Add demo expenses, vehicle management and tax recommendation overview (0.2.9)

Referenzen: `tag: v0.2.9`

### `df51d73` · 2026-12-27 — Plan item-level historical supplier price comparisons

### `b56fe51` · 2026-12-27 — Merge supplier CSV correction into release development

Merge-Parents: `1bcf986 b748196`

# Conflicts:
#	CHANGELOG.md
#	dist/app.js

### `b748196` · 2026-12-27 — Keep supplier optional and preserve it on CSV import (0.2.8)

Referenzen: `tag: v0.2.8`

### `1bcf986` · 2026-12-27 — Merge invoice recognition hotfix 0.2.7 into release development

Merge-Parents: `2048587 9045ae2`

# Conflicts:
#	CHANGELOG.md
#	dist/app.js
#	tests/ui-test.cjs

### `9045ae2` · 2026-12-27 — Recognize HORNBACH and GLOBUS invoices and summarize supplier expenses (0.2.7)

Referenzen: `tag: v0.2.7`

### `2048587` · 2026-12-27 — Merge stable history documentation into release 0.3.0 development

Merge-Parents: `ecb51fd 874ef21`

### `874ef21` · 2026-12-27 — Record tag targets and snapshot reference for Git audit trail

### `ecb51fd` · 2026-12-27 — Plan secure tenant and landlord master data, batch documents and bank reconciliation

### `94d52e5` · 2026-12-27 — Unify assistant composer and add optional global quick dialog

### `50a78d5` · 2026-12-27 — Document branch strategy and refresh release-tagged Git history

### `af93247` · 2026-12-27 — Handle misheard query prefix, unknown addresses and pending responses (0.2.6)

Referenzen: `tag: v0.2.6`

### `cfb9c71` · 2026-12-27 — Group local income questions by property and unit (0.2.5)

Referenzen: `tag: v0.2.5`

### `430e845` · 2026-12-27 — Natural speech amounts and pauses; targeted data responses (0.2.4)

Referenzen: `tag: v0.2.4`

### `f46ee6e` · 2026-12-27 — Filter marked model thinking from displayed answers

### `bfe2c63` · 2026-12-27 — Pin compatible PyAV for offline Whisper transcription

Referenzen: `tag: v0.2.3`

### `f6e40bc` · 2026-12-27 — Detect running Ollama before checking executable path

Referenzen: `tag: v0.2.2`

### `462a068` · 2026-12-27 — Expose startup diagnostics and allow persisting an alternate port

### `12818db` · 2026-12-27 — Document 0.2.1 installer hotfix

Referenzen: `tag: v0.2.1`

### `7df4e5b` · 2026-12-27 — Fix OCR language downloads and resume installer (0.2.1)

### `a25f1b3` · 2026-12-27 — Refresh generated Git branch and merge history

### `caee171` · 2026-12-27 — Merge local AI and document workflow release 0.2.0

Merge-Parents: `4306523 1df27f3`

Referenzen: `tag: v0.2.0`

Merge tested prototype features, installation tooling and documentation. Full target-machine acceptance testing remains open.

### `1df27f3` · 2026-12-27 — Add local AI, voice model manager and document workflows

Referenzen: `feature/local-ollama`

Implement Ollama with local retrieval and SQLite, faster-whisper/Piper model downloads and hardware settings, document-to-booking links, CSV import, rental drafts and compact archive/object UI. Add blue-gray themes, one-click Windows installer, user handbook, changelog and automated tests.

### `4306523` · 2026-12-27 — Build ImmoSteuer tax analysis prototype with 2027 planning

Referenzen: `tag: v0.1.0`

