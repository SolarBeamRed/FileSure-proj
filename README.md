# CIN & LLPIN Checker

Paste a list of Indian company CINs and LLPINs, one per line, to see what each one means or
exactly what is wrong with it. Built for chartered accountants, lawyers and business owners.

It checks the **format only**. It does not look anything up in MCA records, so a valid format is
not proof that a company or LLP exists.

## What it does

- Works out whether each line is a CIN or an LLPIN.
- For a CIN, shows the listing status, state and registrar office, year and company type.
- For an LLPIN, checks the format. An LLPIN is a serial number and carries no other details.
- Explains every error, highlights the character at fault, and suggests a fix where one is clear.
- Points duplicates to the line where they first appear.
- Filters the results and exports them as CSV.

Everything runs in the browser. The pasted list is not sent anywhere.

## Run it

Needs Node 22.12 or later.

```bash
npm install
```

```bash
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Runs all tests |
| `npm run typecheck` | Checks types |
| `npm run build` | Checks types and builds to `dist/` |
| `npm run preview` | Serves the built site locally |

## How it is organised

| Folder | Contents |
|---|---|
| `src/domain` | Parsers, list handling and code tables. Plain TypeScript, no React. |
| `src/app` | Page state, counts, CSV export |
| `src/components` | Display components |
| `docs/engineering-notes.md` | Format research, evidence for each code, decisions and bugs |
| `ai-chats` | Original AI conversation exports |

## Decisions worth knowing

- **An unknown state or company type code is a warning, not an error.** New registrar codes
  appeared in 2026, so rejecting them would be wrong.
- **An odd year is a warning too.** Real MCA records contain impossible years.
- **Nothing you enter is changed silently.** Your original text stays visible, and a suggested
  fix is applied only when you click it, one line at a time.
- **Code meanings come from data where possible.** They were checked against 1.46 million CINs
  in a copy of the government's Company Master Data (to March 2015).

## Known limits

- No official MCA code table could be read. Codes introduced after 2015 rest on individual
  examples, and `SK` (Sikkim) is shown with a warning because no example was confirmed.
- Industry codes are shown as digits, because their meaning depends on the edition in use.
- Up to 50,000 lines at a time.

Built with React, TypeScript and Vite.
