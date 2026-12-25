# Paradise Community Garden

The page shown at https://www.plantify.org/paradise-community-garden.html, published from this repository at https://plantifysociety.github.io/paradise/.

## Change text or photos

Open https://plantifysociety.github.io/paradise/admin/index.html and log in to Tina. Edit, then Save. The public page updates in a few minutes.

**Every save is public.** There is no draft step.

## What is here

- `content/page.json`: the page's words and photo names. Tina edits this file.
- `uploads/`: photos and the videos. Tina adds new photos here.
- `index.html`: the page's design. Words and photos in it are replaced by `content/page.json` when the page is published, so change those in Tina. The menu, footer and layout are edited here.
- `brand/plantify-org/`: header pictures and the Home video used by plantify.org itself (Home, Healthy Soil, Grow With Us, Newsletter). Not used on this page, but deleting them blanks those headers.
- `site/page.mjs`: which content goes where on the page.
- `tina/config.ts`: the fields the editor shows.
- `.github/workflows/publish.yml`: builds and publishes on every change to `main`.

If a photo named in the content is missing, nothing is published and the last good page stays up. Photos over 1 MB are resized when the page is published.

## One-time setup

1. In [Tina Cloud](https://app.tina.io), create a project for this repository, with `https://plantifysociety.github.io` as the site URL.
2. In this repository's Settings, under Secrets and variables, Actions, Variables, add `TINA_CLIENT_ID` with the project's Client ID.
3. In Settings, Pages, set Source to **GitHub Actions**.

Until step 3 is done, GitHub publishes `index.html` as it is and Tina edits do not show.

## Try it on a computer

`npm ci`, then `npm run dev`, then open http://localhost:4321/paradise/admin/index.html. Saves change the local files only.
