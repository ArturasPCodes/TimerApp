# Goodtime

A lightweight activity timer that saves sessions in the browser's local storage. It has no backend, build step, or external runtime dependencies.

## Run locally

Open `index.html` in a browser, or serve this folder with a static file server (for example, the VS Code Live Server extension).

## Project structure

```text
timer/
├── index.html       # App entry point
├── src/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       └── app.js
└── README.md
```

Session data stays in the browser profile where the app is used. It is not synced or backed up to a server.
