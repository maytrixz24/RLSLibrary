# RLSlibrary

**Read. Learn. Smart.**

RLSlibrary is a digital library for original educational publications created for the collection.

## Current original catalogue
- Foundations of Aotearoa New Zealand Law 2026
- Become a Pro Trader in USDJPY
- The World of Bitcoin
- EZ AI usage
- Photographic Memory: Is It Talent or Skill?

Only RLSlibrary original publications are shown on the public bookshelf. All five catalogue entries have a generated PDF reading copy.

## Book publishing
- The two initial seed books are materialised from split source assets by `scripts/materialize-seed-books.mjs`.
- The three later original books use source text in `seed-assets/` and are typeset into PDFs by `scripts/materialize-original-books.mjs`.
- Both scripts run automatically before `npm run dev` and `npm run build`.
- Reflowed reading copies preserve the extracted text but may differ from supplied PDFs in pagination, diagrams, artwork and complex layouts.

## Stack
- Next.js / React
- TypeScript
- Vercel deployment

## Development
```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm run build
```
