import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

const compile = (path) => ts.transpile(readFileSync(new URL(path, import.meta.url), 'utf8'), {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022
});
const asModule = (source) => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const dates = asModule(compile('../src/utils/date.ts'));
const { getReminderState } = await import(asModule(
  compile('../src/utils/reminders.ts').replace('./date', dates)
));
const daysAgo = (days) => new Date(Date.parse('2026-10-30T12:00:00Z') - days * 86400000).toISOString().slice(0, 10);
const client = { firstName: 'Anna' };
const service = (days, fields = {}) => ({
  id: `service-${days}`,
  serviceDate: daysAgo(days),
  createdAt: `${daysAgo(days)}T10:00:00Z`,
  baseColor: '',
  lengthsColor: '',
  toning: '',
  illumiaType: '',
  ...fields
});
const kinds = (services) => getReminderState(services, client, '2026-10-30').map((reminder) => reminder.kind);

test('WhatsApp reminders use the salon text and the actual days for each treatment', () => {
  const reminders = getReminderState([
    service(93, { illumiaType: 'Touch' }), service(37, { baseColor: '6' })
  ], client, '2026-10-30');
  assert.match(reminders.find(r => r.kind === 'color').message, /37 giorni dal tuo ultimo colore/);
  assert.match(reminders.find(r => r.kind === 'illumia').message, /93 giorni dal tuo ultimo trattamento I-LLUMIA/);
  for (const { message } of reminders) {
    assert.ok(message.startsWith('Ciao, siamo Lu Scapijato!\n\n'));
    assert.ok(message.includes('0765/279555'));
    assert.ok(message.endsWith('Il team Lu Scapijato 💗'));
  }
});

test('a new color clears the old reminder without a WhatsApp message', () => {
  const old = service(100, { baseColor: '6' });
  const recent = service(1, { baseColor: '7' });
  assert.deepEqual(kinds([old]), ['color']);
  assert.deepEqual(kinds([old, recent]), []);
  assert.deepEqual(kinds([recent, old]), []);
});

test('a new Illumia updates both color and Illumia dates', () => {
  const old = service(100, { baseColor: '6', illumiaType: 'Base' });
  assert.deepEqual(kinds([old, service(1, { illumiaType: 'Touch' })]), []);
});

test('a new color clears only color, including color applied to lengths', () => {
  const old = service(100, { baseColor: '6', illumiaType: 'Base' });
  assert.deepEqual(kinds([old, service(1, { lengthsColor: '7' })]), ['illumia']);
});

test('an unrelated visit or a backdated entry does not reset the treatment deadline', () => {
  const old = service(100, { baseColor: '6', illumiaType: 'Base' });
  assert.deepEqual(kinds([service(1), old]), ['color', 'illumia']);
  assert.deepEqual(kinds([service(150, { baseColor: '7' }), old]), ['color', 'illumia']);
});

test('deadlines restart at 30 and 80 days after the latest treatment', () => {
  for (const [kind, threshold, fields] of [
    ['color', 30, { baseColor: '6' }],
    ['illumia', 80, { illumiaType: 'Base' }]
  ]) {
    const old = service(200, { ...fields, reminderContactedDates: { color: daysAgo(200), [kind]: daysAgo(200) } });
    assert.deepEqual(kinds([old, service(threshold - 1, fields)]), kind === 'illumia' ? ['color'] : []);
    assert.deepEqual(kinds([old, service(threshold, fields)]), kind === 'illumia' ? ['color', 'illumia'] : [kind]);
  }
});

const at = (services, closed = false) => getReminderState(services, client, '2026-10-30', closed);
const color = (id, date, fields = {}) => service(0, { id, serviceDate: date, baseColor: '6', ...fields });
test('July 15 followed by October 28 uses the treatment date regardless of insertion order', () => {
  const july = color('july', '2026-07-15', { createdAt: '2026-10-30' });
  const october = color('october', '2026-10-28', { createdAt: '2026-10-28' });
  assert.deepEqual(at([july, october]), []);
  assert.deepEqual(at([october, july]), []);
});
test('editing the latest date, deleting it, and multiple histories recalculate from actual history', () => {
  const july = color('july', '2026-07-15');
  const latest = color('latest', '2026-10-28');
  assert.deepEqual(at([july, latest]), []);
  assert.equal(at([july, { ...latest, serviceDate: '2026-09-20' }])[0].lastServiceDate, '2026-09-20');
  assert.equal(at([july, { ...latest, serviceDate: '2026-06-01' }])[0].serviceId, 'july');
  assert.equal(at([july])[0].serviceId, 'july');
  assert.deepEqual(at([]), []);
});
test('all structured color types count; unrelated treatments do not', () => {
  for (const fields of [{ baseColor: '7' }, { lengthsColor: '8' }, { toning: '9' }, { formula: 'Balayage 7/1' },
    ...['Base', 'Touch', 'Baby', 'Ombre', 'Color'].map(illumiaType => ({ illumiaType }))]) {
    assert.deepEqual(at([color('old', '2026-07-15'), service(0, { serviceDate: '2026-10-28', ...fields })]), []);
  }
  assert.equal(at([color('old', '2026-07-15'), service(0, { serviceDate: '2026-10-28' })]).length, 1);
});
test('invalid and future dates cannot hide a valid previous treatment', () => {
  for (const date of ['invalid', '', '2026-02-30', '2027-01-01']) {
    assert.equal(at([color('valid', '2026-07-15'), color('invalid', date)])[0].serviceId, 'valid');
  }
});
test('all closure reasons survive reload, allow restoration, and do not block a new cycle', () => {
  for (const status of ['contacted', 'booked', 'ignored']) {
    const closed = color('closed', '2026-07-15', {
      reminderResolutions: { color: { status, serviceDate: '2026-07-15', closedAt: '2026-10-01' } }
    });
    const reloaded = JSON.parse(JSON.stringify(closed));
    assert.deepEqual(at([reloaded]), []);
    assert.equal(at([reloaded], true)[0].status, status);
    assert.equal(at([{ ...reloaded, reminderResolutions: {} }]).length, 1);
    assert.equal(at([reloaded, color('new', '2026-09-20')])[0].serviceId, 'new');
    assert.equal(at([{ ...reloaded, serviceDate: '2026-09-20' }]).length, 1);
  }
});
test('legacy contacted markers remain closed and new same-day service has its own cycle', () => {
  const old = color('a', '2026-07-15', { reminderContactedDates: { color: '2026-07-15' } });
  assert.deepEqual(at([old]), []);
  assert.equal(at([old], true)[0].status, 'contacted');
  assert.equal(at([old, color('b', '2026-07-15', { createdAt: '9999' })])[0].serviceId, 'b');
});
test('same input refresh never duplicates reminders and thresholds are inclusive', () => {
  const history = [color('a', '2026-09-30'), color('b', '2026-09-01')];
  for (let i = 0; i < 3; i++) {
    const reminders = at(history);
    assert.equal(reminders.length, 1);
    assert.equal(reminders[0].daysSince, 30);
  }
  assert.equal(getReminderState(history, client, '2026-10-29').length, 0);
});
