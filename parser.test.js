import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkList } from './parser.js';

const TEST_YEAR = 2026;

describe('Real Examples (test-cases.md)', () => {
  it('1: L17110MH1973PLC019786', () => {
    const [res] = checkList('L17110MH1973PLC019786', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Listing: Listed; Industry code: 17110; State: Maharashtra; Year: 1973; Company type: Public; Registration number: 019786.'
    );
  });

  it('2: U62013MH2023PTC411571', () => {
    const [res] = checkList('U62013MH2023PTC411571', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Listing: Unlisted; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571.'
    );
  });

  it('3: L19201MH1959GOI011388 (Indian Oil Corporation Limited)', () => {
    const [res] = checkList('L19201MH1959GOI011388', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Listing: Listed; Industry code: 19201; State: Maharashtra; Year: 1959; Company type: Central government company; Registration number: 011388.'
    );
  });

  it('4: ACB-4473', () => {
    const [res] = checkList('ACB-4473', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN.'
    );
  });

  it('5: U62013KA2025PTC203329', () => {
    const [res] = checkList('U62013KA2025PTC203329', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Listing: Unlisted; Industry code: 62013; State: Karnataka; Year: 2025; Company type: Private; Registration number: 203329.'
    );
  });
});

describe('Broken Versions (test-cases.md)', () => {
  it('B1: X17110MH1973PLC019786 (invalid listing code)', () => {
    const [res] = checkList('X17110MH1973PLC019786', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Position 1 \(X\)/);
  });

  it('B2: L1711OMH1973PLC019786 (letter O in industry code)', () => {
    const [res] = checkList('L1711OMH1973PLC019786', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.cleaned, 'L1711OMH1973PLC019786');
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Position 6 \(O\)/);
    assert.match(res.errors[0], /letter O/i);
  });

  it('B3: U62013XX2025PTC203329 (state code not in our list)', () => {
    const [res] = checkList('U62013XX2025PTC203329', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Positions 7–8 \(XX\)/);
    assert.match(res.errors[0], /not in our list/);
  });

  it('B4: L19201MH2099GOI011388 (year after current year)', () => {
    const [res] = checkList('L19201MH2099GOI011388', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Positions 9–12 \(2099\)/);
    assert.match(res.errors[0], /after the current year/);
  });

  it('B5: U62013MH2023XYZ411571 (company type code not in our list)', () => {
    const [res] = checkList('U62013MH2023XYZ411571', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Positions 13–15 \(XYZ\)/);
    assert.match(res.errors[0], /not in our list/);
  });

  it('B6: U62013MH2023PTC41157A (non-digit in registration number)', () => {
    const [res] = checkList('U62013MH2023PTC41157A', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Position 21 \(A\)/);
    assert.match(res.errors[0], /registration number/);
  });

  it('B7: U62013KA2025PTC20332 (wrong CIN length, reports length only)', () => {
    const [res] = checkList('U62013KA2025PTC20332', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 1);
    assert.equal(
      res.errors[0],
      'Wrong length: 20 characters (a CIN must be 21 characters).'
    );
  });

  it('B8: ACB4473 (LLPIN missing hyphen)', () => {
    const [res] = checkList('ACB4473', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.kind, 'llpin');
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /Missing hyphen/);
    assert.match(res.errors[0], /ACB-4473/);
  });
});

describe('Additional Cases (test-cases.md)', () => {
  it('A1: Duplicate (ACB-4473 twice)', () => {
    const results = checkList('ACB-4473\nACB-4473', TEST_YEAR);
    assert.equal(results.length, 2);
    assert.equal(results[0].valid, true);
    assert.equal(results[0].duplicateOf, null);
    assert.equal(results[0].warnings.length, 0);

    assert.equal(results[1].valid, true);
    assert.equal(results[1].duplicateOf, 1);
    assert.equal(
      results[1].summary,
      'Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN. Warning: duplicate (same as line 1).'
    );
  });

  it('A2: Lowercase with inner spaces', () => {
    const [res] = checkList('u62013 mh 2023 ptc 411571', TEST_YEAR);
    assert.equal(res.cleaned, 'U62013MH2023PTC411571');
    assert.equal(res.valid, true);
    assert.equal(
      res.summary,
      'Format valid. Listing: Unlisted; Industry code: 62013; State: Maharashtra; Year: 2023; Company type: Private; Registration number: 411571.'
    );
  });

  it('A3: Foreign company number (F12345)', () => {
    const [res] = checkList('F12345', TEST_YEAR);
    assert.equal(res.kind, 'foreign');
    assert.equal(res.valid, null);
    assert.equal(res.summary, "Foreign company number: we don't check it.");
  });

  it('A4: Year before 1850 (warning, still Format valid)', () => {
    const [res] = checkList('L19201MH1849GOI011388', TEST_YEAR);
    assert.equal(res.valid, true);
    assert.equal(res.warnings.length, 1);
    assert.equal(
      res.summary,
      'Format valid. Listing: Listed; Industry code: 19201; State: Maharashtra; Year: 1849; Company type: Central government company; Registration number: 011388. Warning: positions 9–12 (1849) are before 1850.'
    );
  });

  it('A5: Two errors in one line (X17110XX1973PLC019786)', () => {
    const [res] = checkList('X17110XX1973PLC019786', TEST_YEAR);
    assert.equal(res.valid, false);
    assert.equal(res.errors.length, 2);
    assert.match(res.errors[0], /Position 1 \(X\)/);
    assert.match(res.errors[1], /Positions 7–8 \(XX\)/);
    assert.match(res.errors[1], /not in our list/);
  });

  it('A6: Unrecognized input (HELLO)', () => {
    const [res] = checkList('HELLO', TEST_YEAR);
    assert.equal(res.kind, 'unknown');
    assert.equal(res.valid, false);
    assert.equal(res.summary, 'Not a CIN or LLPIN.');
  });
});
