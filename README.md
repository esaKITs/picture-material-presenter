[English](README.md) | [日本語](README.ja.md)

# Picture Material Presenter by esaKITs

**A browser-based picture card and teaching material presenter for Japanese language education (絵教材プレゼンター).**

[**Open Picture Material Presenter**](https://esakits.github.io/picture-material-presenter/) · [Japanese documentation](README.ja.md) · [esaKITs tools](https://esakits.github.io/)

Current public version: **v0.18.0** (3 January 2027).

Picture Material Presenter helps Japanese language teachers turn existing picture cards, illustrations, PDFs and vocabulary lists into interactive classroom materials. Instead of preparing separate PowerPoint slides for every combination of picture, answer, conjugation and pronunciation information, teachers can reuse a single set of materials and control what is displayed during a lesson.

It is designed for vocabulary introduction and retrieval practice, verb and adjective conjugation, Japanese pitch accent and vowel devoicing instruction, and learner review. Open the web application in a browser; no application installation is required.

## What can you do with it?

| Teaching task | Features |
| --- | --- |
| Prepare materials | Import images and PDFs; use Excel, CSV, PDF or TXT lists, or directly enter words, sentences or conversations; edit answers and reuse teacher material files. |
| Organise and reuse materials | Build a teaching material library with thumbnails, search, textbook/edition/lesson/POS/tag filters, editing, duplication and deletion; select existing cards to build new sets. |
| Present picture cards | Reveal and hide answers; move between cards; shuffle; switch between monochrome and colour; enter full-screen mode. |
| Teach Japanese vocabulary and grammar | Switch between hiragana, katakana, kanji, kanji with furigana and romaji; select verb/adjective forms; show two forms together or in stages. |
| Teach pronunciation | Show pitch-accent nuclei, pitch curves, and dotted-circle markings for morae in vowel-devoicing environments when the relevant data is available. |
| Adapt the display | Set font, size, weight, colour, answer position, image fitting and other display options for a material set; make exceptions for individual cards. |
| Annotate | Use the pen and eraser to mark materials during presentation. |
| Assist image preparation | Copy image-generation prompts for the current card or the vocabulary set to use with a separate image-generation tool. The presenter itself does not generate illustrations. |
| Select PDF materials | Extract text-based tags from a specified page region, preview the extraction and filter cards by tag (V, A, N, E or untagged). |
| Support learner review | Use learner mode; export learner materials and instructions in Japanese and English after confirming the necessary distribution rights. |
| Prepare quizzes and slides | Create printable A4 or Google Forms picture-based quizzes, choose individual cards and accepted answer representations, and export editable PowerPoint files. |

## Quick start

1. Open the [public application](https://esakits.github.io/picture-material-presenter/).
2. Select **提示テキストを入力** (Enter presentation text), **リストを読み込む** (Import a list), or **画像・PDFを開く** (Open images/PDF). Select **教材を開く** to open saved materials, or **サンプルを見る** to view the example set.
3. Open **表示** (Display). Choose the answer format, forms and phonetic information, and adjust the visual presentation.
4. Present the picture first, then reveal the answer, change the displayed form if needed, and continue to the next card. Use the arrow buttons or keyboard shortcuts; Space/Enter reveals the answer and advances.
5. Under **ファイル** (File), select **自分用に保存** (Save for yourself) to back up a teacher material file. Under **配布・出力** (Distribute/export), choose **学習者に配る**, **教師に配る**, **小テストを作る**, or **PowerPointに書き出す**.

The built-in sample contains ten example cards. Automated browser tests cover classroom workflows, dictionary lookup, phonetic markings, legacy teacher files, import/export and persistence. Chromium desktop/mobile viewports and iPhone/iPad-sized WebKit profiles were tested; these are not physical-device tests.

## Teaching material library

Open **教材ライブラリ** (Teaching material library) from the home screen or File menu. Add cards from a current or saved teacher material set, or add individual cards. Classify cards by textbook, edition, lesson, part of speech and tags; search across textbooks and select cards for a new set. Existing linguistic and phonetic data is retained. Verb forms use “dictionary form”; adjective headwords use “dictionary headword”, with a separate な setting for na-adjectives.

Library data is stored in this browser's IndexedDB, not uploaded to a server. The backup button downloads one library file containing its cards and metadata to the browser's configured download destination. Restore that file on another device or browser to move the library. Existing teacher JSON material files remain supported.

## Japanese pronunciation features

- **Pitch accent:** Display the accent nucleus, a schematic pitch curve, both, or neither. The nucleus position can be expressed counting from the beginning or the end of the accentual unit. Readings and phonetic information can be edited by the teacher. The curve is a pedagogical representation, not a measured acoustic contour.
- **Vowel devoicing:** Dotted circles identify morae in a potential devoicing environment, independently of the main text colour. The optional environment label provides additional context. A mark identifies a phonetic environment, not a measurement or guarantee of actual devoicing.
- Phonetic markings can be displayed with hiragana, katakana and romaji when data is available. The romaji vowel is outlined. Kanji and kanji-plus-furigana presentation does not show these markings.
- The bundled UniDic Lite 1.0.8-derived dictionary contains 396,768 kanji-bearing surface forms and provides readings, lexical POS and accent where available. Reviewed teaching entries take priority. Additional official UniDic lex.csv import remains optional. Teachers can correct results. Vowel-devoicing predictions use the environment rates in Maekawa & Kikuchi (2005), Tables 6–8: 80% or higher is automatically marked; 50–79.9% is a teacher-selectable candidate. The thresholds and adjacent-mora adjustment are tool policies, not measured rates for individual words. See [dictionary notices](release/v0.15.2/licenses/A5-READING-NOTICE.txt).

## Sample data

The following repository files provide examples of the answer and lexical data structures. The built-in demo can also be opened directly in the web application.

- [Answer template](samples/answer_template.csv)
- [Example CSV](samples/csv_example.csv)
- [Compact UniDic index template](samples/unidic_compact_template.csv)
- [Beta lesson list (reference data)](demo_beta/beta_lesson_list.csv)

## Browser, privacy and distribution

- Use a modern browser. Full-screen operation, file selection, local font access and printing may vary by browser/device. An Internet connection may be needed, including for PDF.js or other externally loaded resources.
- Imported teaching materials are handled within the browser. The presenter does not itself provide a service that uploads those materials to a server.
- Save important teacher material files separately; browser storage should not be treated as the only backup. Exported teacher files contain the display images and teaching data; an original PDF is not embedded. Older builds may not read the fallback WebKit storage encoding, so export a teacher file before reverting to an earlier build.
- Learner distribution uses reduced-resolution images, with optional attribution; teacher distribution also offers an original-quality option for material the teacher is entitled to share. Reduced-image packaging and canvas display discourage straightforward image extraction, but cannot prevent copying or screenshots. Confirm distribution rights before sharing.
- Google Forms export generates a Google Apps Script for the teacher to run in their own Google account. It supports multiple accepted answer representations and automatic grading; A-5 does not directly connect to Google accounts. Script logic was tested with simulated Google services, not an actual Google account submission.

## About the project

Developed by **Tetsuya Esaki (江崎哲也), University of Yamanashi**, as part of **esaKITs — Enhanced Smart AI Kits**, a project developing practical digital tools for teaching, learning and phonetics.

The application is intended to reduce repetitive preparation and support flexible teaching. No measured improvement in learning outcomes is claimed here. It is a publicly available tool subject to continuing development.

## Citation

Suggested software citation for the currently published version:

> Esaki, T. (2027). *Picture Material Presenter by esaKITs* (Version 0.18.0) [Web application]. https://esakits.github.io/picture-material-presenter/

See [CITATION.cff](CITATION.cff) and [CHANGELOG.md](CHANGELOG.md).

## Copyright and license

© 2026 Tetsuya Esaki / esaKITs. Free to use, including in paid classes. Modification and free redistribution are permitted with attribution, identification of modified versions, and retention of the same terms. Sale or paid distribution of the software or modified versions requires prior written permission. This is not an open-source license. See [LICENSE.md](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
