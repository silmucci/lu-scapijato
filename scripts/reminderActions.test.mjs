import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { compiled, moduleUrl } from './testModules.mjs';
const { ReminderActions } = await import(compiled('../src/components/ReminderActions.tsx', {
  'react': import.meta.resolve('react'),
  'react/jsx-runtime': import.meta.resolve('react/jsx-runtime'),
  '../services/firebase/clientServices': moduleUrl('export const resolveReminder = async () => {};')
}));
test('manual actions are available without a phone number or opening WhatsApp', () => {
  const html = renderToStaticMarkup(createElement(ReminderActions, { clientId: 'fake', reminder: {}, onSaved() {} }));
  for (const label of ['Segna come contattata', 'Appuntamento fissato', 'Ignora promemoria']) assert.ok(html.includes(label));
});
test('closed reminders expose restoration', () => {
  const html = renderToStaticMarkup(createElement(ReminderActions, {
    clientId: 'fake', reminder: { status: 'booked' }, onSaved() {}
  }));
  assert.ok(html.includes('Ripristina promemoria'));
  assert.ok(!html.includes('Segna come contattata'));
});
