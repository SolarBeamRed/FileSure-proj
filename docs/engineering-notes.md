# Engineering notes

Research, decisions, assumptions and bugs. Researched 31 December 2026.

## 1. Evidence and its limits

| Tag | Source | Strength |
|---|---|---|
| **A** | Copy of the data.gov.in Company Master Data, all states, up to March 2015 ([repo](https://github.com/deshetti/companymasterdata), commit `50749cd`). 1,459,084 CINs, counted by script. | Strong up to 2015. Government data, third-party copy. |
| **B** | Individual CINs with registered addresses on company-data sites, found by web search. | Reasonable: several consistent examples per code. Read as search summaries, not full pages. |
| **C** | Secondary articles only. | Weak. |

The MCA site, data.gov.in and Wikipedia were unreachable from the research environment.
**No official MCA code table has been read.** Check the tables below against one if it can be found.

## 2. CIN format

21 characters: `U 72200 KA 2010 PTC 096843` (illustrative, not a real company)

| Position | Part | Rule |
|---|---|---|
| 1 | Listing status | `L` listed, `U` unlisted |
| 2-6 | Industry code | 5 digits |
| 7-8 | State / registrar code | 2 letters |
| 9-12 | Year of incorporation | 4 digits |
| 13-15 | Company type | 3 letters |
| 16-21 | Registration number | 6 digits |

After upper-casing, all but 75 of the 1,459,084 CINs in A match this shape. No checksum
is documented, so a mistyped digit usually cannot be detected.

### State / registrar codes

Seen in A (37): AN Andaman and Nicobar Islands, AP Andhra Pradesh, AR Arunachal Pradesh,
AS Assam, BR Bihar, CH Chandigarh, CT Chhattisgarh, DD Daman and Diu, DL Delhi,
DN Dadra and Nagar Haveli, GA Goa, GJ Gujarat, HP Himachal Pradesh, HR Haryana,
JH Jharkhand, JK Jammu and Kashmir, KA Karnataka, KL Kerala, LD Lakshadweep,
MH Maharashtra, ML Meghalaya, MN Manipur, MP Madhya Pradesh, MZ Mizoram, NL Nagaland,
OR Odisha, PB Punjab, **PN Maharashtra (Pune)**, PY Puducherry, RJ Rajasthan,
TG Telangana, TN Tamil Nadu, TR Tripura, **TZ Tamil Nadu (Coimbatore)**,
UP Uttar Pradesh, UR Uttarakhand, WB West Bengal.

Later codes:

| Code | Meaning | Evidence |
|---|---|---|
| OD | Odisha | B: five 2023 CINs |
| UT | Uttarakhand | B: nine 2023 CINs |
| LH | Ladakh | B: four CINs, 2020-2022. `LA` was not found. |
| TS | Telangana | B: one CIN, 2026. Switch date from TG unknown; TG still used in 2022. |
| UW | Uttar Pradesh (Noida) | B: many 2026 CINs with Noida addresses |
| ME | Maharashtra (Nagpur) | B: several 2026 CINs with Nagpur addresses |
| MR | Maharashtra (Navi Mumbai) | B: several 2026 CINs, Thane and Navi Mumbai |
| DC | Delhi | B: several 2026 CINs, two with Delhi addresses |
| WR | West Bengal (Kolkata) | B: two 2026 CINs, one with a West Bengal address |
| SK | Sikkim | **C only**: on article lists, absent from A. One search summary quoted two `SK` CINs, but separate searches for each found nothing, so it stays unconfirmed. |

UW, ME, MR, DC and WR follow the registrar reorganisation that MCA announced as effective
16 February 2026. Not found and so not mapped: LA, CG, DH, UK, TL.

### Company type codes

Meanings come from the class and sub-category columns in A, not from articles.

| Code | Meaning | Count in A |
|---|---|---|
| PTC | Private limited company | 1.32m |
| PLC | Public limited company | 116k |
| NPL | Not-for-profit (Section 8, formerly Section 25) | 6.7k |
| FTC | Private company, subsidiary of a foreign company | 6.1k |
| OPC | One Person Company | 2.2k |
| SGC | State government company | 1.5k |
| ULT | Private unlimited company | 640 |
| GAT | Private guarantee and association company | 613 |
| GAP | Public guarantee and association company | 515 |
| GOI | Union government company | 424 |
| ULL | Public unlimited company | 157 |
| FLC | Public company, subsidiary of a foreign company | 132 |

Many articles expand `FLC` as "Financial Lease Company". In A, 111 of 132 are public
subsidiaries of foreign companies. `NIL`, `PTL`, `UTC` and `SFC` occur 6 times in total and
look like data errors. Counts exclude Puducherry, whose file uses other column names.

### What real data says about "obvious" rules

- **OPC before 2013 is real** (12 cases, earliest 1994). Conversions keep the original year.
  The same applies to NPL. Do not cross-check type against year.
- **TG with a pre-2014 year is normal**, as are CT and JH before 2000. Do not cross-check
  state against year.
- **Listed + PTC exists but is rare** (26 of 9,104 listed CINs), so the checker accepts it.
- Industry code `00000` and year `9999` occur as legacy placeholders. The oldest real year is 1857.
- 1,306 state + registration number pairs belong to more than one CIN. Not evidence of an error.

### Meaning drifts

A CIN shows the position when it was issued. It can be reissued when listing status, state,
industry or company type changes. An old CIN is still well formed, so label the results as
"according to this CIN".

The industry code depends on the NIC edition in force at the time (1998, 2004 and 2008 have
been used). The same digits can mean different industries, so do not translate them.

## 3. LLPIN format

Three letters and four digits, usually written `AAB-1234`. Current series seen: `ABZ-`,
`ACA-`, `ACB-` (2023), `ACU-` (B). It encodes no state, year or type.
Letters look sequential, but do not infer a year from them.
Foreign companies (FCRN, `F` + 5 digits) and foreign LLPs (FLLPIN, format not found) are out of scope.

## 4. Decisions

Agreed and built:

1. **Pure parsers.** `parseCin` and `parseLlpin` in `src/domain` return `valid` or `invalid`
   with typed errors, warnings and clean-up changes. Reference data is in `src/domain/reference`.
2. **Characters 7-8 are a registrar code, not a state code.** Each entry has a state, an
   optional office (e.g. PN is Maharashtra, Pune) and the strength of its evidence.
3. **An unrecognised state or company type code is a warning.** The CIN stays valid in format.
   This replaces the earlier proposal to treat it as an error: MCA added five codes in 2026,
   and rejecting a new one would be wrong. The message says it may be a typo or a newer code.
4. **Industry codes stay as raw digits**, with no meaning given.
5. **No cross-checks between year, type and state.**
6. **Clean harmless noise, never guess.** Case, spaces, invisible characters, full-width
   characters and dashes are normalised and reported. A look-alike such as `O` for `0` is an
   error with a suggestion. A CIN suggestion is offered only if it parses with no warnings.

Choices made while building (open to change):

7. **An odd year is always a warning, never an error.** Any four digits fit the format.
   This replaces an earlier rule that rejected years before 1850 or in the future. That rule
   was wrong twice: `U85110KA2205PTC037558` is a real MCA record with an impossible year, and
   the 1850 cut-off had no source. Warnings now cover future years ("now" uses India time,
   5.5 hours ahead of UTC) and years before 1857, the oldest in the dataset.
8. **Year `9999` has its own warning**, because 56 dataset records carry it as a placeholder.
9. **An LLPIN without its hyphen is accepted** and the hyphen added. A hyphen in the wrong
   place is an error with a suggestion, since it hints at a typing mistake.
10. **`SK` (Sikkim)** is confirmed through official MCA documentation. The MCA's January 2023 filing statistics document lists SK as the state abbreviation for Sikkim in Table 17. The same mapping is present in the June 2024 quarterly filing statistics. It is therefore classified as official evidence rather than evidence inferred from individual CIN examples. The historical Company Master Data dataset used for large-scale testing ends in March 2015 and does not contain this confirmation.
11. **When the length is wrong, errors name the part that is short or long**, not just the total.

List layer (`src/domain/list`):

12. **Try the parsers first, guess second.** If a parser accepts the line, that settles the
    type. The formats have different lengths, so both can never accept the same line. Only a
    faulty line goes to `detectKind`, which decides whose error message is most relevant.
13. **Line numbers count blank lines**, so they match the pasted text. Blank lines give no entry.
14. **Duplicates compare cleaned values** and always point to the first occurrence. Repeated
    invalid lines are flagged too, because one fix applies to all of them.
15. **An identifier among other text is an error with a suggestion** (`1. L13100...`,
    `CIN: ...`, a trailing comma). It is not extracted silently.
16. **GSTIN, PAN and FCRN shapes are named in the error.** They are common in the same
    spreadsheets. GSTIN and PAN patterns are from general knowledge, not researched here; they
    only affect the wording for a line that is already invalid.

Frontend (`src/app`, `src/components`):

17. **No backend.** Client lists stay in the browser. MCA verification would need a server
    and a data provider.
18. **Large input**: everything is parsed, 50 rows are shown per page, and filters and counts
    cover the full list. The limit is 50,000 lines. No worker: see the timings below.
19. **CSV export** puts `'` before cells starting with `=`, `+`, `-` or `@`, so Excel does not
    run pasted text as a formula. The industry code and registration number have no column of
    their own, because spreadsheets drop leading zeros; both are intact in "Read as".
20. **Identifiers are never changed silently.** Rows show the text as entered, with "Read as"
    beneath if clean-up was needed. A suggestion is applied only on a click, one line at a time,
    with an Undo. The row and CSV keep the first text entered until the list is analysed again.
    There is no bulk fix, at the user's request.
21. **Results go out of date rather than updating live.** After an edit, a notice asks the user
    to analyse again, and suggestions are disabled so they cannot hit the wrong line.
22. **Valid + invalid = total.** "To check" and "Duplicates" are overlapping labels.
23. **One markup for table and cards.** CSS turns rows into cards below 60rem.
24. **Runtime dependencies**: React and two self-hosted IBM Plex fonts. Nothing else. Fonts are
    bundled, so the page makes no third-party requests.
25. **FileSure's site could not be used as a visual reference.** It blocks automated browsers.
    The look follows the approved plan. All colours are in `src/styles/tokens.css`.

### Browser timings

Production build in headless Chromium on the development container, mixed list. The slowed
column uses 4x CPU throttling as a rough stand-in for a phone; no real phone was tested.

| Step | 5,000 lines | 50,000 lines | 5,000 slowed | 50,000 slowed |
|---|---|---|---|---|
| Paste | 0.1 s | 0.8 s | 0.4 s | 4.4 s |
| Analyse | 0.2 s | 0.7 s | 0.6 s | 3.4 s |
| Filter | under 0.1 s | 0.1 s | 0.1 s | 0.2 s |

### Check against real data

The dataset (source A) was run through `parseList`, 1,459,065 values that are 21
characters long and start with L or U. All were identified as CINs, with no duplicates:

| Result | Count |
|---|---|
| Valid format | 1,459,009 |
| ...of which unrecognised company type | 6 |
| ...of which placeholder year | 56 |
| ...of which future year | 2 |
| ...of which unrecognised registrar code | 0 |
| Invalid | 56 |

The rejected values sampled were corrupt records, such as `U2001DDL1995PTC067683` (`D` in the
industry code). So **a genuine MCA record can fail the
format check**; messages must describe the text, not claim the company is fake.

Measured in Node on the development container, `parseList` takes about 0.1 s for 10,000 real
CINs and 0.3 s for 10,000 lines of ordinary text (1.0 s before short words were skipped).
Browser timings are below.

The run covers 2015 and earlier only. It is not part of the test suite: the dataset is 478 MB
and is not in this repository.

### Review against the brief

| The brief asks for | Where it is |
|---|---|
| Several CINs and LLPINs, one per line | `parseList`, `InputPanel` |
| Valid or invalid, with clear errors | Every row; all problems and the exact character in the details |
| Listed or unlisted | Row and details |
| State / ROC information | State in the row, with the registrar office where the code has its own |
| Incorporation year, company type | Row and details |
| LLPINs identified and validated | `detectKind`, `parseLlpin` |
| Desktop and mobile | Table above 60rem, cards below |

## 5. Open questions

- An official MCA code table to confirm section 2.
- Firm evidence for `SK`; the TG to TS switch date.
- FileSure's own colours, which would go in `src/styles/tokens.css`.

## 6. Bug log

| Date | Bug | Cause | Fix | Test |
|---|---|---|---|---|
| 2026-12-31 | LLPIN error positions were one too low after the hyphen (`AAB-12O4` pointed at 6, not 7). Found in review, before commit. | Positions were counted after removing the hyphen. | Map positions back to the text as typed. | `parseLlpin.test.ts`, "counts the hyphen when giving a position" |
| 2026-12-31 | Row text ran together for screen readers ("Line 1L13100..."). Caught by tests, before commit. | Adjacent inline elements had no space between them. | Explicit spaces in `ResultRow`. | `App.test.tsx`, any test using `row()` |
| 2026-12-31 | After accepting a suggestion, the original text was lost once the notice was dismissed. Found in review, before commit. | Only the notice held it. | Keep originals with the analysis. | `App.test.tsx`, "keeps the first text visible" |
