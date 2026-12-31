# CIN & LLPIN Checker

Paste a list of Indian company CINs and LLPINs to see what each one means, or exactly what is
wrong with it. Everything runs in the browser.

It checks the **format only**. It does not look anything up in MCA records, so a valid format is
not proof that a company or LLP exists.

## Run it

Needs Node 22.12 or later.

```bash
npm install
```

```bash
npm run dev
```

Other commands: `npm test`, `npm run typecheck`, `npm run build`, `npm run preview`.

## How it is organised

- `src/domain`: parsers, list handling and code tables. No React.
- `src/app`: page state, counts and CSV export.
- `src/components`: display components.
- `docs/engineering-notes.md`: format research, evidence for every code, and decisions.
- `ai-chats`: original AI conversation exports.
