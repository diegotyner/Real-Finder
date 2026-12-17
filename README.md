# Real-Finder

Live Site: [here](https://sheets.tynerlab.com/)

## About

The [Real Book](https://en.wikipedia.org/wiki/Real_Book) is a collection of lead sheets (music with the melody and chords) for various classic jazz tunes (like Autumn Leaves and Misty).

The Real Finder is a tool for searching, browsing, and building setlists from these hundreds of songs. Currently the second, third, fourth, fifth, and sixth editions are indexed in treble clef.

> To find songs in bass clef or transposed to Bb/Eb, try [therealbook.info](https://therealbook.info/).

## Features

- Search and fuzzy-find songs across indexed editions
- Browse the full index, and filter by edition or letter
- Open song PDFs directly from search results
- Build and persist personal setlists
- Sort setlists by name, key, or feel
- Share setlist links!

## Tech

**Frontend:** TypeScript, Vite, Vue.js, Vue Router, Tailwind, Fuse.js, Playwright

**Data Wrangling:** Python, PaddlePaddle, PyMuPDF, rapidfuzz, pandas

## Pages

| Route                    | Description                                                                 |
| ------------------------ | --------------------------------------------------------------------------- |
| `/`                      | Search homepage; includes PDF download links for 2nd through 6th editions   |
| `/SetList`               | Your current setlist                                                        |
| `/SetList/Example`       | A list of Starter Standards                                                 |
| `/SetList/Shared`        | An immutable link to a shared list of standards                             |
| `/how-it-works`          | A quick rundown of how the site works                                       |

## OCR Pipeline

To index a new edition:

1. Run `/utility_notebooks/General_OCR_Pipeline.ipynb` on the raw PDF of the new edition
2. Paste the output into a TSV and do minimal cleaning (fix OCR errors, etc.).
3. Run `/utility_notebooks/PDF_Splitting.ipynb` using the page number outputs
4. Run `/utility_notebooks/JRB_Metadata_Joining.ipynb` to link found songs to an existing database of Jazz Standard chord changes (found [here](https://github.com/mikeoliphant/JazzStandards), thanks to mikeoliphant for compiling). It also merges songs listed under different names (e.g. _Girl From Ipanema, The_ → _The Girl From Ipanema_).
   - I'd recommend persisting change logs somewhere, like I've done in `src/data/log_of_manual_edits.txt`. These can be helpful when rerunning the pipeline for a future edition.

## Roadmap

I'm pretty happy with this project for my usecase (quickly pulling up tunes on my iPad), but if I were to continue it, here are the most likely next steps:

- Search by composer, feel, key, or genre
- A "progression finder" - see what standards have a Imaj7 -> III#5 -> IVmaj7 progression for instance (like Some Day My Prince Will Come)
- A "noodle saver" - jot down ideas in ABC notation and come back to them later
