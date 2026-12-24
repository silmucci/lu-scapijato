import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const source = readFileSync(new URL('../src/utils/whatsapp.ts', import.meta.url), 'utf8');
const js = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const { getRecipients, getWhatsAppUrl } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
const clients = [
  { id: 'a', phone: '333 1234567' }, { id: 'b', phone: '+39 3331234567' },
  { id: 'c', phone: '' }, { id: 'd', phone: '3201234567' }
];

test('Italian mobiles beginning with 39 keep their local digits and match international variants', () => {
  const numbers = ['393.123.4567', '+39 393 1234567', '00393931234567', '393931234567'];
  for (const phone of numbers) assert.equal(getWhatsAppUrl(phone), 'https://wa.me/393931234567');
  assert.equal(getRecipients(numbers.map((phone, i) => ({ id: String(i), phone })), null).duplicates, 3);
  assert.equal(getWhatsAppUrl('+39'), null);
  assert.equal(getWhatsAppUrl('+44 7700 900123'), 'https://wa.me/447700900123');
});

test('all clients exclude missing and duplicate numbers', () => {
  assert.deepEqual(getRecipients(clients, null), { recipients: ['a', 'd'], invalid: 1, duplicates: 1 });
});

test('selection applies before deduplication and never falls back to all', () => {
  assert.deepEqual(getRecipients(clients, new Set(['b'])).recipients, ['b']);
  assert.deepEqual(getRecipients(clients, new Set()).recipients, []);
});
