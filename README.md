# Hédonia Épicerie Fine

Site minimaliste pour **Hédonia** (Casablanca) — hero + catalogue 2026–2027 en scroll PDF.

Stack : **Astro 5** (SSG) · PDF.js · SEO / JSON-LD · prêt **Netlify** → domaine cible `hedonia.ma`.

## Dev

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Structure

- `/` — landing + `#catalogue` (PDF rendu page par page)
- `/collection-2027` → redirect 301 vers `/#catalogue` (Netlify)
- Assets : `public/images/cover.png`, `motif_background.png`, `public/catalogue/*.pdf`

## Netlify

Brancher ce repo GitHub ; `netlify.toml` définit build `npm run build` → `dist`.
