// Pure checking logic for Indian CINs and LLPINs (no DOM code).
import { STATE_CODES, COMPANY_TYPES } from './data.js';

function cleanLine(raw) {
  return raw
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/[,;]$/, '');
}

function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

function checkDigitSegment(segment, startPos, label, rangeLabel) {
  const errors = [];

  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment[i];
    const pos = startPos + i;

    if (!isDigit(ch)) {
      if (ch === 'O') {
        errors.push(
          `Position ${pos} (O): letter O sits where a digit is expected (${label}, positions ${rangeLabel}, must be ${segment.length} digits). Do not auto-correct.`
        );
      } else {
        errors.push(
          `Position ${pos} (${ch}): ${label} (positions ${rangeLabel}) must be ${segment.length} digits.`
        );
      }
    }
  }

  return errors;
}

function checkLlpin(cleaned) {
  const errors = [];

  // Missing hyphen case: 3 letters followed directly by 4 digits (e.g. ACB4473).
  if (/^[A-Z]{3}\d{4}$/.test(cleaned)) {
    const suggested = `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`;
    errors.push(
      `Missing hyphen: add a hyphen between the 3 letters and 4 digits (${suggested}).`
    );

    return {
      kind: 'llpin',
      valid: false,
      status: 'Invalid',
      details: null,
      errors,
      warnings: [],
    };
  }

  // Hyphenated LLPIN case: starts with 3 letters + hyphen.
  const digitsPart = cleaned.slice(4);
  if (digitsPart.length !== 4) {
    errors.push(
      `Wrong length: ${cleaned.length} characters (an LLPIN must be 3 letters, a hyphen, and 4 digits).`
    );
  }

  for (let i = 0; i < digitsPart.length; i += 1) {
    const ch = digitsPart[i];
    const pos = 5 + i;

    if (!isDigit(ch)) {
      if (ch === 'O') {
        errors.push(
          `Position ${pos} (O): letter O sits where a digit is expected (LLPIN must end in 4 digits, positions 5–8). Do not auto-correct.`
        );
      } else {
        errors.push(
          `Position ${pos} (${ch}): LLPIN positions 5–8 must be digits.`
        );
      }
    }
  }

  if (errors.length > 0) {
    return {
      kind: 'llpin',
      valid: false,
      status: 'Invalid',
      details: null,
      errors,
      warnings: [],
    };
  }

  return {
    kind: 'llpin',
    valid: true,
    status: 'Format valid',
    details: {
      type: 'LLP',
      listing: 'not applicable',
      note: 'State, year, company type: not part of an LLPIN.',
    },
    errors: [],
    warnings: [],
  };
}

function checkCin(cleaned, currentYear) {
  const errors = [];
  const warnings = [];

  // Position 1: Listing status (L or U).
  const listingChar = cleaned[0];
  let listing = null;
  if (listingChar === 'L') {
    listing = 'Listed';
  } else if (listingChar === 'U') {
    listing = 'Unlisted';
  } else {
    errors.push(
      `Position 1 (${listingChar}): listing code must be L (listed) or U (unlisted).`
    );
  }

  // Positions 2–6: Industry code (5 digits).
  const industryCode = cleaned.slice(1, 6);
  errors.push(...checkDigitSegment(industryCode, 2, 'industry code', '2–6'));

  // Positions 7–8: State code.
  const stateCode = cleaned.slice(6, 8);
  const state = Object.hasOwn(STATE_CODES, stateCode)
    ? STATE_CODES[stateCode]
    : null;
  if (!state) {
    errors.push(`Positions 7–8 (${stateCode}): state code not in our list.`);
  }

  // Positions 9–12: Incorporation year (4 digits).
  const yearStr = cleaned.slice(8, 12);
  const yearDigitErrors = checkDigitSegment(yearStr, 9, 'year', '9–12');
  let year = null;
  if (yearDigitErrors.length > 0) {
    errors.push(...yearDigitErrors);
  } else {
    year = Number(yearStr);
    if (year > currentYear) {
      errors.push(
        `Positions 9–12 (${yearStr}): year is after the current year (${currentYear}).`
      );
    } else if (year < 1850) {
      warnings.push(`positions 9–12 (${yearStr}) are before 1850.`);
    }
  }

  // Positions 13–15: Company type code.
  const typeCode = cleaned.slice(12, 15);
  const companyType = Object.hasOwn(COMPANY_TYPES, typeCode)
    ? COMPANY_TYPES[typeCode]
    : null;
  if (!companyType) {
    errors.push(
      `Positions 13–15 (${typeCode}): company type code not in our list.`
    );
  }

  // Positions 16–21: Registration number (6 digits).
  const registrationNumber = cleaned.slice(15, 21);
  errors.push(
    ...checkDigitSegment(registrationNumber, 16, 'registration number', '16–21')
  );

  const valid = errors.length === 0;

  return {
    kind: 'cin',
    valid,
    status: valid ? 'Format valid' : 'Invalid',
    details: valid
      ? {
          listing,
          industryCode,
          stateCode,
          state,
          year: String(year),
          typeCode,
          companyType,
          registrationNumber,
        }
      : null,
    errors,
    warnings,
  };
}

function buildSummary(result) {
  let summary;

  if (result.kind === 'foreign') {
    return "Foreign company number: we don't check it.";
  }

  if (result.kind === 'unknown') {
    return 'Not a CIN or LLPIN.';
  }

  if (!result.valid) {
    summary = `Invalid. ${result.errors.join(' ')}`;
  } else if (result.kind === 'llpin') {
    summary =
      'Format valid. Type: LLP; Listing: not applicable; State, year, company type: not part of an LLPIN.';
  } else {
    const d = result.details;
    summary = `Format valid. Listing: ${d.listing}; Industry code: ${d.industryCode}; State: ${d.state}; Year: ${d.year}; Company type: ${d.companyType}; Registration number: ${d.registrationNumber}.`;
  }

  if (result.warnings.length > 0) {
    summary += ` Warning: ${result.warnings.join(' ')}`;
  }

  return summary;
}

export function checkList(text, currentYear = new Date().getFullYear()) {
  if (!text) {
    return [];
  }

  const lines = text.split(/\r?\n/);
  const seen = new Map();
  const results = [];

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    if (raw.trim() === '') {
      continue;
    }

    const lineNumber = i + 1;
    const cleaned = cleanLine(raw);

    let outcome;

    // Line identification order from RULES.md:
    // 1. 3 letters + hyphen, or 3 letters + 4 digits -> LLPIN
    if (/^[A-Z]{3}-/.test(cleaned) || /^[A-Z]{3}\d{4}$/.test(cleaned)) {
      outcome = checkLlpin(cleaned);
      // 2. F + 5 digits -> Foreign company number
    } else if (/^F\d{5}$/.test(cleaned)) {
      outcome = {
        kind: 'foreign',
        valid: null,
        status: 'Not checked',
        details: null,
        errors: [],
        warnings: [],
      };
      // 3. 21 characters -> CIN
    } else if (cleaned.length === 21) {
      outcome = checkCin(cleaned, currentYear);
      // 4. Otherwise, if it starts with L or U -> wrong length (length only)
    } else if (cleaned.startsWith('L') || cleaned.startsWith('U')) {
      outcome = {
        kind: 'cin',
        valid: false,
        status: 'Invalid',
        details: null,
        errors: [
          `Wrong length: ${cleaned.length} characters (a CIN must be 21 characters).`,
        ],
        warnings: [],
      };
      // 5. Anything else -> "Not a CIN or LLPIN"
    } else {
      outcome = {
        kind: 'unknown',
        valid: false,
        status: 'Invalid',
        details: null,
        errors: ['Not a CIN or LLPIN.'],
        warnings: [],
      };
    }

    let duplicateOf = null;
    if (seen.has(cleaned)) {
      duplicateOf = seen.get(cleaned);
      outcome.warnings.push(`duplicate (same as line ${duplicateOf}).`);
    } else {
      seen.set(cleaned, lineNumber);
    }

    const result = {
      line: lineNumber,
      input: raw,
      cleaned,
      ...outcome,
      duplicateOf,
    };
    result.summary = buildSummary(result);
    results.push(result);
  }

  return results;
}
