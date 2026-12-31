# Little Words 小小词语

A picture word game for toddlers (about 2–4 years old) in **中文, 台語 (Taiwanese Hokkien), English, 日本語 and 한국어**, part of **LittleWeiWei**.

## What is in this folder
- `index.html` — The whole game: words, pictures, layout, and logic in one static file.
- `little-words-audio/` — Pre-generated voice clips (`clips-<lang>-<topicId>.json` and `clips-<lang>-common.json`).
- `little-words-img/` — Google Noto Emoji (`emoji.json`), Noto Animated Emoji (`anim-*.json`), `lottie_light.min.js`, and `jack-avatar.png`.
- `AGENTS.md` — Notes and rules for AI coding assistants.

## Preview
From the parent `littleweiwei-site` folder, double-click **`Play LittleWeiWei.bat`** and click **Little Words** (at `http://localhost:3001/littlewords/`).

## Credits
- Chinese (Taiwan), English, Japanese and Korean voices: Microsoft Edge neural voices (`msedge-tts`).
- 台語 text and recordings: 教育部《臺灣台語常用詞辭典》, https://sutian.moe.edu.tw/, CC BY-ND 3.0 TW.
- Emoji & Animated Emoji: Google Noto Emoji (Apache 2.0) & Noto Animated Emoji (CC BY 4.0), played with lottie-web (MIT).
