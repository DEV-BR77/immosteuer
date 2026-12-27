# Git-Änderungshistorie

Generiert aus den vorhandenen Git-Referenzen. Ein Push-Zeitpunkt ist nicht in einem normalen Commit gespeichert; Push-/PR-Ereignisse stehen in GitHub Actions.

Snapshot auf Basis von HEAD `50a78d5` (vor dem Speichern dieser Datei).

## Branches / Release-Tags / Referenzen

```text
feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
main 50a78d5 Document branch strategy and refresh release-tagged Git history
release/0.3.0 ecb51fd Plan secure tenant and landlord master data, batch documents and bank reconciliation
origin/feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
origin/main a25f1b3 Refresh generated Git branch and merge history
v0.1.0 4306523 ImmoSteuer 0.1.0 - initial prototype
v0.2.0 caee171 ImmoSteuer 0.2.0 - local Ollama, voice and documents
v0.2.1 12818db ImmoSteuer 0.2.1 - OCR download fix
v0.2.2 f6e40bc ImmoSteuer 0.2.2 - startup diagnostics
v0.2.3 bfe2c63 ImmoSteuer 0.2.3 - Whisper compatibility
v0.2.4 430e845 ImmoSteuer 0.2.4 - natural speech and targeted answers
v0.2.5 cfb9c71 ImmoSteuer 0.2.5 - grouped data queries
v0.2.6 af93247 ImmoSteuer 0.2.6 - address recognition and response status
```

## Commits und Merges

### `ecb51fd` · 2026-12-27 — Plan secure tenant and landlord master data, batch documents and bank reconciliation

Referenzen: `release/0.3.0`

### `94d52e5` · 2026-12-27 — Unify assistant composer and add optional global quick dialog

### `50a78d5` · 2026-12-27 — Document branch strategy and refresh release-tagged Git history

Referenzen: `HEAD -> main`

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

