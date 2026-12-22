import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { STAGES } from './stages';

test('every stage has its own name and color', () => {
  expect(STAGES.map((stage) => stage.name)).toEqual([
    'New',
    'Qualified',
    'Proposal',
    'Negotiation',
    'Won',
    'Lost',
  ]);
  expect(new Set(STAGES.map((stage) => stage.color)).size).toBe(6);
  expect(new Set(STAGES.map((stage) => stage.tone)).size).toBe(6);
});

test('the stages and their usual probabilities match the backend', () => {
  const rules = readFileSync('../backend/app/sales/deals/rules.py', 'utf8');
  const table = /USUAL_PROBABILITY = \{(.*?)\}/s.exec(rules)![1];
  const backend = [...table.matchAll(/"(\w+)": (\d+)/g)].map(([, key, value]) => [key, Number(value)]);
  expect(STAGES.map((stage) => [stage.key, stage.usualProbability])).toEqual(backend);
});
