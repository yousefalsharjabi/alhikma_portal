/**
 * Local demo "database": the whole demo state lives in memory and is persisted
 * to localStorage so data survives reloads and is shared across tabs
 * (customer in one tab, admin in another).
 *
 * Only the service layer (js/services/*) touches this module. To move to a real
 * backend, replace the services' bodies with API calls — pages don't change.
 */
window.H = window.H || {};

H.store = (function () {
  const KEY = 'hikma-demo-state';
  const SESSION_KEY = 'hikma-demo-session';
  const SCHEMA_VERSION = 3;
  const listeners = new Set();
  let state = null;

  function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function load() {
    const raw = safeGet(KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === SCHEMA_VERSION) { state = parsed; return; }
      } catch (e) { /* fall through to reseed */ }
    }
    state = H.seed.build();
    persist();
  }

  function persist() { safeSet(KEY, JSON.stringify(state)); }

  /**
   * Run a mutation atomically: works on a deep copy and only commits if the
   * function completes without throwing (mimics a DB transaction).
   */
  function transact(fn) {
    const draft = JSON.parse(JSON.stringify(state));
    const result = fn(draft);
    state = draft;
    persist();
    emit('local');
    return result;
  }

  function emit(source) { listeners.forEach((l) => { try { l(source); } catch (e) { console.error(e); } }); }

  // another tab changed the data → reload and notify the UI
  window.addEventListener('storage', (e) => {
    if (e.key === KEY && e.newValue) {
      try { state = JSON.parse(e.newValue); emit('remote'); } catch (err) { /* ignore */ }
    }
  });

  return {
    SCHEMA_VERSION,
    get: () => state,
    read: (fn) => fn(state),
    transact,
    init: load,
    reset() { state = H.seed.build(); persist(); emit('local'); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // Session is per browser tab (sessionStorage) so a customer and an admin
    // can be signed in side by side in two tabs during a demo.
    session: {
      get() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch (e) { return null; } },
      set(v) { try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } },
      clear() { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ } },
    },
  };
})();
