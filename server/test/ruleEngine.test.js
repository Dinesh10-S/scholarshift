import test from 'node:test';
import assert from 'node:assert/strict';
import { runHeuristicComparison } from '../src/services/ruleEngine.js';
import { parseJsonResponse } from '../src/services/adaptionService.js';

const previous = {
  pageCount: 2,
  pages: [
    { page: 1, text: 'The maximum annual family income shall not exceed INR 200,000. Applicants must have minimum academic marks of 60%.' },
    { page: 2, text: 'The last date for submitting the scholarship application is 15 December 2025. Income certificate and previous-year marksheet are required.' }
  ],
  fullText: '[PAGE 1]\nThe maximum annual family income shall not exceed INR 200,000. Applicants must have minimum academic marks of 60%.\n[PAGE 2]\nThe last date for submitting the scholarship application is 15 December 2025. Income certificate and previous-year marksheet are required.'
};
const updated = {
  pageCount: 2,
  pages: [
    { page: 1, text: 'The maximum annual family income shall not exceed INR 250,000. Applicants must have minimum academic marks of 55%.' },
    { page: 2, text: 'The last date for submitting the scholarship application is 20 December 2026. Income certificate, previous-year marksheet and bonafide certificate are required.' }
  ],
  fullText: '[PAGE 1]\nThe maximum annual family income shall not exceed INR 250,000. Applicants must have minimum academic marks of 55%.\n[PAGE 2]\nThe last date for submitting the scholarship application is 20 December 2026. Income certificate, previous-year marksheet and bonafide certificate are required.'
};

test('compares income and marks thresholds against a student profile', () => {
  const result = runHeuristicComparison({ previous, updated, profile: { income: 230000, marks: 58, applicationType: 'Fresh applicant' } });
  const income = result.changes.find(change => change.category === 'Family income threshold');
  const marks = result.changes.find(change => change.category === 'Minimum academic marks');
  assert.equal(income.changeType, 'modified');
  assert.equal(income.impact, 'potentially_affected');
  assert.equal(income.oldPage, 1);
  assert.equal(marks.changeType, 'modified');
  assert.equal(marks.impact, 'potentially_affected');
  assert.equal(marks.newPage, 1);
});

test('detects deadline changes and newly mentioned documents', () => {
  const result = runHeuristicComparison({ previous, updated, profile: { income: 180000, marks: 75, applicationType: 'Renewal applicant' } });
  const deadline = result.changes.find(change => change.category === 'Application deadline');
  const newDocument = result.changes.find(change => change.category === 'Bonafide certificate document');
  assert.equal(deadline.changeType, 'modified');
  assert.equal(deadline.oldPage, 2);
  assert.equal(newDocument.changeType, 'added');
  assert.equal(newDocument.newPage, 2);
  assert.ok(result.documents.some(document => document.name === 'Bonafide certificate' && document.newlyAdded));
});

test('parses JSON returned inside markdown fences', () => {
  const result = parseJsonResponse('```json\n{"changes":[]}\n```');
  assert.deepEqual(result, { changes: [] });
});
