// Isolated browser port. Only the browser chooser can supply bytes.
// File handles and the production storage origin are deliberately absent.
'use strict';
window.installFaceOpenHost = probe => {
 const input = document.createElement('input');
 input.id = 'project-file';
 input.type = 'file';
 input.accept = '.ofcam';
 input.hidden = true;
 document.body.append(input);
 let generation = 0;
 window.oficinaOpenProject = () => {
  if (!navigator.userActivation.isActive) throw new Error('User activation required');
  generation++;
  input.value = '';
  input.click();
 };
 input.addEventListener('cancel', () => {
  if (probe.open_phase() === 'chooser') probe.open_cancel();
 });
 input.addEventListener('change', async () => {
  const ticket = generation;
  const file = input.files[0];
  if (probe.open_phase() !== 'chooser') return;
  if (!file || file.size > 64 * 1024 * 1024) {
   probe.open_cancel();
   return;
  }
  try {
   const bytes = new Uint8Array(await file.arrayBuffer());
   if (ticket === generation && probe.open_phase() === 'chooser') probe.open_file(bytes);
  } catch (error) {
   if (ticket !== generation) return;
   if (probe.open_phase() === 'chooser') probe.open_cancel();
   throw error;
  }
 });
};
