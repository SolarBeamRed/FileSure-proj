# CIN / LLPIN Checker (FileSure take-home)

A web page where someone pastes Indian company CINs or LLPINs, one per line, and
sees what each identifier means, or exactly why it is malformed.
Users: chartered accountants, lawyers and business owners, often on a phone.

## Status

**Phase 0: research and planning. No application code yet.**
Do not scaffold or implement until the user has agreed the approach. Items marked
_proposed_ below are not agreed. Update this section when the phase changes.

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
- One state can have several codes (Maharashtra: MH, PN, MR, ME). They are
  registrar codes, not postal, vehicle or GST codes.
- Do not reject code + year combinations. Conversions keep the original year, so
  an OPC dated 1994 is real.
- An LLPIN is letters and digits only. It does not encode state, year or type.

## Stack

- Agreed: React, TypeScript, Vite. No backend.
- _Proposed_: strict TypeScript, CSS Modules with design tokens, Vitest and Testing
  Library, no UI kit, no state library.

## Conventions (_proposed_)

- Parsing lives in pure functions with no React imports; the UI only renders results.
- Results are discriminated unions, not booleans plus optional fields.
- Code tables are typed data in one file, each entry with its source.
- Error messages say what is wrong, where (character position), and what was expected.
- Every bug fix gets a regression test and an entry in the engineering notes.

## Working agreements

- `ai-chats/` holds the user's own `/export` files. Never write, edit, summarise or
  recreate a transcript there.
- When a major phase finishes, remind the user to export the chat.
- This is a take-home assessment. Other candidates' submissions are public on GitHub;
  do not use them as a source for code, tables or design.
- Record decisions, assumptions and bugs in `docs/engineering-notes.md` as they happen.
