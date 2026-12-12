const moneyPattern = /(?:₹|rs\.?|inr\s*)\s*([\d,]+(?:\.\d+)?)\s*(lakh|lac|lakhs|crore|cr)?/i;
const percentPattern = /(\d+(?:\.\d+)?)\s*%/;

function normalizeMoney(match) {
  if (!match) return null;
  const number = Number(String(match[1]).replace(/,/g, ''));
  const unit = (match[2] || '').toLowerCase();
  if (!Number.isFinite(number)) return null;
  if (unit.startsWith('lakh') || unit.startsWith('lac')) return number * 100000;
  if (unit === 'crore' || unit === 'cr') return number * 10000000;
  return number;
}

function extractThreshold(text, kind) {
  const lower = text.toLowerCase();
  const isIncome = kind === 'income';
  const relevant = lower.split(/[.!?;\n]/).filter((s) => isIncome
    ? /(income|family|parent|guardian)/.test(s) && /(maximum|not exceed|below|less than|up to|limit)/.test(s)
    : /(mark|percentage|score|aggregate|academic)/.test(s) && /(minimum|at least|above|not less|threshold)/.test(s));
  for (const sentence of relevant) {
    if (isIncome) {
      const match = sentence.match(moneyPattern);
      const value = normalizeMoney(match);
      if (value !== null) return { value, quote: sentence.trim() };
    } else {
      const match = sentence.match(percentPattern);
      if (match) return { value: Number(match[1]), quote: sentence.trim() };
    }
  }
  return null;
}

function flattenPages(doc) {
  return doc.pages.map((p) => ({ ...p, text: p.text || '' }));
}


function extractDeadline(doc) {
  const keyword = /(last date|deadline|closing date|application closes|submit.*by|apply.*by)/i;
  for (const page of flattenPages(doc)) {
    const sentences = page.text.split(/(?<=[.!?])\s+|\n/).map(s => s.trim()).filter(Boolean);
    const sentence = sentences.find(s => keyword.test(s));
    if (sentence) return { quote: sentence, page: page.page };
  }
  return null;
}

function findDocumentMentions(doc) {
  const terms = [
    ['income certificate', 'Income certificate'],
    ['bonafide certificate', 'Bonafide certificate'],
    ['domicile certificate', 'Domicile certificate'],
    ['community certificate', 'Community certificate'],
    ['caste certificate', 'Caste certificate'],
    ['marksheet', 'Marksheet'],
    ['bank passbook', 'Bank passbook'],
    ['disability certificate', 'Disability certificate'],
    ['admission proof', 'Admission proof'],
    ['fee receipt', 'Fee receipt']
  ];
  const found = new Map();
  for (const page of flattenPages(doc)) {
    const lower = page.text.toLowerCase();
    for (const [needle, label] of terms) {
      if (lower.includes(needle) && !found.has(label)) found.set(label, page.page);
    }
  }
  return [...found.entries()].map(([name, page]) => ({ name, page }));
}

export function runHeuristicComparison({ previous, updated, profile }) {
  const changes = [];
  for (const [kind, category, label, studentField] of [
    ['income', 'Family income threshold', 'Maximum family income', 'income'],
    ['marks', 'Minimum academic marks', 'Minimum marks', 'marks']
  ]) {
    const oldRule = extractThreshold(previous.fullText, kind);
    const newRule = extractThreshold(updated.fullText, kind);
    if (!oldRule && !newRule) continue;
    const oldText = oldRule ? `${label}: ${kind === 'income' ? `₹${oldRule.value.toLocaleString('en-IN')}` : `${oldRule.value}%`}` : 'Not identified in previous notification';
    const newText = newRule ? `${label}: ${kind === 'income' ? `₹${newRule.value.toLocaleString('en-IN')}` : `${newRule.value}%`}` : 'Not identified in updated notification';
    let impact = 'needs_verification';
    let explanation = 'A potential threshold was extracted. Review the source text and any exceptions before relying on this result.';
    if (oldRule && newRule && Number.isFinite(Number(profile[studentField]))) {
      const oldMet = kind === 'income' ? profile.income <= oldRule.value : profile.marks >= oldRule.value;
      const newMet = kind === 'income' ? profile.income <= newRule.value : profile.marks >= newRule.value;
      impact = oldMet === newMet ? 'no_apparent_impact' : 'potentially_affected';
      explanation = oldMet === newMet
        ? 'The profile has the same result against both extracted thresholds.'
        : 'The profile result changes between the old and updated threshold. Check any exceptions and other criteria.';
    }
    changes.push({
      category, changeType: !oldRule ? 'added' : !newRule ? 'removed' : oldRule.value === newRule.value ? 'unchanged' : 'modified',
      previous: oldText, updated: newText, severity: 'important', impact, explanation,
      recommendedAction: 'Review the cited notification text and verify any scheme-specific exceptions.',
      oldPage: oldRule ? findPageForQuote(previous, oldRule.quote) : null,
      newPage: newRule ? findPageForQuote(updated, newRule.quote) : null,
      oldQuote: oldRule?.quote || '', newQuote: newRule?.quote || '', confidence: 0.65
    });
  }

  const oldDeadline = extractDeadline(previous);
  const newDeadline = extractDeadline(updated);
  if (oldDeadline || newDeadline) {
    const same = oldDeadline && newDeadline && oldDeadline.quote.toLowerCase() === newDeadline.quote.toLowerCase();
    changes.push({
      category: 'Application deadline',
      changeType: !oldDeadline ? 'added' : !newDeadline ? 'removed' : same ? 'unchanged' : 'modified',
      previous: oldDeadline?.quote || 'No deadline clause identified in previous notification',
      updated: newDeadline?.quote || 'No deadline clause identified in updated notification',
      severity: 'important', impact: 'needs_verification',
      explanation: 'A deadline clause was identified. Verify the exact date, time, time zone, extension notices and scheme-specific exceptions on the official portal.',
      recommendedAction: 'Open the official application portal and confirm the currently operative deadline.',
      oldPage: oldDeadline?.page ?? null, newPage: newDeadline?.page ?? null,
      oldQuote: oldDeadline?.quote || '', newQuote: newDeadline?.quote || '', confidence: 0.6
    });
  }

  const oldDocs = findDocumentMentions(previous);
  const newDocs = findDocumentMentions(updated);
  const oldNames = new Set(oldDocs.map((d) => d.name));
  const newNames = new Set(newDocs.map((d) => d.name));
  for (const doc of newDocs) {
    const added = !oldNames.has(doc.name);
    changes.push({
      category: `${doc.name} document`, changeType: added ? 'added' : 'unchanged',
      previous: added ? 'Not identified in previous notification' : `${doc.name} mentioned`,
      updated: `${doc.name} mentioned in updated notification`, severity: added ? 'important' : 'informational',
      impact: 'needs_verification', explanation: 'The document name appears in the extracted text. Its mandatory or conditional status must be confirmed from the complete clause.',
      recommendedAction: 'Review the full document requirement and determine whether it applies to your applicant category.',
      oldPage: oldDocs.find((d) => d.name === doc.name)?.page ?? null, newPage: doc.page,
      oldQuote: '', newQuote: '', confidence: 0.45
    });
  }
  for (const doc of oldDocs) {
    if (!newNames.has(doc.name)) {
      changes.push({
        category: `${doc.name} document`, changeType: 'removed', previous: `${doc.name} mentioned in previous notification`,
        updated: 'Not identified in updated notification', severity: 'informational', impact: 'needs_verification',
        explanation: 'The document name was not found in the extracted updated text. This does not prove the requirement was removed; inspect the full notification.',
        recommendedAction: 'Verify whether the document is still required in the updated official instructions.',
        oldPage: doc.page, newPage: null, oldQuote: '', newQuote: '', confidence: 0.35
      });
    }
  }

  if (!changes.length) {
    changes.push({
      category: 'No rule-level changes confidently detected', changeType: 'unchanged',
      previous: 'No threshold or known document requirement was confidently extracted.', updated: 'No threshold or known document requirement was confidently extracted.',
      severity: 'informational', impact: 'needs_verification',
      explanation: 'The local extraction fallback is limited to common income, marks and document terms. Add an Adaption API key for semantic comparison or review the documents manually.',
      recommendedAction: 'Check the original official notifications manually.', oldPage: null, newPage: null, oldQuote: '', newQuote: '', confidence: 0.2
    });
  }

  const oldDocNames = new Set(oldDocs.map((d) => d.name));
  const documents = newDocs.map((doc) => ({
    name: doc.name,
    kind: 'recommended',
    reason: 'This document name appears in the updated notification. Review the full clause to determine whether it is mandatory or conditional.',
    page: doc.page,
    newlyAdded: !oldDocNames.has(doc.name)
  }));

  return {
    summary: `Local extraction identified ${changes.length} potential policy findings. These require manual verification because AI semantic analysis is not configured.`,
    changes, documents,
    actionPlan: ['Review every cited clause in the updated official notification.', 'Confirm applicant-category exceptions and conditions.', 'Verify the final requirements with the scholarship authority before applying.'],
    limitations: ['AI semantic comparison was not run because ADAPTION_API_KEY is not configured.', 'The fallback extracts only common numeric thresholds and document mentions; it can miss tables, footnotes, paraphrased rules and exceptions.']
  };
}

function findPageForQuote(doc, quote) {
  const normalize = (value) => String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const target = normalize(quote);
  const page = flattenPages(doc).find((p) => normalize(p.text).includes(target));
  return page?.page ?? null;
}
