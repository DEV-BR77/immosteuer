# Git-Änderungshistorie

Generiert aus den vorhandenen Git-Referenzen. Ein Push-Zeitpunkt ist nicht in einem normalen Commit gespeichert; Push-/PR-Ereignisse stehen in GitHub Actions.

## Branches / Release-Tags / Referenzen

```text
feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
main af93247 Handle misheard query prefix, unknown addresses and pending responses (0.2.6)
release/0.3.0 2c368c8 Plan secure tenant and landlord master data, batch documents and bank reconciliation
origin/feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
origin/main a25f1b3 Refresh generated Git branch and merge history
v0.1.0 20551b3 ImmoSteuer 0.1.0 - initial prototype
v0.2.0 d913c9b ImmoSteuer 0.2.0 - local Ollama, voice and documents
v0.2.1 96306ff ImmoSteuer 0.2.1 - OCR download fix
v0.2.2 aa9bfd0 ImmoSteuer 0.2.2 - startup diagnostics
v0.2.3 3a49875 ImmoSteuer 0.2.3 - Whisper compatibility
v0.2.4 d2744cf ImmoSteuer 0.2.4 - natural speech and targeted answers
v0.2.5 7d988f5 ImmoSteuer 0.2.5 - grouped data queries
v0.2.6 c4465a6 ImmoSteuer 0.2.6 - address recognition and response status
```

## Commits und Merges

### `2c368c8` · 2026-12-27 — Plan secure tenant and landlord master data, batch documents and bank reconciliation

Referenzen: `release/0.3.0`

### `95e4c6b` · 2026-12-27 — Unify assistant composer and add optional global quick dialog

### `af93247` · 2026-12-27 — Handle misheard query prefix, unknown addresses and pending responses (0.2.6)

Referenzen: `HEAD -> main, tag: v0.2.6`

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

Referenzen: `origin/main`

### `caee171` · 2026-12-27 — Merge local AI and document workflow release 0.2.0

Merge-Parents: `4306523 1df27f3`

Referenzen: `tag: v0.2.0`

Merge tested prototype features, installation tooling and documentation. Full target-machine acceptance testing remains open.

### `1df27f3` · 2026-12-27 — Add local AI, voice model manager and document workflows

Referenzen: `origin/feature/local-ollama, feature/local-ollama`

Implement Ollama with local retrieval and SQLite, faster-whisper/Piper model downloads and hardware settings, document-to-booking links, CSV import, rental drafts and compact archive/object UI. Add blue-gray themes, one-click Windows installer, user handbook, changelog and automated tests.

### `4306523` · 2026-12-27 — Build ImmoSteuer tax analysis prototype with 2027 planning

Referenzen: `tag: v0.1.0`

