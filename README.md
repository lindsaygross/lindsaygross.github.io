# Lindsay Gross — Responsible AI Portfolio

Personal website for Lindsay Gross highlighting AI engineering, product work, and writing on responsible technology. Built with semantic HTML, modern CSS, and a little vanilla JavaScript so it can be deployed directly to GitHub Pages.

## Getting started locally

1. **Install dependencies:** None. Everything runs in the browser.
2. **Open the project:**
   ```bash
   cd LINDSAYGROSSWEBSITE
   ```
3. **Launch a local server** (recommended for smooth scrolling scripts):
   ```bash
   python3 -m http.server 4000
   ```
4. **Visit** `http://localhost:4000` in your browser. Hot reload is automatic when you refresh after editing files.

## Project structure

```
├── index.html       # Main page: hero, work, experience, writing, about, contact
├── about.html       # The longer About story
├── styles.css       # "Sticker book" design: Archivo type, light by default, one colour per project
├── script.js        # Theme toggle, coloured headline letters, typing pill, essay ribbon, stacking panels
├── assets/          # Portrait, resume, link-preview images
└── README.md
```

## Deploying to GitHub Pages

1. Commit all changes and push to the `main` (or `master`) branch.
2. In GitHub, open **Settings → Pages**.
3. Under **Source**, choose **Deploy from a branch**, then select the branch (e.g., `main`) and the `/root` folder.
4. Save. GitHub builds and serves `index.html` automatically. Updates appear after each push.

## Customization tips

- Colors and fonts are CSS variables at the top of `styles.css`; each project panel picks one of the palette colours with `--c`.
- The motion (drifting lights, tilting cards, stacking panels, the ticker) lives in `styles.css` and `script.js` and switches itself off for visitors who prefer reduced motion.
- Add a project by copying an `<article class="panel">` block (and a matching pill in `<nav class="pills">`), a job by copying a `<div class="entry">`, and an essay by copying an `<a class="piece">`.
