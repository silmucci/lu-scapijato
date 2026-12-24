import assert from 'node:assert/strict';
import test from 'node:test';
import { compiled, moduleUrl } from './testModules.mjs';
const calls = [], subscriptions = [];
const deletedField = '__DELETE_FIELD__';
globalThis.__storageTest = {
  collection: (_, ...path) => path.join('/'), doc: (_, ...path) => path.join('/'),
  query: (ref) => ref, orderBy: () => null, serverTimestamp: () => 'timestamp',
  addDoc: async (ref, data) => { calls.push({ type: 'add', ref, data }); return { id: 'new' }; },
  updateDoc: async (ref, data) => { calls.push({ type: 'update', ref, data }); },
  deleteDoc: async ref => { calls.push({ type: 'delete', ref }); },
  deleteField: () => deletedField,
  getDocsFromServer: async ref => { calls.push({ type: 'serverRead', ref }); return { docs: [] }; },
  getDocFromServer: async () => ({ exists: () => false }),
  onSnapshot: (ref, options, callback, error) => {
    subscriptions.push({ ref, options, callback, error }); return () => {};
  }
};
const firestore = moduleUrl(`export const {
  collection,doc,query,orderBy,serverTimestamp,addDoc,updateDoc,deleteDoc,deleteField,
  getDocsFromServer,getDocFromServer,onSnapshot
} = globalThis.__storageTest;`);
const storage = await import(compiled('../src/services/firebase/clientServices.ts', {
  'firebase/firestore': firestore,
  '../../utils/async': moduleUrl('export const withTimeout = p => p;'),
  '../../utils/firebase': moduleUrl('export const timestampToIso = value => value ?? "";'),
  './config': moduleUrl('export const db = {};')
}));
test('closure writes only reminder metadata on the existing service, with each reason', async () => {
  for (const status of ['contacted', 'booked', 'ignored']) {
    calls.length = 0;
    await storage.resolveReminder('fake-client', 'fake-service', 'color', '2026-07-15', status);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].ref, 'clients/fake-client/services/fake-service');
    assert.equal(calls[0].type, 'update');
    assert.equal(calls[0].data['reminderResolutions.color'].status, status);
    assert.equal(calls[0].data['reminderResolutions.color'].serviceDate, '2026-07-15');
    assert.deepEqual(Object.keys(calls[0].data).sort(), ['reminderContactedDates.color', 'reminderResolutions.color']);
  }
});
test('restoring clears modern and legacy markers; WhatsApp uses the same persistent closure', async () => {
  calls.length = 0;
  await storage.resolveReminder('c', 's', 'illumia', '2026-07-15', null);
  assert.deepEqual(calls[0].data, {
    'reminderResolutions.illumia': deletedField, 'reminderContactedDates.illumia': deletedField
  });
  await storage.markReminderContacted('c', 's', 'color', '2026-07-15');
  assert.equal(calls[1].data['reminderResolutions.color'].status, 'contacted');
});
test('server reads and snapshot mapping preserve resolution data and ignore stale cache', async () => {
  calls.length = 0;
  await storage.fetchClientServices('c'); assert.equal(calls[0].type, 'serverRead');
  const seen = [];
  storage.subscribeClientServices('c', services => seen.push(services), assert.fail);
  const subscription = subscriptions.at(-1);
  const resolution = { color: { serviceDate: '2026-07-15', status: 'booked', closedAt: '2026-10-01' } };
  const docs = [{ id: 's', data: () => ({ serviceDate: '2026-07-15', reminderResolutions: resolution }) }];
  subscription.callback({ metadata: { fromCache: true }, docs }); assert.equal(seen.length, 0);
  subscription.callback({ metadata: { fromCache: false }, docs });
  assert.deepEqual(seen[0][0].reminderResolutions, resolution);
});
test('service deletion removes only the selected service', async () => {
  calls.length = 0; await storage.deleteClientService('c', 's');
  assert.deepEqual(calls, [{ type: 'delete', ref: 'clients/c/services/s' }]);
});
