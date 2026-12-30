# Validation Rules

Rules for the FileSure CIN & LLPIN Checker.

## Input

- One number per line. Skip blank lines.
- Before removing spaces: if a tab, comma (`,`), or semicolon (`;`) sits between other text, report **only**: `"More than one item on this line. Paste one number per line."`
- Cleaning: ignore case, remove invisible characters, remove surrounding quotes, remove a trailing comma (`,`), semicolon (`;`), or full stop (`.`), treat en (`–`) and em (`—`) dashes as hyphens (`-`), and remove all spaces. Never change letters or digits.
- Never auto-correct. If a letter `O` sits in a digit position (in CINs and LLPINs only), say so.
- Flag duplicates by comparing lines after cleaning. Mark later copies `same as line N`.
- Say "Format valid", never that the company exists. Warnings (such as duplicate, or `L` with `PTC` or `OPC`) do not change "Format valid".
- List every problem in a line, with character positions.

## Line Identification Order

Identify each cleaned line in this exact order:

1. 3 letters + hyphen (`AAA-...`), or 3 letters + 4 digits (`AAA1234`) → **LLPIN**
2. `F` + 5 digits → **Foreign company number** (say we don't check it)
3. 21 characters → **CIN**
4. Otherwise, if it starts with `L` or `U` → **Wrong length** (report only the length)
5. Anything else → **"Not a CIN or LLPIN"**

## CIN

21 characters total. If the length is wrong, report only the length (do not check individual positions).

For every 21-character CIN, valid or not, also return the six parts, each with `label`, `positions`, `text`, `meaning`, and `ok`.

| Position | Field | Rule |
| --- | --- | --- |
| 1 | Listing | `L` = listed, `U` = unlisted. If `L` is paired with `PTC` or `OPC`, keep "Format valid" with a warning: `"Unusual: a private company marked as listed. Check the record."` |
| 2–6 | Industry code | 5 digits. Show the number only. |
| 7–8 | State code | Must match a code in the State Codes list below. |
| 9–12 | Year | 4-digit year. Invalid if before 1850 (company registration in India began in 1850) or after the current year (read from the device clock). |
| 13–15 | Company type | Must match a code in the Company Types list below. |
| 16–21 | Registration number | 6 digits. |

## State Codes

| Code(s) | State / UT |
| --- | --- |
| AN | Andaman and Nicobar |
| AP | Andhra Pradesh |
| AR | Arunachal Pradesh |
| AS | Assam |
| BR | Bihar |
| CH | Chandigarh |
| CT | Chhattisgarh |
| DN | Dadra and Nagar Haveli |
| DD | Daman and Diu |
| DL / DC | Delhi |
| GA | Goa |
| GJ | Gujarat |
| HR | Haryana |
| HP | Himachal Pradesh |
| JK | Jammu and Kashmir |
| JH | Jharkhand |
| KA | Karnataka |
| KL | Kerala |
| LH | Ladakh |
| LD | Lakshadweep |
| MP | Madhya Pradesh |
| MH / PN / MR / ME | Maharashtra |
| MN | Manipur |
| ML | Meghalaya |
| MZ | Mizoram |
| NL | Nagaland |
| OD / OR | Odisha |
| PY | Puducherry |
| PB | Punjab |
| RJ | Rajasthan |
| SK | Sikkim |
| TN / TZ | Tamil Nadu |
| TS / TG | Telangana |
| TR | Tripura |
| UP / UW | Uttar Pradesh |
| UT / UR | Uttarakhand |
| WB / WR | West Bengal |

## Company Types

| Code | Meaning |
| --- | --- |
| PTC | Private |
| PLC | Public |
| OPC | One Person Company |
| NPL | Not-for-profit (Section 8) |
| GOI | Central government company |
| SGC | State government company |
| FTC | Private, subsidiary of a foreign company |
| FLC | Public, subsidiary of a foreign company |
| GAP | Public, limited by guarantee |
| GAT | Private, limited by guarantee |
| ULL | Public, unlimited liability |
| ULT | Private, unlimited liability |

## LLPIN

- 3 letters, hyphen, 4 digits (`AAA-1234`).
- Type: LLP. Listing: not applicable.
- State, year, company type: not part of an LLPIN.
- If only the hyphen is missing, say to add it.
- `F` followed by 5 digits is a foreign company number: say we don't check it.

## Unknown Codes

Unknown state codes (positions 7–8) and unknown company type codes (positions 13–15) stay **Invalid**. Do not guess or map them to a state or entity type. A typo is likelier than a new code. The risk is rejecting a real new one, so the error message says **"not in our list"** along with the character positions.

## Sources

- Official (MoSPI, structure and type codes): https://www.mospi.gov.in/sites/default/files/publication_reports/instruction_for_filling_part-I-II_ASI_Schd16-17.pdf
- Official (PIB, Feb 2026 RoC change — confirms offices and date, not the code letters): https://pib.gov.in/PressReleasePage.aspx?PRID=2210213
- Unofficial (state codes, newer type codes): https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
