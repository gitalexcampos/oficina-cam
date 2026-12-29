// @ts-check
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readSVG} from '../../../src/importers/svg-import.js';
import {runtimeSource} from '../../../scripts/build/sources.mjs';

const ns='http://www.w3.org/2000/svg';
const wrap=body=>'<svg xmlns="'+ns+'" width="20mm" height="10mm" viewBox="0 0 20 10">'+body+'</svg>';
const circle='<circle cx="4" cy="4" r="2"/>';
const input=source=>new TextEncoder().encode(source).buffer;

test('SVG works without a browser DOM and preserves exact circles, groups, units and scale',()=>{
 const markup=wrap('<g transform="translate(1 0)">'+circle+'</g>');
 const direct=readSVG(wrap('<circle cx="5" cy="4" r="2"/>'));
 assert.deepEqual(readSVG(input(markup)),direct);
 assert.equal(direct.ambiguous,false);
 assert.equal(direct.unit,'mm');
 assert.equal(direct.segments.length,2);
 assert.deepEqual(direct.segments[0].c.map(Math.round),[5,-4]);
 assert.ok(direct.segments.every(edge=>Math.abs(edge.s)===Math.PI));
 assert.ok(Math.abs(direct.segments[0].r-2)<1e-12);
 assert.ok(Math.abs(readSVG(markup,2).segments[0].r-4)<1e-12);
 const qualified='<s:svg xmlns:s="'+ns+'" width="20mm" height="10mm" viewBox="0 0 20 10">'+
  '<s:circle cx="&#53;" cy="4" r="2"/></s:svg>';
 assert.deepEqual(readSVG(qualified),direct);
});

test('hidden, foreign or unsupported SVG content cannot load a resource or introduce geometry',()=>{
 const markup=wrap('<defs>'+circle+'</defs><g xmlns="urn:foreign">'+circle+'</g><image href="https://example.invalid/image"/>'+
  '<text>ignored</text><use href="#other"/><g display="none">'+circle+'</g>'+circle);
 const result=readSVG(markup);
 assert.deepEqual(result.segments,readSVG(wrap(circle)).segments);
 assert.equal(result.warnings.length,3);
 for(const item of ['<ScRiPt/>','<g oNclIcK="run()"/>','<defs><STYLE/></defs>','<foreignObject/>',
  '<g xmlns:a="urn:test" a:onload="run()"/>','<animateTransform/>','<set attributeName="x"/>','<discard/>']){
  assert.throws(()=>readSVG(wrap(circle+item)),/conteúdo ativo|estilos CSS/);
 }
});

test('malformed or excessive input is rejected instead of accepting a partial drawing',()=>{
 for(const markup of [
  '<!DOCTYPE svg>'+wrap(circle),'<?xml-stylesheet href="file"?>'+wrap(circle),wrap(circle+'<g>'),
  wrap(circle+'<rect x="0" x="1"/>'),wrap(circle+'&missing;'),wrap(circle)+'<other/>',
  wrap(circle+'<n:g/>'),wrap(circle).replace(ns,'urn:other'),'<root/>',wrap(circle+'<g a="&xx;"/>')
 ])assert.throws(()=>readSVG(markup),/inválido|conteúdo ativo/);
 assert.throws(()=>readSVG(Uint8Array.of(0xc3,0x28).buffer),/inválido/);
 assert.throws(()=>readSVG(wrap('<g>'.repeat(129)+circle+'</g>'.repeat(129))),/limite/);
 assert.throws(()=>readSVG(wrap(circle+'<g/>'.repeat(79999))),/limite/);
 assert.throws(()=>readSVG(new ArrayBuffer(8000001)),/8 MB/);
});

test('offline XML reader carries its licenses without browser DOM or external modules',()=>{
 const source=runtimeSource('svg-xml.js');
 assert.doesNotMatch(source,/\bDOMParser\b|^import\s/m);
 assert.match(source,/The ISC License/);
 assert.match(source,/contributors to xmlchars/);
 assert.doesNotMatch(runtimeSource('svg-import.js'),/\bDOMParser\b|\.innerHTML/);
});
