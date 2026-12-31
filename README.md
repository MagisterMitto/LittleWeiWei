# LittleWeiWei

A cozy, ad-free hub of learning games and stories for little ones and families.

## What is inside
- `index.html` — **LittleWeiWei** home page.
- `littleweiwei-logo.jpg` — Official LittleWeiWei logo & favicon.
- `littlewords/` — **Little Words 小小词语** (5-language toddler word game).
- `littlewriting/` — **Little Writing 小小写字** (Chinese, ABC, 123 & shapes tracing game).
- `littlemath/` — **Little Math 小小数学** (5 toddler math games for ages 2–5).
- `_subpage-template.html` — Starter template for future apps (`littlemath/`, `story/`, etc.).
- `Play LittleWeiWei.bat` — Double-click to preview the whole site locally at **http://localhost:3001**.

## Preview Locally
Double-click **`Play LittleWeiWei.bat`** in File Explorer (requires Node.js LTS).
*(Do not open `index.html` via `file://` if testing **Little Words**, because browsers block loading audio and animation JSON files from `file://`.)*

## Moving to Another PC or Antigravity Account
This entire `littleweiwei-site` folder uses relative paths only. Copy or zip the folder, open it in Antigravity (**File → Open Folder…**), and it works right away.

## Publish on GitHub Pages
Upload `index.html`, `littleweiwei-logo.jpg`, and app folders (such as `littlewords/`) to your `LittleWeiWei` GitHub repository *(skip `Play LittleWeiWei.bat`, `serve.mjs`, and `_subpage-template.html`)*.
