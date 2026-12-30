// Recreate the four committed PNGs when assets/app-icon.svg changes.
// Run from the root with Playwright available. No browser is needed for the Pages build.
import {chromium} from 'playwright-core';
import fs from 'node:fs';

const browser=await chromium.launch({executablePath:process.env.OFICINA_BROWSER});
try{
 const page=await browser.newPage();
 const original=fs.readFileSync('assets/app-icon.svg','utf8');
 fs.mkdirSync('assets/tablet',{recursive:true});
 for(const [size,key,mask] of [[192,'192'],[512,'512'],[512,'maskable',true],[180,'apple',true]]){
  const png=await page.evaluate(async({size,original,mask})=>{
   const image=new Image();
   image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(original);
   await image.decode();
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d');
   if(mask){
    ctx.fillStyle='#142638';
    ctx.fillRect(0,0,size,size);
   }
   const padding=mask?Math.round(size*.125):0;
   ctx.drawImage(image,padding,padding,size-2*padding,size-2*padding);
   return canvas.toDataURL().split(',')[1];
  },{size,key,original,mask});
  fs.writeFileSync('assets/tablet/icon-'+key+'.png',Buffer.from(png,'base64'));
 }
}finally{
 await browser.close();
}
