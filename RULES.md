# Validation Rules

Rules for the FileSure CIN & LLPIN Checker.

## Input

- One number per line. Trim spaces, ignore case, skip blank lines.
- Never auto-correct. If a letter `O` sits where a digit should be, say so.
- Flag duplicates.
- Say "Format valid", never that the company exists.
- List every problem in a line, with character positions.

## CIN

21 characters total; if the length is wrong, say the length.

| Position | Field | Rule |
| --- | --- | --- |
| 1 | Listing | `L` = listed, `U` = unlisted |
| 2–6 | Industry code | 5 digits. Show the number only. |
| 7–8 | State code | Must match a code in the State Codes list below. |
| 9–12 | Year | 4-digit year. Invalid if after the current year (read from the device clock). Warn if before 1850. |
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

Reject unknown state codes and unknown company type codes as invalid with their exact character positions (7–8 for state, 13–15 for company type) and do not guess or map them to a state or entity type. Because MCA periodically introduces new ROC codes (such as `DC`, `MR`, `ME`, `UW`, and `WR` in February 2026) or legacy state re-codes, hard rejection prevents false positives on typos while clearly telling the user which segment failed validation against the closed rule list.

## Sources

- Official (MoSPI, structure and type codes): https://www.mospi.gov.in/sites/default/files/publication_reports/instruction_for_filling_part-I-II_ASI_Schd16-17.pdf
- Unofficial (state codes, newer type codes): https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
