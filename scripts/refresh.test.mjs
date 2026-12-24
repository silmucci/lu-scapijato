import assert from 'node:assert/strict';
import test from 'node:test';
import { compiled, moduleUrl } from './testModules.mjs';
const { startAutoRefresh, REFRESH_INTERVAL_MS } = await import(compiled('../src/utils/autoRefresh.ts'));
function surface() {
  const listeners = new Map();
  return {
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
    fire(name) { listeners.get(name)?.(); }, listeners
  };
}
test('refresh every 100 seconds, on foreground, focus and reconnection; clean up all handlers', () => {
  let interval, delay, cleared;
  globalThis.window = { ...surface(), setInterval(fn, ms) { interval = fn; delay = ms; return 42; },
    clearInterval(id) { cleared = id; } };
  globalThis.document = { ...surface(), visibilityState: 'visible' };
  let refreshes = 0;
  const stop = startAutoRefresh(() => refreshes++);
  assert.equal(REFRESH_INTERVAL_MS, 100000);
  assert.equal(delay, 100000);
  interval(); assert.equal(refreshes, 1);
  document.visibilityState = 'hidden'; interval(); document.fire('visibilitychange');
  assert.equal(refreshes, 1);
  document.visibilityState = 'visible'; document.fire('visibilitychange');
  window.fire('focus'); window.fire('online'); assert.equal(refreshes, 4);
  stop(); assert.equal(cleared, 42);
  assert.equal(window.listeners.size, 0); assert.equal(document.listeners.size, 0);
});

const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
test('live history handles add/edit/delete, rejects stale responses, polls, and cleans up on reopening', async () => {
  const state = []; const effects = [];
  const listeners = new Map(); const pending = [];
  let stopped = 0, unsubscribed = 0, refresh;
  globalThis.__historyTest = {
    state, effects, listeners, pending,
    useState(initial) { const index = state.length; state.push(initial); return [initial, value => {
      state[index] = typeof value === 'function' ? value(state[index]) : value;
    }]; },
    useEffect(fn) { effects.push(fn); }, useRef(value) { return { current: value }; }, useCallback(fn) { return fn; },
    subscribe(id, onData, onError) { listeners.set(id, { onData, onError }); return () => { unsubscribed++; listeners.delete(id); }; },
    fetch(id) { return new Promise((resolve, reject) => pending.push({ id, resolve, reject })); },
    start(fn) { refresh = fn; return () => stopped++; }
  };
  const react = moduleUrl('const h = globalThis.__historyTest; export const {useState,useEffect,useRef,useCallback} = h;');
  const firebase = moduleUrl('const h = globalThis.__historyTest; export const subscribeClientServices=h.subscribe, fetchClientServices=h.fetch;');
  const auto = moduleUrl('export const startAutoRefresh=globalThis.__historyTest.start;');
  const { useServicesByClient } = await import(compiled('../src/hooks/useServicesByClient.ts', {
    react, '../services/firebase/clientServices': firebase, '../utils/autoRefresh': auto
  }));
  const hook = useServicesByClient(['client', 'client']);
  const cleanup = effects[0]();
  assert.equal(listeners.size, 1); assert.equal(pending.length, 1);
  const old = { id: 'old' }, recent = { id: 'new' };
  listeners.get('client').onData([old, recent]);
  pending.shift().resolve([old]); await flush();
  assert.deepEqual(state[0].client, [old, recent]); // Late fetch cannot revert the new color.
  listeners.get('client').onData([{ ...recent, serviceDate: '2026-10-28' }]);
  assert.equal(state[0].client[0].serviceDate, '2026-10-28');
  listeners.get('client').onData([old]); assert.deepEqual(state[0].client, [old]);
  refresh(); refresh(); assert.equal(pending.length, 1); // No overlapping polls.
  pending.shift().resolve([]); await flush(); assert.deepEqual(state[0].client, []);
  hook.reloadServices(); pending.shift().reject(new Error('offline')); await flush();
  assert.equal(state[2], 'offline');
  refresh(); pending.shift().resolve([recent]); await flush(); assert.equal(state[2], null);
  hook.reloadServices(); cleanup(); pending.shift().resolve([old]); await flush();
  assert.deepEqual(state[0].client, [recent]); assert.equal(stopped, 1); assert.equal(unsubscribed, 1);
  // Mounting again starts with a fresh server read instead of a retained previous list.
  const cleanupReopened = effects[0]();
  assert.deepEqual(state[0], {}); pending.shift().resolve([recent]); await flush();
  assert.deepEqual(state[0].client, [recent]); cleanupReopened();
  delete globalThis.__historyTest;
});
