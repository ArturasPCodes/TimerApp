# Goodtime

A lightweight activity timer that saves sessions in the browser's local storage. It has no backend, build step, or external runtime dependencies.

## Run locally

Open `index.html` in a browser, or serve this folder with a static file server (for example, the VS Code Live Server extension).

## Project structure

```text
timer/
├── index.html       # App entry point
├── .github/
│   └── workflows/
│       └── pages.yml # Deploys to GitHub Pages on pushes to master
├── src/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       └── app.js
└── README.md
```

Session data stays in the browser profile where the app is used. It is not synced or backed up to a server.

## Deploy with GitHub Pages

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages** and set the publishing source to **GitHub Actions**.
3. Push to `master`, or run **Deploy static site to GitHub Pages** from the **Actions** tab.
4. Once the workflow succeeds, open the site URL shown in the workflow run or in **Settings → Pages**.
