# RLSlibrary original book publishing

The public bookshelf is driven by `data/books.json`. Each published title must have a valid `pdfUrl` pointing to a file generated into `public/library/`.

## Current original catalogue

| Book | Category | Public PDF |
|---|---|---|
| Foundations of Aotearoa New Zealand Law 2026 | Law / Legal Studies | `/library/Foundations_of_Aotearoa_New_Zealand_Law_2026.pdf` |
| Become a Pro Trader in USDJPY | Finance / Economics | `/library/Become_a_Pro_Trader_in_USDJPY.pdf` |
| The World of Bitcoin | Science / Technology | `/library/The_World_of_Bitcoin.pdf` |
| EZ AI usage | Education / Academic | `/library/EZ_AI_usage.pdf` |
| Photographic Memory: Is It Talent or Skill? | Education / Academic | `/library/Photographic_Memory_Is_It_Talent_or_Skill.pdf` |

## Build pipeline

- `scripts/materialize-seed-books.mjs` creates the New Zealand Law and USDJPY reading copies from split encoded source assets.
- `scripts/materialize-original-books.mjs` creates the Bitcoin, EZ AI usage and Photographic Memory reading copies from the complete extracted source texts in `seed-assets/`.
- Both scripts run automatically before development and production builds through the `predev` and `prebuild` package scripts.
- Generated PDFs are written to `public/library/`, so the existing reader route can display and download them without a separate database or storage service.

## Fidelity note

The later books are reflowed text reading copies generated from the owner-supplied final PDFs. Their text, chapter structure, footnotes and references are retained where present in the extracted text. Original pagination, diagrams, illustrations, and complex page layouts may differ or be omitted. Keep the original source PDFs as the editorial masters. Do not describe the generated copies as exact page-faithful reproductions.

## Publication checklist

1. Add or update the source text in `seed-assets/`.
2. Add the book metadata to `data/books.json` with a matching `pdfUrl`.
3. Add a source entry to `scripts/materialize-original-books.mjs`.
4. Run `npm run lint`, `npm run typecheck` and `npm run build`.
5. Confirm that every catalogue `pdfUrl` resolves to a generated file under `public/library/`.
