# Founder cases

Real situations from the repo's history, each with a known right answer. Every sweep and release candidate checks them in the installed app; rows 1, 5, 6, 8, 9 and 10 also have tests. Drafted 2026-12-08 from commits; none is confirmed yet, and a row becomes binding when Pavol marks it confirmed.

| # | Situation | Known right answer | Source | Confirmed |
|---|---|---|---|---|
| 1 | Markdusk is not running. A `.md` file is opened from Finder or with `open -a Markdusk file.md`. | The editor shows the file's contents. In May 2026 it showed an empty editor, because the open event arrived before the frontend was listening. | commits b7486fa, 9b304ac; tests/persona/sam-first-launch.test.ts (added in 2a59d1c) | no |
| 2 | File → Open in a release build. | The file dialog opens. It did nothing because Tauri 2 refuses plugin commands without a capability grant. | commit aebccd2; crates/markdusk-app/capabilities/default.json | no |
| 3 | A paragraph longer than the window is wide. | It wraps at the visible width. No horizontal scrolling. | commit aebccd2; `EditorView.lineWrapping` in src/lib/editor/editor.ts | no |
| 4 | An 1100 px wide window with both side rails closed. | The text column is 720 px wide and centred. It was stuck at the left edge. | commits aebccd2, 4d2eaa4 | no |
| 5 | A fenced code block, with the cursor on another line. | The opening and closing ```` ``` ```` lines stay visible, so the writer can see where the block ends and how to close it. Inline code backticks still hide. | commit b24dcf4; src/lib/editor/live-preview.test.ts "keeps fenced-code ``` delimiters visible on inactive lines" | no |
| 6 | The writer types a paragraph, presses Enter and types `-` to start a list. | The paragraph stays a paragraph. Markdusk supports ATX headings (`# Title`) only, so Setext does not turn the line above into a heading. | commit 44d6bde; src/lib/editor/editor.test.ts | no |
| 7 | Up or down arrow through lines with bold, italic or link markup the cursor is not on. | The caret moves one line at a time and does not skip over the styled text. | commit bae4aeb ("from user testing") | no |
| 8 | `# Hello` on a line the cursor is not on. | It reads "Hello", without the `#` and without a leading space. | commit bae4aeb; src/lib/editor/live-preview.test.ts "hides the '# ' marker on an inactive heading line" | no |
| 9 | Cold open of a `.md` file on the Mac mini, release build. | A window appears within 1500 ms. Measured 667 ms when the budget was set. | commit 2f25c54; tests/persona/cold-open-bench.test.ts | no |
| 10 | Typing `--`, `...` or straight quotes. | Smart punctuation is off by default, so the text stays as typed. When it is on, text inside a fenced code block still stays as typed. | commit 2f25c54; src/lib/editor/smart-punctuation.test.ts | no |

Left out: work from June 2026 that is not in git yet (wikilinks, table tools, the Verdure theme, the 1 MB large-file gate) has no rows until it is committed.
