# Git-Änderungshistorie

Generiert aus den vorhandenen Git-Referenzen. Ein Push-Zeitpunkt ist nicht in einem normalen Commit gespeichert; Push-/PR-Ereignisse stehen in GitHub Actions.

## Branches / Referenzen

```text
feature/local-ollama 1df27f3 Add local AI, voice model manager and document workflows
* main                 caee171 [origin/main: ahead 2] Merge local AI and document workflow release 0.2.0
  remotes/origin/main  4306523 Build ImmoSteuer tax analysis prototype with 2027 planning
```

## Commits und Merges

### `caee171` · 2026-12-27 — Merge local AI and document workflow release 0.2.0

Referenzen: `HEAD -> main`

Merge tested prototype features, installation tooling and documentation. Full target-machine acceptance testing remains open.

### `1df27f3` · 2026-12-27 — Add local AI, voice model manager and document workflows

Referenzen: `feature/local-ollama`

Implement Ollama with local retrieval and SQLite, faster-whisper/Piper model downloads and hardware settings, document-to-booking links, CSV import, rental drafts and compact archive/object UI. Add blue-gray themes, one-click Windows installer, user handbook, changelog and automated tests.

### `4306523` · 2026-12-27 — Build ImmoSteuer tax analysis prototype with 2027 planning

Referenzen: `origin/main`

