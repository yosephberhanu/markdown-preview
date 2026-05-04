# Markdown Preview

A small **Electron** desktop app for editing **Markdown** with syntax highlighting, a rendered preview, and an optional split view. Built with **TypeScript**.

![Screenshot](screenshot.png)

## Requirements

- [Node.js](https://nodejs.org/) 20 or newer (LTS recommended)
- npm

## Scripts

| Command | Description |
| --- | --- |
| `npm install` | Install dependencies |
| `npm run build` | Compile main/preload, bundle the renderer, copy static assets |
| `npm start` | Build then launch the app |
| `npm run typecheck` | Type-check without emitting files |
| `npm run dist` | Build then produce installers via electron-builder (output in `release/`) |

## Development

After cloning:

```bash
npm install
npm start
```

Source layout:

- `src/main.ts` — Electron main process
- `src/preload.ts` — Preload script
- `src/app/renderer.ts` — Bundled UI (CodeMirror, marked, DOMPurify)
- `src/public/` — HTML and CSS copied into `dist/public/`
- `build/icon.png` — App icon (also copied to `dist/` for runtime)

## Packaging

```bash
npm run dist
```

Artifacts are written under `release/` (for example `.dmg` on macOS). Ensure `build/icon.png` exists before packaging.

## License

This project is licensed under the [MIT License](LICENSE). You may use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the software under those terms.

Third-party libraries (Electron, CodeMirror, marked, DOMPurify, etc.) remain under their respective licenses.
