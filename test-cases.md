# Test Cases

Expected results based on `RULES.md`. Character positions are 1-based.

## Real Examples (checked on filesure.in)

| # | Input | Expected Result |
| --- | --- | --- |
| 1 | `L17110MH1973PLC019786` | Format valid. Listing: Listed; Industry code: 17110; State: Maharashtra; Year: 1973; Company type: Public; Registration number: 019786. |
| 2 | `U62013MH2023PTC411571` | Format valid. Listing: Unlisted; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571. |
| 3 | `U46909DL2026PTC554593` | Format valid. Listing: Unlisted; Industry code: 46909; State: Delhi; Year: 2026; Company type: Private; Registration number: 554593. |
| 4 | `ACB-7596` | Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN. |
| 5 | `U62013KA2025PTC203329` | Format valid. Listing: Unlisted; Industry code: 62013; State: Karnataka; Year: 2025; Company type: Private; Registration number: 203329. |

## Broken Versions (one thing wrong in each)

| # | Input | Base Example | What Changed | Expected Result |
| --- | --- | --- | --- | --- |
| B1 | `X17110MH1973PLC019786` | `L17110MH1973PLC019786` | Position 1 changed from `L` to `X` | Invalid. Position 1 (`X`): listing code must be `L` (listed) or `U` (unlisted). |
| B2 | `L1711OMH1973PLC019786` | `L17110MH1973PLC019786` | Position 6 changed from digit `0` to letter `O` | Invalid. Position 6 (`O`): letter `O` sits where a digit is expected (industry code, positions 2–6, must be 5 digits). Do not auto-correct. |
| B3 | `U62013XX2025PTC203329` | `U62013KA2025PTC203329` | Positions 7–8 changed from `KA` to `XX` | Invalid. Positions 7–8 (`XX`): unknown state code. Rejected without guessing. |
| B4 | `U46909DL2099PTC554593` | `U46909DL2026PTC554593` | Positions 9–12 changed from `2026` to `2099` | Invalid. Positions 9–12 (`2099`): year is after the current year (read from the device clock). |
| B5 | `U62013MH2023XYZ411571` | `U62013MH2023PTC411571` | Positions 13–15 changed from `PTC` to `XYZ` | Invalid. Positions 13–15 (`XYZ`): unknown company type code. Rejected without guessing. |
| B6 | `U62013MH2023PTC41157A` | `U62013MH2023PTC411571` | Position 21 changed from `1` to `A` | Invalid. Position 21 (`A`): registration number (positions 16–21) must be 6 digits. |
| B7 | `U62013KA2025PTC20332` | `U62013KA2025PTC203329` | Removed last digit `9` (length is 20 instead of 21) | Invalid. Wrong length: 20 characters (a CIN must be 21 characters). |
| B8 | `ACB7596` | `ACB-7596` | Removed the hyphen (`-`) | Invalid. Missing hyphen: add a hyphen between the 3 letters and 4 digits (`ACB-7596`). |
