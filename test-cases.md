# Test Cases

Expected results based on `RULES.md`. Character positions are 1-based.

## Real Examples

| # | Input | Expected Result |
| --- | --- | --- |
| 1 | `L17110MH1973PLC019786` | Format valid. Listing: Listed; Industry code: 17110; State: Maharashtra; Year: 1973; Company type: Public; Registration number: 019786. |
| 2 | `U62013MH2023PTC411571` | Format valid. Listing: Unlisted; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571. |
| 3 | `L19201MH1959GOI011388` | Format valid. Listing: Listed; Industry code: 19201; State: Maharashtra; Year: 1959; Company type: Central government company; Registration number: 011388. |
| 4 | `ACB-4473` | Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN. |
| 5 | `U62013KA2025PTC203329` | Format valid. Listing: Unlisted; Industry code: 62013; State: Karnataka; Year: 2025; Company type: Private; Registration number: 203329. |

*(Example 3 is Indian Oil Corporation Limited.)*

## Broken Versions (one thing wrong in each)

| # | Input | Base Example | What Changed | Expected Result |
| --- | --- | --- | --- | --- |
| B1 | `X17110MH1973PLC019786` | `L17110MH1973PLC019786` | Position 1 changed from `L` to `X` | Invalid. Position 1 (`X`): listing code must be `L` (listed) or `U` (unlisted). |
| B2 | `L1711OMH1973PLC019786` | `L17110MH1973PLC019786` | Position 6 changed from digit `0` to letter `O` | Invalid. Position 6 (`O`): letter `O` sits where a digit is expected (industry code, positions 2–6, must be 5 digits). Do not auto-correct. |
| B3 | `U62013XX2025PTC203329` | `U62013KA2025PTC203329` | Positions 7–8 changed from `KA` to `XX` | Invalid. Positions 7–8 (`XX`): state code not in our list. |
| B4 | `L19201MH2099GOI011388` | `L19201MH1959GOI011388` | Positions 9–12 changed from `1959` to `2099` | Invalid. Positions 9–12 (`2099`): year is after the current year (read from the device clock). |
| B5 | `U62013MH2023XYZ411571` | `U62013MH2023PTC411571` | Positions 13–15 changed from `PTC` to `XYZ` | Invalid. Positions 13–15 (`XYZ`): company type code not in our list. |
| B6 | `U62013MH2023PTC41157A` | `U62013MH2023PTC411571` | Position 21 changed from `1` to `A` | Invalid. Position 21 (`A`): registration number (positions 16–21) must be 6 digits. |
| B7 | `U62013KA2025PTC20332` | `U62013KA2025PTC203329` | Removed last digit `9` (length is 20 instead of 21) | Invalid. Wrong length: 20 characters (a CIN must be 21 characters). |
| B8 | `ACB4473` | `ACB-4473` | Removed the hyphen (`-`) | Invalid. Missing hyphen: add a hyphen between the 3 letters and 4 digits (`ACB-4473`). |

## Additional Cases

| # | Case | Input | Expected Result |
| --- | --- | --- | --- |
| A1 | Duplicate | Line 1: `ACB-4473`<br>Line 2: `ACB-4473` | Line 1: Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN.<br>Line 2: Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN. Warning: duplicate (same as line 1). |
| A2 | Lowercase with inner spaces | `u62013 mh 2023 ptc 411571` | Cleaned to `U62013MH2023PTC411571`. Format valid. Listing: Unlisted; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571. |
| A3 | Foreign company number | `F12345` | Foreign company number: we don't check it. |
| A4 | Year before 1850 | `L19201MH1849GOI011388` | Invalid. Positions 9–12 (`1849`): year is before 1850 (company registration in India began in 1850). |
| A5 | Two errors in one line | `X17110XX1973PLC019786` | Invalid. Position 1 (`X`): listing code must be `L` (listed) or `U` (unlisted). Positions 7–8 (`XX`): state code not in our list. |
| A6 | Unrecognized input | `HELLO` | Not a CIN or LLPIN. |
| A7 | Year 1850 boundary | `L19201MH1850GOI011388` | Format valid. Listing: Listed; Industry code: 19201; State: Maharashtra; Year: 1850; Company type: Central government company; Registration number: 011388. |
| A8 | Invisible char, quotes, en dash, trailing full stop | `“\u200BACB–4473”.` | Cleaned to `ACB-4473`. Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN. |
| A9 | Multiple items on one line | `U62013KA2025PTC203329, ACB-4473` | Invalid. Reports only: `More than one item on this line. Paste one number per line.` |
| A10 | Listed private/OPC company | `L62013MH2023PTC411571` | Format valid. Listing: Listed; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571. Warning: Unusual: a private company marked as listed. Check the record. |
| A11 | Six parts on 21-char CIN (valid or invalid) | `X17110XX1973PLC019786` | Returns 6 `parts` (`label`, `positions`, `text`, `meaning`, `ok`): Listing (`ok: false`), Industry code (`ok: true`), State (`ok: false`), Year (`ok: true`), Company type (`ok: true`), Registration number (`ok: true`). |
