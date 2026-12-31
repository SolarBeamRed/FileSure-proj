# CIN / LLPIN Checker (FileSure take-home)

A web page where someone pastes Indian company CINs or LLPINs, one per line, and
sees what each identifier means, or exactly why it is malformed.
Users: chartered accountants, lawyers and business owners, often on a phone.

## Status

**Phase 4: feature complete and reviewed against the brief. Submission stage.**
Fix genuine bugs only; do not add features or rewrite working code.
The brief is summarised below. Colours have not been matched to FileSure's site.
Update this section when the phase changes.

## Submission needs

Live public site (Vercel or Netlify), public repository, unedited chat exports in `ai-chats/`
with share links, and a 5-10 minute video. The user makes the exports and the video.
Scored on AI steering 35, architecture 20, functionality 20, presentation 15, design 10.

## Commands

- `npm run dev`: start the app locally
- `npm run build`: typecheck and build to `dist/`
- `npm test`: run all tests once
- `npm run typecheck`: check types (Vitest does not)

## Layout

- `src/app/`: page state (`App.tsx`), counts, CSV, single-line edits, wording helpers
- `src/components/`: display components, each with its CSS module
- `src/styles/tokens.css`: every colour and font
- `src/domain/parseCin.ts`, `parseLlpin.ts`: the parsers
- `src/domain/list/parseList.ts`: pasted text in, one entry per line out (type, line number,
  result, duplicates). The UI should call this, not the parsers
- `src/domain/list/detectKind.ts`: guesses the type of a faulty line
- `src/domain/segments.ts`: shared layout checks and error wording
- `src/domain/clean.ts`: harmless input clean-up
- `src/domain/reference/`: registrar and company type codes, data only

## Read first

- `docs/engineering-notes.md`: format research with evidence, code tables,
  decisions, open questions, bug log. It is the source of truth for the domain.

## Domain rules that are easy to get wrong

- **Valid format is not a verified company.** We never contact MCA. Say "valid
  format", never "valid company", "verified", "registered" or "active".
- **Never invent a code mapping.** Every state or type code needs a source in the
  engineering notes. If evidence is missing, leave the code out and say so.
- `FLC` = public subsidiary of a foreign company. Many blogs say "Financial Lease
  Company"; government data contradicts them.
- Characters 7-8 are a registrar code, not a state code. One state can have several
  (Maharashtra: MH, PN, MR, ME). They are not postal, vehicle or GST codes.
- An unrecognised registrar or company type code is a warning, never an error.
- An odd year is a warning, never an error. Real records contain impossible years.
- Show industry codes as raw digits. Do not translate them.
- Do not reject code + year combinations. Conversions keep the original year, so
  an OPC dated 1994 is real.
- An LLPIN is letters and digits only. It does not encode state, year or type.

## Stack

- Agreed: React, TypeScript, Vite. No backend.
- Strict TypeScript, CSS Modules with design tokens, Vitest, Testing Library.
- No UI kit, state library or router. Do not add dependencies without a clear need.

## Conventions

- Parsing lives in pure functions with no React imports; the UI only renders results.
- Results are discriminated unions, not booleans plus optional fields.
- Code tables are typed data in `reference/`, with evidence in the engineering notes.
- Never change a user's identifier without a click, and keep the original visible.
- Test with real CINs where possible, and say in the test when one is real.
- Error messages say what is wrong, where (character position), and what was expected.
- Every bug fix gets a regression test and an entry in the engineering notes.

## Working agreements

- `ai-chats/` holds the user's own `/export` files. Never write, edit, summarise or
  recreate a transcript there.
- When a major phase finishes, remind the user to export the chat.
- This is a take-home assessment. Other candidates' submissions are public on GitHub;
  do not use them as a source for code, tables or design.
- Record decisions, assumptions and bugs in `docs/engineering-notes.md` as they happen.
