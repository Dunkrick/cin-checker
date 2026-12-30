// Pure checking logic for Indian CINs and LLPINs (no DOM code).
import { STATE_CODES, COMPANY_TYPES } from './data.js';

const INVISIBLE_RE = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;
const QUOTE_PAIRS = [
  ['"', '"'],
  ["'", "'"],
  ['\u201C', '\u201D'],
  ['\u2018', '\u2019'],
];

function stripInvisible(raw) {
  return raw.replace(INVISIBLE_RE, '');
}

function hasMultipleItems(stripped) {
  return /\S\s*[\t,;]\s*\S/.test(stripped.trim());
}

function stripSurroundingQuotes(text) {
  let result = text;
  let stripped = true;

  while (stripped && result.length >= 2) {
    stripped = false;
    const first = result[0];
    const last = result[result.length - 1];

    for (const [open, close] of QUOTE_PAIRS) {
      if (first === open && last === close) {
        result = result.slice(1, -1);
        stripped = true;
        break;
      }
    }
  }

  return result;
}

function cleanLine(stripped) {
  let cleaned = stripped
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/[,;.]$/, '');

  cleaned = stripSurroundingQuotes(cleaned);
  cleaned = cleaned.replace(/[,;.]$/, '');

  return cleaned;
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
      parts: null,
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
      parts: null,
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
    parts: null,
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
  let listingOk = true;
  let listingMeaning;
  if (listingChar === 'L') {
    listing = 'Listed';
    listingMeaning = 'Listed';
  } else if (listingChar === 'U') {
    listing = 'Unlisted';
    listingMeaning = 'Unlisted';
  } else {
    listingOk = false;
    listingMeaning = 'Must be L (listed) or U (unlisted)';
    errors.push(
      `Position 1 (${listingChar}): listing code must be L (listed) or U (unlisted).`
    );
  }

  // Positions 2–6: Industry code (5 digits).
  const industryCode = cleaned.slice(1, 6);
  const industryErrors = checkDigitSegment(
    industryCode,
    2,
    'industry code',
    '2–6'
  );
  errors.push(...industryErrors);
  const industryOk = industryErrors.length === 0;
  const industryMeaning = industryOk
    ? industryCode
    : industryCode.includes('O')
      ? 'Must be 5 digits (contains letter O)'
      : 'Must be 5 digits';

  // Positions 7–8: State code.
  const stateCode = cleaned.slice(6, 8);
  const state = Object.hasOwn(STATE_CODES, stateCode)
    ? STATE_CODES[stateCode]
    : null;
  const stateOk = Boolean(state);
  if (!state) {
    errors.push(`Positions 7–8 (${stateCode}): state code not in our list.`);
  }
  const stateMeaning = state || 'State code not in our list';

  // Positions 9–12: Incorporation year (4 digits).
  const yearStr = cleaned.slice(8, 12);
  const yearDigitErrors = checkDigitSegment(yearStr, 9, 'year', '9–12');
  let year = null;
  let yearOk = false;
  let yearMeaning;
  if (yearDigitErrors.length > 0) {
    errors.push(...yearDigitErrors);
    yearMeaning = yearStr.includes('O')
      ? 'Must be 4 digits (contains letter O)'
      : 'Must be 4 digits';
  } else {
    year = Number(yearStr);
    if (year > currentYear) {
      yearMeaning = `After current year (${currentYear})`;
      errors.push(
        `Positions 9–12 (${yearStr}): year is after the current year (${currentYear}).`
      );
    } else if (year < 1850) {
      yearMeaning =
        'Before 1850 (company registration in India began in 1850)';
      errors.push(
        `Positions 9–12 (${yearStr}): year is before 1850 (company registration in India began in 1850).`
      );
    } else {
      yearOk = true;
      yearMeaning = yearStr;
    }
  }

  // Positions 13–15: Company type code.
  const typeCode = cleaned.slice(12, 15);
  const companyType = Object.hasOwn(COMPANY_TYPES, typeCode)
    ? COMPANY_TYPES[typeCode]
    : null;
  const typeOk = Boolean(companyType);
  if (!companyType) {
    errors.push(
      `Positions 13–15 (${typeCode}): company type code not in our list.`
    );
  }
  const typeMeaning = companyType || 'Company type code not in our list';

  // Unusual combination: L with PTC or OPC stays Format valid with a warning.
  if (listingChar === 'L' && (typeCode === 'PTC' || typeCode === 'OPC')) {
    warnings.push(
      'Unusual: a private company marked as listed. Check the record.'
    );
  }

  // Positions 16–21: Registration number (6 digits).
  const registrationNumber = cleaned.slice(15, 21);
  const regErrors = checkDigitSegment(
    registrationNumber,
    16,
    'registration number',
    '16–21'
  );
  errors.push(...regErrors);
  const regOk = regErrors.length === 0;
  const regMeaning = regOk
    ? registrationNumber
    : registrationNumber.includes('O')
      ? 'Must be 6 digits (contains letter O)'
      : 'Must be 6 digits';

  const parts = [
    {
      label: 'Listing',
      positions: '1',
      text: listingChar,
      meaning: listingMeaning,
      ok: listingOk,
    },
    {
      label: 'Industry code',
      positions: '2–6',
      text: industryCode,
      meaning: industryMeaning,
      ok: industryOk,
    },
    {
      label: 'State',
      positions: '7–8',
      text: stateCode,
      meaning: stateMeaning,
      ok: stateOk,
    },
    {
      label: 'Year',
      positions: '9–12',
      text: yearStr,
      meaning: yearMeaning,
      ok: yearOk,
    },
    {
      label: 'Company type',
      positions: '13–15',
      text: typeCode,
      meaning: typeMeaning,
      ok: typeOk,
    },
    {
      label: 'Registration number',
      positions: '16–21',
      text: registrationNumber,
      meaning: regMeaning,
      ok: regOk,
    },
  ];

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
    parts,
    errors,
    warnings,
  };
}

function buildSummary(result) {
  let summary;

  if (result.kind === 'multiple') {
    return 'More than one item on this line. Paste one number per line.';
  }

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
    const stripped = stripInvisible(raw);
    if (stripped.trim() === '') {
      continue;
    }

    const lineNumber = i + 1;

    // Check before removing spaces: tab, comma or semicolon between other text.
    if (hasMultipleItems(stripped)) {
      const result = {
        line: lineNumber,
        input: raw,
        cleaned: stripped.trim(),
        kind: 'multiple',
        valid: false,
        status: 'Invalid',
        details: null,
        parts: null,
        errors: ['More than one item on this line. Paste one number per line.'],
        warnings: [],
        duplicateOf: null,
      };
      result.summary = buildSummary(result);
      results.push(result);
      continue;
    }

    const cleaned = cleanLine(stripped);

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
        parts: null,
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
        parts: null,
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
        parts: null,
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
