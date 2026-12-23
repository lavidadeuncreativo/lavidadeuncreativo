/* RawCast · almacenamiento local compartido (estudio y editor). Nada sale del navegador. */
(function () {
  'use strict';
  let dbp = null;
  function open() {
    if (!window.indexedDB) return Promise.reject(new Error('sin-idb'));
    return dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('rawcast', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('tomas')) d.createObjectStore('tomas', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('luts')) d.createObjectStore('luts', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbp = null; rej(r.error); };
    }));
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && out.result);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('abort'));
    });
  }
  let bc = null;
  try { bc = new BroadcastChannel('rawcast'); } catch (e) { /* sin canal */ }
  const Tomas = {
    put: o => tx('tomas', 'readwrite', s => s.put(o)).then(r => { if (bc) bc.postMessage({ t: 'toma', id: o.id }); return r; }),
    all: () => tx('tomas', 'readonly', s => s.getAll()),
    del: id => tx('tomas', 'readwrite', s => s.delete(id)),
    lutAll: () => tx('luts', 'readonly', s => s.getAll()),
    lutPut: o => tx('luts', 'readwrite', s => s.put(o)),
    lutDel: id => tx('luts', 'readwrite', s => s.delete(id)),
    on: fn => { if (bc) bc.addEventListener('message', e => fn(e.data)); },
    async quota() {
      try { const e = await navigator.storage.estimate(); return { used: e.usage || 0, max: e.quota || 0 }; } catch (e) { return null; }
    },
    uid: () => Math.random().toString(36).slice(2, 10)
  };
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { /* opcional */ }
  window.Tomas = Tomas;
})();
