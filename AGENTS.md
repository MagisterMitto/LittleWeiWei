# Notes for AI coding assistants (LittleWeiWei)

**LittleWeiWei** is a static, ad-free family hub of toddler learning games and growing-up stories. Every app lives in its own subfolder under `littleweiwei-site/` with no build step.

## Folder Structure
- `index.html` — Main **LittleWeiWei** landing page linking to each app.
- `littleweiwei-logo.jpg` — Official LittleWeiWei mascot/logo (used in the navbar, hero, and as favicon across all pages).
- `littlewords/` — **Little Words** multi-language word game (see `littlewords/AGENTS.md` for its rules).
- `_subpage-template.html` — Starter template for new sub-apps (e.g. `littlemath/`, `story/`), already wired with the `🏠 LittleWeiWei` back button (`href="../"`) and `../littleweiwei-logo.jpg` favicon.
- `Play LittleWeiWei.bat` + `serve.mjs` — Local preview launcher (`http://localhost:3001`). Do not upload these two files to GitHub.

## Design System & Rules
1. **Color palette (`:root`):**
   - Main: `--snorlax-blue: #2E90D9`, `--snorlax-blue-hover: #2273B0`, `--snorlax-cream: #FBF0D9`
   - UI & Text: `--surface-light: #FFFDF7`, `--text-dark: #2C3E50` (keep text high-contrast, never faint grey)
   - Pastel accents: `--tile-blue: #D9ECFB`, `--tile-peach: #FDE3C8`, `--tile-mint: #D8F3E5`, `--tile-pink: #FCE1E4`
2. **Relative paths only:** Always use `./<app>/` from the root and `../` from sub-apps so the site works identically on `localhost`, GitHub Pages (`.../LittleWeiWei/`), and `littleweiwei.com`.
3. **Every sub-app must have a Home button:** Include a `🏠 Home` / `🏠 LittleWeiWei` link (`href="../"`) back to the main page.
4. **Mobile-friendly:** Must work cleanly at phone width (`375px`–`393px`) and iPad mini (`744px`–`768px`) with no horizontal scroll.
5. **Keep it simple & family-friendly:** No ads, no external tracking, and clear UI for both parents and toddlers.
