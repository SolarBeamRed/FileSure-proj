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
| TS | Telangana | B: one CIN, 2026. Switch date from TG unknown; TG still used in 2017. |
| UW | Uttar Pradesh (Noida) | B: many 2026 CINs with Noida addresses |
| ME | Maharashtra (Nagpur) | B: several 2026 CINs with Nagpur addresses |
| MR | Maharashtra (Navi Mumbai) | B: several 2026 CINs, Thane and Navi Mumbai |
| DC | Delhi | B: several 2026 CINs, two with Delhi addresses |
| WR | West Bengal (Kolkata) | B: two 2026 CINs, one with a West Bengal address |
| SK | Sikkim | **C only**: on article lists, absent from A, no example found |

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
- **Listed + PTC exists but is rare** (26 of 9,104 listed CINs). Worth a note, never an error.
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

## 4. Proposed decisions (not yet agreed)

1. **No backend.** Parsing needs no server, and client lists stay in the browser. MCA
   verification would need one, plus a data provider; out of scope.
2. **Pure parser, thin UI.** `parseLine` returns `valid | invalid`, with error codes,
   character positions and optional notes.
3. **Unknown state or type code is an error**, worded as "not a code we recognise".
   Known codes cover all but 6 of 1.46m CINs in A, so a typo is far likelier than a new code.
4. **Clean harmless noise, never guess.** Case, outer spaces, inner spaces, invisible
   characters and dash variants are normalised and shown. `O` for `0` is suggested, not fixed.
5. **Report every problem in a line**, not just the first.
6. **Duplicates** compare normalised values. The first counts; later ones point to its line.
7. **Year** must be 1850 to the current year.
8. **Large input**: parse everything, render in pages. Add a worker only if measurement
   shows a need. Target: 10,000 lines without visible lag.
9. **CSV export** must neutralise cells starting with `=`, `+`, `-` or `@`.

## 5. Open questions

- The assignment's exact wording and required features.
- An official MCA code table to confirm section 2.
- Evidence for `SK`; the TG to TS switch date.

## 6. Bug log

| Date | Bug | Cause | Fix | Test |
|---|---|---|---|---|
| | None yet | | | |
