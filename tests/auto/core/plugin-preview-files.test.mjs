import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {previewServer} from '../../../scripts/plugins/catalog-preview.mjs';

test('catalog preview serves only registered build files and fixed fixture routes',t=>{
 const root=mkdtempSync(join(tmpdir(),'of-preview-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'site/vendor/opencv-4.10.0'),{recursive:true});
 writeFileSync(join(root,'site/index.html'),'preview');
 writeFileSync(join(root,'private.txt'),'not served');
 const server=previewServer(root);
 writeFileSync(join(root,'site/late.txt'),'not in build');
 function request(url,host='127.0.0.1:19109'){
  let code=200,body='';
  server.emit('request',{method:'GET',url,headers:{host}},{
   setHeader(){},
   writeHead(status){code=status;return this;},
   end(bytes){body=bytes?.toString()??'';}
  });
  return {code,body};
 }
 assert.deepEqual(request('/'),{code:200,body:'preview'});
 assert.equal(request('/index.html?x').body,'preview');
 assert.equal(request('/','external.example').code,404);
 for(const route of ['/../private.txt','/%2e%2e/private.txt','/late.txt','/demo/inch-1.0.1.ofplugin',
  '/tests/fixtures/official-catalog/purchase/0/units-1.0.0.ofplugin','/plugins/catalog/../private.txt']){
  assert.deepEqual(request(route),{code:404,body:''});
 }
});
