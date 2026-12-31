# Notes for AI coding assistants (Little Words)

This is **Little Words**, a static toddler word game inside `littleweiwei-site/littlewords/`. Everything (data, drawings, logic, styles) is in `index.html`; voice clips are JSON files in `little-words-audio/`. No framework, no build step. Keep it that way unless the owner asks otherwise.

## Structure of index.html
- `<style>`: all CSS. Colours and fonts are tokens on `:root` (`--paper`, `--ink`, `--tomato`, `--c-zh` …). Reuse them.
- `const LANGS = {...}`: one entry per language (`zh`, `tw`, `en`, `ja`, `ko`) with question templates (`where`, `which`), `retry`, `cheers`, UI labels. `tw` is `wordOnly`: it speaks only the word, never a phrase, because recordings exist only for dictionary words.
- `const TOPICS = [...]`: topics and words. Row format, always 10 fields:
  `[picture, en, zh, pinyin, ja, romaji, ko, korean-romanised, tw (台語 漢字), tw Tâi-lô]`
  - picture: emoji, `'#rrggbb'` (colour), `'n:N'` (number 1–20), or `'svg:<key>'` (hand-drawn, see `ART`).
  - The tools parse `const TOPICS = [` … `\n];`, `const LANGS = {` … `\n};`, and `const LETTER_WORD = {` … ` };` with `new Function`, so keep those as plain literal blocks in that exact form.
- ABC (`id: 'abc'`): English-only (`state.langs = ['en']`). `LETTER_PIC` and `LETTER_WORD` map `A`–`Z` to pictures and example words (`apple`–`zebra`).
- Navigation & Settings: Frozen `#topbar` holds the header (`🏠 Home` back to `../`, `Made by Jack`, `📤 Share`, `⭐`, `⛶`), Languages (2-step: 1 or 2 languages) & Category pickers, and mode bar (`Learn`, `Find it`, `Match`, `Connect`, `▶ Read all`). Floating draggable `⚙️` button opens `#settings-card` (Music, Moving, Voice, For grown-ups, Credits).
- Speech: `say()` awaits `loadPack()` so clips load before speaking, and `playJoined()` seamlessly joins multi-part 台語 clips via Web Audio. `tw` never uses `speechSynthesis`.
- 台語 baby voice: `TW_BABY_RATE` (`1.14`) plays the unchanged dictionary MP3 slightly faster with `preservesPitch = false`.

## Rules
1. **Spoken text must match clip keys exactly.** If you change a word, a template, a cheer or a topic name, remind the owner to run `npm.cmd run clips` (zh/en/ja/ko) and/or `npm.cmd run hokkien` (tw).
2. **Never modify, re-encode or pitch-shift the 台語 MP3s** stored in `clips-tw-*.json`. They are CC BY-ND 3.0 TW. Keep the credit line inside `#credits-panel`.
3. Clip files are named `little-words-audio/clips-<lang>-<topicId>.json` and `clips-<lang>-common.json`.
4. Keep words toddler-friendly, and avoid two pictures in one topic that share the same word in a language.
5. Test with a local server (`../Play LittleWeiWei.bat` at `http://localhost:3001/littlewords/`). Opening `index.html` directly blocks clip and animation loading.
6. Must work cleanly at phone width (`375px`–`393px`) and iPad mini (`744px`–`768px`) with no horizontal scroll.
7. Keep the `🏠 Home` link (`href="../"`) and `../littleweiwei-logo.jpg` favicon intact.
