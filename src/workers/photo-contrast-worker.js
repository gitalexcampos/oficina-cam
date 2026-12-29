// Classic worker used by both the module build and the self-contained HTML.
// The portable build prepends the same OpenCV distribution to this worker.
if (!self.cv) importScripts('vendor/opencv-4.10.0/opencv.js');
const ready = new Promise(resolve => self.cv.then(() => resolve()));

function localResponse({width, height, tones, alpha, kernel, smooth}) {
 const cv = self.cv, mats = [];
 function keep(m) { mats.push(m); return m; }
 try {
  const gray = keep(cv.matFromArray(height, width, cv.CV_8UC1, tones));
  const filtered = keep(new cv.Mat()), mean = keep(new cv.Mat());
  const size = new cv.Size(kernel,kernel), sigma = kernel * 6 / 31;
  const translucent = alpha.some(a => a !== 255);
  let weights, mass, weighted, blurred;
  if (translucent) {
   // Normalize by visible coverage. Hidden RGB must never create an outline.
   weights = keep(new cv.Mat(height,width,cv.CV_32FC1));
   weighted = keep(new cv.Mat(height,width,cv.CV_32FC1));
   mass = keep(new cv.Mat()); blurred = keep(new cv.Mat());
   const w = weights.data32F, v = weighted.data32F;
   for (let i=0;i<w.length;i++) { w[i]=alpha[i]/255; v[i]=tones[i]*w[i]; }
   cv.GaussianBlur(weights,mass,size,sigma,sigma,cv.BORDER_DEFAULT);
   cv.GaussianBlur(weighted,blurred,size,sigma,sigma,cv.BORDER_DEFAULT);
   const source=gray.data,coverage=mass.data32F,sums=blurred.data32F;
   for (let i=0;i<alpha.length;i++) if (alpha[i]!==255 && coverage[i]>0) {
    const opacity=alpha[i]/255;
    source[i]=Math.round(opacity*tones[i]+(1-opacity)*sums[i]/coverage[i]);
   }
  }
  if (smooth) cv.bilateralFilter(gray,filtered,smooth+1,5.5*smooth,smooth/2,cv.BORDER_DEFAULT);
  else gray.copyTo(filtered);
  const diff = new Float32Array(tones.length);
  if (translucent) {
   const v=weighted.data32F,w=weights.data32F,filteredData=filtered.data;
   for(let i=0;i<v.length;i++) v[i]=filteredData[i]*w[i];
   cv.GaussianBlur(weighted,blurred,size,sigma,sigma,cv.BORDER_DEFAULT);
   const sums=blurred.data32F,coverage=mass.data32F,ink=filtered.data;
   for(let i=0;i<diff.length;i++) if(alpha[i] && coverage[i]>0) diff[i]=sums[i]/coverage[i]-ink[i];
  } else {
   cv.GaussianBlur(filtered,mean,size,sigma,sigma,cv.BORDER_DEFAULT);
   const background=mean.data,ink=filtered.data;
   for(let i=0;i<diff.length;i++) diff[i]=background[i]-ink[i];
  }
  return diff;
 } finally { for(const mat of mats.reverse()) mat.delete(); }
}
self.onmessage=async event=>{
 if(event.origin&&event.origin!==self.location?.origin)return;
 if(event.source!=null||event.isTrusted===false||self.document||!event.data||typeof event.data!=='object'||Array.isArray(event.data))return;
 const {data}=event;
 try {
  await ready;
  const diff=localResponse(data);
  self.postMessage({diff},[diff.buffer]);
 } catch { self.postMessage({error:true}); }
};
