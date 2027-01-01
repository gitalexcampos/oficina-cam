// @ts-check
// Run the new pitch controls alongside only the previous cases that display
// those controls. Keep the original input, steps and JS answers unchanged.
import assert from 'node:assert/strict';
import {scenarios as pitch} from './pitch-panel.mjs';
import {scenarios as centers} from './centers-panel.mjs';
import {scenarios as cycles} from './cycles-panel.mjs';
import {scenarios as choices} from './choices-panel.mjs';

export function scenarios(){
 const original=[...centers(),...cycles(),...choices()];
 const earlier=original.filter(row=>['tap','thread'].includes(row.request.p.operation));
 assert.equal(earlier.length,18);
 const next=pitch();
 assert.equal(new Set(next.map(row=>row.locale)).size,10);
 const rows=[...next,...earlier];
 assert.equal(new Set(rows.map(row=>row.id)).size,rows.length);
 return rows;
}
