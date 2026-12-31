// Browser-only bridge for the disposable, isolated parity page.
// Rust owns the document, filename and save state. There is no file grant.
import {saveProjectRecovery, writeProjectHandle} from '/src/projects/project-persistence.js';
import {createProjectWriter} from '/src/projects/project-writer.js';

export function startSaveHost(probe) {
  const slotId = crypto.randomUUID();
  let current = null;
  const {persist} = createProjectWriter({
    writeFile: writeProjectHandle,
    saveRecovery: saveProjectRecovery,
    onRecovery(record) {
      if (current && record.slotId === slotId && record.savedAt === current.savedAt) {
        current.notified = true;
      }
    }
  });

  // Called synchronously inside probe.answer(). Do not re-enter the Wasm probe.
  window.requestCopy131 = (name, bytes) => {
    const url = URL.createObjectURL(new Blob([bytes], {type: 'application/json'}));
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  async function recover(request) {
    const isCurrent = () => current === request && probe.savePhase() === 'requested';
    try {
      const name = probe.saveName();
      const raw = new TextDecoder('utf-8', {fatal: true}).decode(probe.saveBytes());
      const result = await persist({
        raw, name, slotId, savedAt: request.savedAt, projectHandle: null, sourceHandle: null
      }, {interactive: true, isCurrent});
      if (!isCurrent()) return;
      if (!result?.recoverySaved) throw Error('Recovery was not confirmed');
      const {fileSaved, recoverySaved} = result;
      window.saveProof131 = {slotId, savedAt: request.savedAt, fileSaved, recoverySaved, notified: request.notified};
    } catch (error) {
      if (!isCurrent()) return;
      window.saveFailure131 = error?.name ?? 'Error';
      if (error?.name === 'AbortError') probe.aborted();
      else probe.recovered(false);
      return;
    }
    probe.recovered(true);
  }

  let previous;
  function frame() {
    const phase = probe.savePhase();
    if (phase !== previous) {
      previous = phase;
      current = null;
      if (phase === 'prompt') {
        probe.answer(window.prompt('Nome do projeto', probe.saveDefault()));
      } else if (phase === 'requested') {
        delete window.saveFailure131;
        delete window.saveProof131;
        current = {savedAt: Date.now(), notified: false};
        void recover(current);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
