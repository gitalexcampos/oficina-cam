// @ts-check
// The interpreter only transports IndexedDB operations. Rust decides the keys,
// validation, metadata, latest pointer and mutation before the first write.
const file = handle => handle?.kind === 'file' && typeof handle.getFile === 'function' ? handle : null;
function linked(value, host) {
  return {...value, projectHandle:file(host.projectHandle), sourceHandle:file(host.sourceHandle)};
}

function encode(value) {
  return JSON.stringify(value ?? null, (key, field) => {
    if (typeof field === 'number' && !Number.isFinite(field)) throw new DOMException(key, 'DataError');
    if (key === 'projectHandle' || key === 'sourceHandle') return undefined;
    return field;
  });
}

function failure(reason) {
  if (reason === 'RECOVERY_INDEX_FULL') {
    return Object.assign(Error(reason), {name:'QuotaExceededError',code:reason});
  }
  if (typeof reason === 'string') return new DOMException(reason, reason);
  return reason ?? new DOMException('IndexedDB', 'UnknownError');
}

export function recovery(wasm) {
  function run(action, data) {
    return new Promise((resolve,reject) => {
      const input = encode(data);
      const started = Date.now();
      if (!globalThis.indexedDB?.open) throw new DOMException('IndexedDB', 'NotSupportedError');
      const request = indexedDB.open('oficina-cam-project-recovery', 1);
      let blocked = false;
      request.onblocked = () => {
        blocked = true;
        reject(new DOMException('IndexedDB','InvalidStateError'));
      };
      request.onerror = () => reject(failure(request.error));
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects');
      };
      request.onsuccess = () => {
        const db = request.result;
        if (blocked) return db.close();
        let value = null;
        let pending;
        let tx;
        try {
          tx = db.transaction('projects', ['save','remove'].includes(action) ? 'readwrite' : 'readonly');
        } catch (error) {
          db.close();
          reject(error);
          return;
        }
        tx.onabort = () => {
          db.close();
          reject(failure(pending ?? tx.error ?? 'AbortError'));
        };
        tx.oncomplete = () => {
          db.close();
          resolve(value);
        };
        const store = tx.objectStore('projects');
        function read(key, next) {
          const get = store.get(key);
          get.onsuccess = () => {
            try {
              next(get.result);
            } catch (error) {
              pending = error;
              tx.abort();
            }
          };
        }
        read('recovery-index', index => {
          function transition(legacy) {
            const result = JSON.parse(wasm.recoveryPlan(encode(index), encode(legacy), action, input, started));
            value = result.value ?? null;
            if (result.get) {
              read(result.get, item => {
                if (item == null) return;
                value = linked(JSON.parse(wasm.recoveryRecord(result.get, encode(item), Date.now())), item);
              });
            }
            if (result.put) {
              value = linked(value, data);
              store.put(value, result.put);
            }
            if (result.delete) store.delete(result.delete);
            if (result.next) store.put(result.next, 'recovery-index');
          }
          if (index == null) read('latest',transition);
          else transition(null);
        });
      };
    });
  }
  return {
    read:(slot = null) => run('read',slot),
    list:() => run('list',null),
    remove:(slot = null) => run('remove',slot),
    save:record => run('save',record && {...record}),
  };
}

const mode = Object.freeze({mode:'readwrite'});

function writable(handle) {
  if (!file(handle) || typeof handle.createWritable !== 'function') throw new DOMException('handle','NotFoundError');
  if (typeof handle.queryPermission !== 'function') throw new DOMException('queryPermission','NotSupportedError');
  return handle;
}

// The host may still read the chosen file after an unsuccessful edit request.
export async function editAccess(wasm, handle, interactive = false) {
  try {
    const state = wasm.recoveryPermission(await writable(handle).queryPermission(mode), interactive);
    if (state !== 'request') return state === 'granted';
    return wasm.recoveryPermission(await handle.requestPermission?.(mode) ?? '', false) === 'granted';
  } catch {
    return false;
  }
}

// A single queue in WASM. This adapter owns the live handles for each queued
// request. Only the recovery transaction structured-clones browser file handles.
export function writer(wasm, db, {onInteractive = () => {}, onRecovery = _copy => {}} = {}) {
  const lane = new wasm.RecoveryWriter();
  const requests = new Map();
  let active = false;

  async function execute(command, job) {
    const handle = job.project;
    switch (command.op) {
      case 'Query': return writable(handle).queryPermission(mode);
      case 'Request': return handle.requestPermission?.(mode) ?? 'denied';
      case 'Create':
        job.stream = await handle.createWritable();
        break;
      case 'Write':
        await job.stream.write(command.raw);
        break;
      case 'Close':
        await job.stream.close();
        break;
      case 'Abort':
        await job.stream.abort?.();
        break;
      case 'Recover':
        job.copy = await db.save({...command.record, sourceHandle:job.source,
          projectHandle:command.useDestination ? job.project : job.fallback});
        break;
      default: throw new DOMException(command.op,'OperationError');
    }
    return '';
  }

  async function drive() {
    if (active) return;
    active = true;
    try {
      while (lane.head() !== undefined) {
        const id = lane.head();
        const job = requests.get(id);
        let current = false;
        try {
          current = !!job.current();
        } catch (error) {
          job.reject(error);
        }
        const command = JSON.parse(lane.poll(current));
        if (command.op === 'done' || command.op === 'stale') {
          requests.delete(id);
          try {
            if (command.result?.notify) onRecovery(job.copy);
          } catch (error) {
            job.reject(error);
            continue;
          }
          if (command.result?.failure) job.reject(failure(command.result.failure));
          else job.resolve(command.result ?? null);
          continue;
        }
        let grant = '';
        let reason = '';
        try {
          grant = await execute(command,job);
        } catch (error) {
          reason = error instanceof Error ? error.name : 'OperationError';
        }
        lane.reply(id,command.op,grant,reason);
      }
    } finally {
      active = false;
    }
  }

  return {
    persist(record, {interactive = false, isCurrent = () => true} = {}) {
      return new Promise((resolve,reject) => {
        if (interactive) onInteractive();
        const {projectHandle,sourceHandle,fallbackProjectHandle,fallbackDocument,...data} = record;
        try {
          const id = lane.enqueue(encode(data), !!projectHandle, interactive, encode(fallbackDocument), Date.now());
          requests.set(id, {project:projectHandle,source:sourceHandle,fallback:fallbackProjectHandle,
            resolve,reject,current:isCurrent});
          queueMicrotask(() => { void drive(); });
        } catch (error) {
          reject(failure(error));
        }
      });
    },
  };
}
