# Katakana Goggles

*Put them on and the English web turns into katakana.*

![Hacker News front page rewritten in katakana, with the hover tip showing "News · nyūzu"](docs/screenshot.png)

A Chrome extension for practicing **katakana reading fluency**. It rewrites the English on a web page in katakana, so you can read articles you'd read anyway while training your eyes on katakana.

> **This is a reading-practice tool, not a translator or a dictionary.** It doesn't translate anything. English stays English, just written in a different script. Its katakana is generated automatically and is often *not* how Japanese actually writes a word. Read the warnings below before relying on anything it shows you.

## Why

Katakana is mostly learned from short drill lists, but fluency comes from volume: reading lots of it, fast, in context. Because you already know the English words, you can always check yourself, and your attention stays on the script itself. Hover any word to see the original English and the romaji.

## ⚠️ Mistakes to expect

The output is a rough phonetic transcription made by rules, and it will be wrong in places:

- **It's not "real" loanword katakana.** Japanese loanwords (外来語) follow conventions, history and sometimes British spelling. This tool follows American pronunciation, so it may write マニー where Japanese uses マネー (money), or トーキオ for トーキョー (Tokyo). Don't learn vocabulary from it.
- **Pronunciation comes from a dictionary that picks one reading.** "read" may come out as past-tense レッド, and "live" or "lead" may get the wrong reading.
- **Unknown words are guessed from spelling.** Names, slang, brands and new words go through a crude guesser and are marked with a dotted underline. These are the least reliable.
- **Acronyms and CamelCase** are split up and spelled out by letter (HTML → エイチティーエムエル). Usually right, sometimes odd.
- **It changes how pages look and behave.** Text is rewritten in place. Copying text, searching the page (Cmd/Ctrl+F) and some page features may act differently while it's on. Turn it off to restore the original text.

Use it to build reading speed and recognition. Check real Japanese sources for how words are actually written.

## Install (unpacked)

1. Download or clone this repository
2. Open `chrome://extensions`
3. Turn on **Developer mode** (top right)
4. Click **Load unpacked** and pick this folder
5. Pin the extension (puzzle-piece icon → pin)

After an update, click the ↻ reload button on the extension's card and refresh any open pages.

## Use

- Click the カ toolbar icon → **Katakana on this page**, or press **Alt+Shift+K**
- **Always on for <site>** converts that site automatically on every visit
- **Show the English**
  - *On hover*: only katakana on the page; hover a word to check the English and romaji
  - *Above each word*: small English above every word (ruby), for when you're starting out
- Options: romaji in the hover tip, underline guessed words, write "v" as ヴ instead of ブ

Code blocks, text boxes and editable areas are left alone. Content that loads later (infinite scroll, single-page apps) is converted as it appears.

## Privacy

Everything happens locally in your browser. The extension makes no network requests: the pronunciation dictionary is bundled inside it. Your settings are stored in Chrome's sync storage. Nothing is collected or sent anywhere.

## How it works

1. Each English word is looked up in the CMU Pronouncing Dictionary (about 124,000 words), which gives its sounds as ARPAbet phonemes.
2. The phonemes are turned into katakana with loanword-style rules: ッ before final stops (キャット), ー for long vowels and "-er" (ティーチャー), palatal combinations (キュート), ン before b/p (ナンバー), and so on. The spelling is used as a hint for unstressed vowels (プロブレム rather than プロブラム).
3. Words that aren't in the dictionary go through simple letter-to-sound rules first.

The page's own text nodes are emptied rather than removed, and the katakana is inserted next to them, so sites built with React and similar frameworks keep working.

## Project layout

```
manifest.json
src/engine.js        English → phonemes → katakana, and katakana → romaji
src/content.js       page rewriting, hover tip, watching for page changes
src/content.css
src/background.js    keyboard shortcut, toolbar badge
popup/               toolbar popup
icons/
data/cmudict.txt     compacted CMU Pronouncing Dictionary
data/CMUDICT-LICENSE
scripts/             dev tools (not needed by the extension at runtime)
```

Developer scripts (macOS):

```sh
# Try the converter in the terminal
osascript -l JavaScript scripts/try.js hello world katakana

# Rebuild data/cmudict.txt from a fresh cmudict.dict
python3 scripts/build_dict.py cmudict.dict data/cmudict.txt

# Redraw the icons (needs the Noto Sans JP font file, see below)
swift scripts/make_icons.swift "NotoSansJP[wght].ttf" icons
```

## Credits

- **Pronunciations:** [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), © 1993–2015 Carnegie Mellon University, used under its BSD-style license (see `data/CMUDICT-LICENSE`). The bundled file is a compacted version keeping the first pronunciation of each word.
- **Icon:** the カ glyph is rendered from [Noto Sans JP](https://fonts.google.com/noto/specimen/Noto+Sans+JP) (SIL Open Font License 1.1). The font itself isn't included.
- **Built with [Claude Code](https://claude.com/claude-code).** The code, the conversion rules, the icons and this README were generated with Anthropic's Claude Code.
