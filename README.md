[English](README.md) | [日本語](README.ja.md)

# Picture Material Presenter by esaKITs

**A browser-based picture card and teaching material presenter for Japanese language education (絵教材プレゼンター).**

[**Open Picture Material Presenter**](https://esakits.github.io/picture-material-presenter/) · [Japanese documentation](README.ja.md) · [esaKITs tools](https://esakits.github.io/)

Current public version: **v0.14.0** (27 December 2026).

Picture Material Presenter helps Japanese language teachers turn existing picture cards, illustrations, PDFs and vocabulary lists into interactive classroom materials. Instead of preparing separate PowerPoint slides for every combination of picture, answer, conjugation and pronunciation information, teachers can reuse a single set of materials and control what is displayed during a lesson.

It is designed for vocabulary introduction and retrieval practice, verb and adjective conjugation, Japanese pitch accent and vowel devoicing instruction, and learner review. Open the web application in a browser; no application installation is required.

![Picture Material Presenter v0.11.0 start screen showing image/PDF import, vocabulary list import and teacher material options](docs/screenshots/v0.11.0-start.jpg)

*Archived screenshot of v0.11.0. The interface has since been updated. The application interface shown is in Japanese.*

## What can you do with it?

| Teaching task | Features |
| --- | --- |
| Prepare materials | Import images and PDFs; use text/CSV vocabulary lists or enter words directly; edit answers and reuse teacher material files. |
| Present picture cards | Reveal and hide answers; move between cards; shuffle; switch between monochrome and colour; enter full-screen mode. |
| Teach Japanese vocabulary and grammar | Switch between hiragana, kanji and kanji with furigana; select verb/adjective forms; show two forms together or in stages. |
| Teach pronunciation | Show pitch-accent nuclei, pitch-accent curves, and dotted-circle markings for morae in vowel-devoicing environments when the relevant data is available. |
| Adapt the display | Set font, size, weight, colour, answer position, image fitting and other display options for a material set; make exceptions for individual cards. |
| Annotate | Use the pen and eraser to mark materials during presentation. |
| Assist image preparation | Copy image-generation prompts for the current card or the vocabulary set to use with a separate image-generation tool. The presenter itself does not generate illustrations. |
| Select PDF materials | Extract text-based tags from a specified page region, preview the extraction and filter cards by tag (V, A, N, E or untagged). |
| Support learner review | Preview a simplified learner mode; export learner materials after confirming the necessary distribution rights. |
| Prepare quizzes | Create printable A4 picture-based quizzes with answer spaces, configurable question count, part-of-speech selection, ordering and a score field. |

## Quick start

1. Open the [public application](https://esakits.github.io/picture-material-presenter/).
2. Select **画像・PDF** (Images/PDF), **語彙リスト** (Vocabulary list), or **教師用教材を開く** (Open teacher materials). To explore without preparing files, select **サンプルを見る** (View sample).
3. Open the menu and select **授業で使う** (Use in class). Choose the answer format, forms and phonetic information, and adjust the visual presentation.
4. Present the picture first, then reveal the answer, change the displayed form if needed, and continue to the next card. Use the arrow buttons or keyboard shortcuts; Space/Enter reveals the answer and advances.
5. Save the teacher materials for reuse. Use **学習者に配る** (Distribute to learners) or **小テストを作る** (Create a quiz) when needed.

The built-in beta lesson contains ten example cards. The ten sample cards, dictionary lookup, annotation processing and teacher-file round trip have been checked in automated functional tests. Device-specific behaviour remains subject to verification.

## Japanese pronunciation features

- **Pitch accent:** Display the accent nucleus, a stylised pitch contour, both, or neither. With appropriate card data, predicate labels such as 0/−2 can be shown. The application uses a classroom convention of −2 for the verb *masu* form. These labels should not be interpreted as universally applicable accent rules.
- **Vowel devoicing:** Dotted circles identify morae in a potential devoicing environment, independently of the main text colour. The optional environment label provides additional context. A mark identifies a phonetic environment, not a measurement or guarantee of actual devoicing.
- Phonetic markings can be displayed with hiragana, katakana and romaji when data is available. The romaji vowel is outlined. Kanji and kanji-plus-furigana presentation does not show these markings.
- The bundled UniDic Lite 1.0.8-derived dictionary contains 396,768 kanji-bearing surface forms and provides readings, lexical POS and accent where available. Reviewed teaching entries take priority. Additional official UniDic lex.csv import remains optional. Teachers can correct results. Vowel-devoicing predictions use the environment rates in Maekawa & Kikuchi (2005), Tables 6–8: 80% or higher is automatically marked; 50–79.9% is a teacher-selectable candidate. The thresholds and adjacent-mora adjustment are tool policies, not measured rates for individual words. See [dictionary notices](release/v0.14.0/licenses/A5-READING-NOTICE.txt).

## Sample data

The following repository files provide examples of the answer and lexical data structures. The built-in demo can also be opened directly in the web application.

- [Answer template](samples/answer_template.csv)
- [Example CSV](samples/csv_example.csv)
- [Compact UniDic index template](samples/unidic_compact_template.csv)
- [Beta lesson list (reference data)](demo_beta/beta_lesson_list.csv)

## Browser, privacy and distribution

- Use a modern browser. Full-screen operation, file selection, local font access and printing may vary by browser/device. An Internet connection may be needed, including for PDF.js or other externally loaded resources.
- Imported teaching materials are handled within the browser. The presenter does not itself provide a service that uploads those materials to a server.
- Save important teacher material files separately; browser storage should not be treated as the only backup.
- Learner exports require the teacher to confirm the rights to distribute the included material. The export is intended to use reduced-resolution display images rather than original PDFs/images; it is not a guarantee against copying.

## About the project

Developed by **Tetsuya Esaki (江崎哲也), University of Yamanashi**, as part of **esaKITs — Enhanced Smart AI Kits**, a project developing practical digital tools for teaching, learning and phonetics.

The application is intended to reduce repetitive preparation and support flexible teaching. No measured improvement in learning outcomes is claimed here. It is a publicly available tool subject to continuing development.

## Citation

Suggested software citation for the currently published version:

> Esaki, T. (2026). *Picture Material Presenter by esaKITs* (Version 0.14.0) [Web application]. https://esakits.github.io/picture-material-presenter/

See [CITATION.cff](CITATION.cff) and [CHANGELOG.md](CHANGELOG.md).

## Copyright and license

© 2026 Tetsuya Esaki / esaKITs. Free to use, including in paid classes. Modification and free redistribution are permitted with attribution, identification of modified versions, and retention of the same terms. Sale or paid distribution of the software or modified versions requires prior written permission. This is not an open-source license. See [LICENSE.md](LICENSE.md) and [third-party notices](THIRD_PARTY_NOTICES.md).
