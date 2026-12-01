# Leaf

Leaf is a quiet, offline-first desktop workspace for hierarchical work. Every item is a node:
parents hold children, and only atomic leaves can be completed. Parent completion is derived from
the leaves beneath them, so progress always reflects real work.

Built with Electron, React, TypeScript, and Tailwind CSS. No account, server, or network connection
is required.

## Features

- **Focused workspace** — breadcrumbs, back navigation, node details, drag reordering, move, edit,
  delete, and nested child creation.
- **Inbox** — capture tasks and ideas without deciding where they belong, then organize them into any
  node later. Inbox items keep their notes, completion state, and time history when moved.
- **Interactive graph** — the same hierarchy drawn with straight edges, red-to-green completion
  colors, pan, zoom, fit, and a clickable side inspector.
- **Notes** — a lightweight rich-text editor with headings, lists, quotes, and inline code.
- **Focus timers** — one stopwatch or countdown at a time, paused/resumed, persisted across restarts,
  with direct and aggregated descendant time.
- **Stats** — focus today, completed today, last seven days, top-level progress, a 14-day activity
  chart, and quiet motivational feedback.
- **Focus heatmap** — a full-year, GitHub-style grid of daily focus time with five intensity
  levels, month and weekday labels, year navigation, day details, and light/dark + RTL support.
- **Bilingual UI** — English (LTR) and Arabic (RTL), with independent bundled fonts and sizes.
- **Local JSON storage** — atomic saves, automatic rolling backups, corruption recovery, and
  replace-style import/export with a pre-import backup.

## Development

Requires Node.js 20 or newer.

```bash
npm install
npm run dev        # run the Electron app with hot reload
npm run typecheck  # TypeScript checks for main, preload, and renderer
npm run build      # typecheck and build into out/
npm run smoke      # end-to-end Playwright smoke test
npm run dist       # package a Windows installer into release/
```

The smoke test uses an isolated `LEAF_USER_DATA` directory, creates nodes, records time, edits notes,
completes a leaf, switches themes and languages, opens the graph, and checks the persisted JSON.
Screenshots are written to `smoke-out/`.

## Data

By default, data lives at:

```
%APPDATA%\Leaf\leaf-data.json
```

A rolling backup is kept at `leaf-data.backup.json`, and pre-import snapshots are written to
`backups/`. Set the `LEAF_USER_DATA` environment variable to use a different directory.

## Project layout

```
src/main/       Electron main process, storage, import/export, IPC guards
src/preload/    Typed window.leaf bridge and initial appearance
src/shared/     Types, defaults, validation, IPC channels, font stacks
src/renderer/   React interface, store, graph, timers, stats, and styles
scripts/        End-to-end smoke test
```
