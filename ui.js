// Connects the page UI to the pure checking logic in parser.js.
// All user-provided text is inserted with textContent (never innerHTML).
import { checkList } from './parser.js';

const PAGE_SIZE = 200;

const EXAMPLE_LIST = [
  'U62013KA2025PTC203329',
  'L19201MH1959GOI011388',
  'ACB-4473',
  'L1711OMH1973PLC019786',
  'U62013XX2025PTC203329',
  'L62013MH2023PTC411571',
  'ACB4473',
  'F12345',
  'ACB-4473',
  'HELLO',
].join('\n');

const inputEl = document.getElementById('numbers-input');
const checkBtn = document.getElementById('check-btn');
const exampleBtn = document.getElementById('example-btn');
const summarySection = document.getElementById('summary-section');
const countValidEl = document.getElementById('count-valid');
const countInvalidEl = document.getElementById('count-invalid');
const countNotCheckedEl = document.getElementById('count-not-checked');
const invalidOnlyToggle = document.getElementById('invalid-only-toggle');
const liveStatusEl = document.getElementById('live-status');
const messageBox = document.getElementById('message-box');
const resultsMeta = document.getElementById('results-meta');
const resultsList = document.getElementById('results-list');
const showMoreWrap = document.getElementById('show-more-wrap');
const showMoreBtn = document.getElementById('show-more-btn');

let allResults = [];
let visibleLimit = PAGE_SIZE;

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  if (text !== undefined) {
    el.textContent = text;
  }
  return el;
}

function getSummaryLine(result) {
  if (result.kind === 'cin') {
    if (result.details) {
      const d = result.details;
      return `Company, ${d.listing}, ${d.state}, ${d.year}, ${d.companyType}`;
    }
    if (!result.parts) {
      return `Possible CIN, wrong length (${result.cleaned.length} chars)`;
    }
    const count = result.errors.length;
    return `Company, ${count} ${count === 1 ? 'problem' : 'problems'} found`;
  }
  if (result.kind === 'llpin') {
    if (result.valid) {
      return 'LLP, listing not applicable';
    }
    if (result.errors[0] && result.errors[0].startsWith('Missing hyphen:')) {
      return 'LLP, missing hyphen';
    }
    const count = result.errors.length;
    return `LLP, ${count} ${count === 1 ? 'problem' : 'problems'} found`;
  }
  if (result.kind === 'foreign') {
    return 'Foreign company, not checked';
  }
  if (result.kind === 'multiple') {
    return 'More than one item on this line';
  }
  return 'Not a CIN or LLPIN';
}

function getStatusInfo(result) {
  if (result.valid === true) {
    return {
      cardClass: 'is-valid',
      badgeClass: 'status-valid',
      symbol: '\u2713',
      text: 'Format valid',
    };
  }
  if (result.valid === false) {
    return {
      cardClass: 'is-invalid',
      badgeClass: 'status-invalid',
      symbol: '\u2715',
      text: 'Invalid',
    };
  }
  return {
    cardClass: 'is-not-checked',
    badgeClass: 'status-not-checked',
    symbol: '\u2014',
    text: 'Not checked',
  };
}

function buildFact(label, value) {
  const item = makeEl('div', 'fact-item');
  item.append(
    makeEl('span', 'fact-label', label),
    makeEl('span', 'fact-value', value)
  );
  return item;
}

function buildPartsGrid(parts) {
  const grid = makeEl('div', 'cin-parts');
  grid.setAttribute('role', 'list');
  grid.setAttribute('aria-label', 'CIN breakdown');

  parts.forEach((part, index) => {
    const tile = makeEl(
      'div',
      part.ok ? `part-tile part-${index}` : 'part-tile part-error'
    );
    tile.setAttribute('role', 'listitem');

    const head = makeEl('div', 'part-head');
    const title = makeEl('span', '', `${part.label} `);
    title.append(makeEl('span', 'part-pos', `(${part.positions})`));

    const flag = makeEl('span', 'part-flag', part.ok ? '\u2713' : '\u2715');
    flag.setAttribute('aria-label', part.ok ? 'Valid part' : 'Invalid part');

    head.append(title, flag);

    tile.append(head, makeEl('span', 'part-code', part.text));

    if (part.meaning !== part.text) {
      tile.append(makeEl('span', 'part-meaning', part.meaning));
    }

    grid.append(tile);
  });

  return grid;
}

function buildCalloutList(messages, kind) {
  const list = makeEl('ul', 'callout-list');
  const isError = kind === 'error';

  for (const message of messages) {
    const item = makeEl(
      'li',
      isError ? 'callout-item callout-error' : 'callout-item callout-warning'
    );
    const icon = makeEl('span', 'callout-icon', isError ? '\u2715' : '\u26A0');
    icon.setAttribute('aria-hidden', 'true');

    const prefix = isError ? 'Problem: ' : 'Warning: ';
    const body = makeEl('span', '');
    body.append(makeEl('strong', '', prefix), document.createTextNode(message));

    item.append(icon, body);
    list.append(item);
  }

  return list;
}

function buildResultCard(result) {
  const status = getStatusInfo(result);
  const li = makeEl('li', 'result-item');
  const details = makeEl('details', `card result-card ${status.cardClass}`);

  // Invalid rows and rows with warnings start open.
  if (result.valid === false || result.warnings.length > 0) {
    details.open = true;
  }

  // Collapsed summary row
  const summary = makeEl('summary', 'result-summary');

  const top = makeEl('div', 'summary-top');
  const left = makeEl('div', 'summary-left');
  left.append(makeEl('span', 'line-num', `Line ${result.line}`));

  const badge = makeEl('span', `status-badge ${status.badgeClass}`);
  const badgeSymbol = makeEl('span', '', status.symbol);
  badgeSymbol.setAttribute('aria-hidden', 'true');
  badge.append(badgeSymbol, document.createTextNode(` ${status.text}`));
  left.append(badge);

  const chevron = makeEl('span', 'summary-chevron', '\u25B8');
  chevron.setAttribute('aria-hidden', 'true');

  top.append(left, chevron);

  const code = makeEl('span', 'result-code', result.cleaned);
  const desc = makeEl('span', 'summary-desc', getSummaryLine(result));

  summary.append(top, code, desc);
  details.append(summary);

  // Expanded details body
  const body = makeEl('div', 'result-body');

  const trimmedRaw = result.input.trim();
  if (trimmedRaw !== result.cleaned && result.kind !== 'multiple') {
    const orig = makeEl('p', 'result-original', 'As pasted: ');
    orig.append(makeEl('span', '', trimmedRaw));
    body.append(orig);
  }

  // Six-part CIN visual breakdown (for every 21-char CIN, valid or invalid)
  if (result.parts) {
    body.append(buildPartsGrid(result.parts));
  }

  // Key details for valid LLP (LLPIN) or note for foreign company
  if (result.kind === 'llpin' && result.details) {
    const facts = makeEl('div', 'facts-list');
    facts.append(
      buildFact('Type', result.details.type),
      buildFact('Listing', result.details.listing),
      buildFact('State, year, company type', 'Not part of an LLPIN')
    );
    body.append(facts);
  } else if (result.kind === 'foreign') {
    body.append(
      makeEl('p', 'note-text', "Foreign company number: we don't check it.")
    );
  }

  // Plain-word errors and warnings (duplicate appears once here as a warning)
  if (result.errors.length > 0) {
    body.append(buildCalloutList(result.errors, 'error'));
  }
  if (result.warnings.length > 0) {
    body.append(buildCalloutList(result.warnings, 'warning'));
  }

  details.append(body);
  li.append(details);
  return li;
}

function showMessage(title, detail) {
  messageBox.textContent = '';
  const p = makeEl('p', '');
  p.style.margin = '0';
  if (title) {
    p.append(makeEl('strong', '', title), document.createTextNode(' '));
  }
  p.append(document.createTextNode(detail));
  messageBox.append(p);
  messageBox.hidden = false;
}

function hideMessage() {
  messageBox.hidden = true;
  messageBox.textContent = '';
}

function updateCounts() {
  let validCount = 0;
  let invalidCount = 0;
  let notCheckedCount = 0;

  for (const result of allResults) {
    if (result.valid === true) {
      validCount += 1;
    } else if (result.valid === false) {
      invalidCount += 1;
    } else {
      notCheckedCount += 1;
    }
  }

  countValidEl.textContent = String(validCount);
  countInvalidEl.textContent = String(invalidCount);
  countNotCheckedEl.textContent = String(notCheckedCount);

  return { validCount, invalidCount, notCheckedCount };
}

function renderResults() {
  resultsList.textContent = '';
  hideMessage();

  const invalidOnly = invalidOnlyToggle.checked;
  const filtered = invalidOnly
    ? allResults.filter((item) => item.valid === false)
    : allResults;

  if (filtered.length === 0) {
    resultsMeta.hidden = true;
    showMoreWrap.hidden = true;
    if (invalidOnly && allResults.length > 0) {
      showMessage(
        'No invalid lines.',
        'Every checked line passed format validation or was not checked.'
      );
    }
    return;
  }

  const slice = filtered.slice(0, visibleLimit);
  const fragment = document.createDocumentFragment();
  for (const result of slice) {
    fragment.append(buildResultCard(result));
  }
  resultsList.append(fragment);

  const remaining = filtered.length - slice.length;
  if (invalidOnly) {
    resultsMeta.textContent = `Showing ${slice.length} of ${filtered.length} invalid lines (${allResults.length} total checked).`;
  } else {
    resultsMeta.textContent = `Showing ${slice.length} of ${allResults.length} checked lines.`;
  }
  resultsMeta.hidden = false;

  if (remaining > 0) {
    const nextBatch = Math.min(PAGE_SIZE, remaining);
    showMoreBtn.textContent = `Show more (${nextBatch} of ${remaining} remaining)`;
    showMoreWrap.hidden = false;
  } else {
    showMoreWrap.hidden = true;
  }
}

function scrollToTarget(el) {
  if (!el || el.hidden) {
    return;
  }
  const reduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({
    behavior: reduced ? 'auto' : 'smooth',
    block: 'start',
  });
}

function runCheck() {
  const rawText = inputEl.value;
  visibleLimit = PAGE_SIZE;
  resultsList.textContent = '';
  resultsMeta.hidden = true;
  showMoreWrap.hidden = true;

  if (rawText.length === 0) {
    allResults = [];
    summarySection.hidden = true;
    showMessage(
      'Nothing pasted yet.',
      'Paste one or more Indian CINs or LLPINs into the box above, or click "Try an example".'
    );
    liveStatusEl.textContent = 'Nothing pasted yet.';
    scrollToTarget(messageBox);
    return;
  }

  const results = checkList(rawText);

  if (results.length === 0) {
    allResults = [];
    summarySection.hidden = true;
    showMessage(
      'Only blank lines found.',
      'Paste at least one CIN or LLPIN (one per line) and select "Check numbers".'
    );
    liveStatusEl.textContent = 'Only blank lines found.';
    scrollToTarget(messageBox);
    return;
  }

  allResults = results;
  summarySection.hidden = false;
  const counts = updateCounts();
  renderResults();

  liveStatusEl.textContent = `Checked ${allResults.length} lines: ${counts.validCount} valid, ${counts.invalidCount} invalid, ${counts.notCheckedCount} not checked.`;
  scrollToTarget(summarySection);
}

checkBtn.addEventListener('click', runCheck);

exampleBtn.addEventListener('click', () => {
  inputEl.value = EXAMPLE_LIST;
  invalidOnlyToggle.checked = false;
  runCheck();
});

invalidOnlyToggle.addEventListener('change', () => {
  visibleLimit = PAGE_SIZE;
  renderResults();
});

showMoreBtn.addEventListener('click', () => {
  visibleLimit += PAGE_SIZE;
  renderResults();
});

inputEl.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    runCheck();
  }
});
