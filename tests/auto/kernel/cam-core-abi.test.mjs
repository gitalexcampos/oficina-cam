import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {verifyCamCoreABI} from '../../../scripts/build/cam-core-abi.mjs';
import {camBase64} from '../../../src/cam/cam-bytes.js';

test('the embedded CAM Core and Rust sources match the internal build contract',()=>{
 verifyCamCoreABI(Buffer.from(camBase64,'base64'));
});

test('renaming an internal Wasm export fails even with the same function count',()=>{
 const bytes=Buffer.from(camBase64,'base64');
 // Only change the export name in this copy. Keep the binary well-formed.
 const offset=bytes.indexOf('anchors_len');
 assert.ok(offset>=0);
 bytes.write('anchors_bad',offset);
 assert.throws(()=>verifyCamCoreABI(bytes),/Wasm.*missing \[anchors_len\].*unexpected \[anchors_bad\]/);
});

test('a complete binary cannot mask missing Rust declarations',()=>{
 const partial=fileURLToPath(new URL('../../../cam-core/src/image/',import.meta.url));
 assert.throws(()=>verifyCamCoreABI(Buffer.from(camBase64,'base64'),partial),/Rust.*missing .*stock_init/);
});
