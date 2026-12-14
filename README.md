# RJF://Portfolio

Personal portfolio website for **Ralp James Philip Fuentes** — BSEMC, 2nd Year,
State University of Northern Negros. Built with HTML and CSS, with a small
JavaScript layer for the Matrix rain, the terminal boot intro, and scroll reveals.

## Files

```
fuentes-portfolio/
├── index.html          Entry page (all portfolio sections)
├── styles.css          Matrix theme, layout, responsive rules
├── editor.css          Styles for the in-page editor (?edit=1)
├── editor.js           In-page editor: edit, add/remove, save, download
├── script.js           Boot terminal, rain canvas, reveals
├── robots.txt
└── assets/
    ├── placeholder.svg
    ├── projects/
    │   ├── neon-runner.svg
    │   └── campus-event-tracker.svg
    └── works/
        ├── first-light.svg
        ├── walk-cycle.svg
        └── neon-dreams.svg
```

All artwork in `assets/` is original SVG made for this site, so there are no
third-party image credits to add. Fonts are loaded from Google Fonts:
**Orbitron** and **Share Tech Mono** (SIL Open Font License).

## Preview locally

Open `index.html` directly in a browser, or serve the folder:

```powershell
cd C:\xampp\htdocs\fuentes-portfolio
php -S localhost:8000
```

Then visit <http://localhost:8000>.

If your computer has **reduced motion** enabled, the Matrix rain and boot intro
are skipped for accessibility. Add `?fx=1` to the address to force them:

```
index.html?fx=1
```

The footer also shows an "enable Matrix effects" link when reduced motion is on.

## Edit the portfolio in the browser

The site has a built-in editor, so you do not have to touch the HTML by hand.
Open the page with `?edit=1` added to the address:

```
index.html?edit=1
```

A toolbar appears at the bottom of the page:

| Button | What it does |
| --- | --- |
| **Save** | Stores your changes as a draft in *this browser* only. |
| **Download HTML** | Downloads a finished `index.html` with the edits baked in — this is the file you publish. |
| **Reset** | Deletes the saved draft and reloads the original page. |
| **Exit** | Leaves edit mode. Saved drafts still show on this device. |

While editing:

- **Click any highlighted text** to change it. Press `Esc` to stop editing a field.
- **+ Add project / + Add work / + Add skill / + Add paragraph** add new cards or text.
- **×** deletes a card (you are asked to confirm).
- **+ tag** adds another tag to a skill.
- **Change image** opens a file picker. Large photos are resized automatically to
  1200 px wide and saved as JPEG. SVG and GIF files are kept as-is.
- **Link** on a contact row asks for a URL (`https://…` or `mailto:…`) and turns
  the row into a clickable link. Leave it blank to go back to "Coming soon".

`Ctrl + S` (or `Cmd + S`) also saves the draft.

### Saving vs. publishing

- **Save** only affects the browser you are using. Your published site does not
  change until you replace its `index.html`.
- **Download HTML** gives you a clean copy with the editor controls removed and
  the boot intro restored. Open the downloaded file to check it, then upload it
  to your repository, replacing the old `index.html`.
- A downloaded file is marked so that drafts saved in a browser never override
  the content you published.
- The editor files (`editor.css`, `editor.js`) can stay online — the editor only
  activates with `?edit=1`, so visitors see the normal page.

## What to replace before submitting

The two projects and three creative works are **editable drafts** written around
the skills actually listed (2D animation in FlipaClip, Godot, PHP/MySQL). Replace
the text with your real details, and swap the SVG mockups for real screenshots.
The easiest way is the in-page editor above; the notes below are for hand-editing.

- **Contact** — the GitHub card already links to
  <https://github.com/ralpyyy>. The email card still says "Coming soon"; use the
  **Link** button in edit mode, or edit the `#contact` section of `index.html`
  when it's ready.
- **Projects** — edit the two `<article class="panel project">` blocks.
- **Creative works** — edit the three `<article class="panel work">` blocks.
- **About / Skills** — edit the text in the `#about` and `#skills` sections.
- **Images** — use **Change image** in edit mode, or put real screenshots in
  `assets/projects/` and `assets/works/` and update the `src` and `alt` text.
  Keep images reasonably sized (under ~500 KB each) and use JPG or WebP for
  screenshots.
- **Year** — the footer year updates automatically.

Do not publish a home address, student number, phone number, passwords, or API
keys on this site.

## Publish through GitHub Pages

The target addresses for this project are:

- Site: <https://ralpyyy.github.io>
- Repository: <https://github.com/ralpyyy/ralpyyy.github.io>

1. Create or sign in to a GitHub account.
2. Create a **public** repository named `ralpyyy.github.io` (it must match the
   username exactly).
3. Upload `index.html`, `styles.css`, `editor.css`, `editor.js`, `script.js`,
   `robots.txt`, and the `assets` folder. Keep `index.html` at the top level.
   (If you used **Download HTML**, upload that file as `index.html`.)
4. Open the repository's **Settings → Pages**.
5. Under "Build and deployment", choose **Deploy from a branch**.
6. Select the `main` branch and the `/(root)` folder, then **Save**.
7. Wait for deployment, then open <https://ralpyyy.github.io>.

## Submission checklist

- GitHub Pages URL
- Repository URL
- One desktop screenshot
- One mobile screenshot
- ZIP archive named `lastname-firstname-portfolio.zip`
