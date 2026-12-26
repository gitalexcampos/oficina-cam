function run({input}){
 const [[span,diameter,z],[,,arc]]=input.points;
 const half=Math.round((span-diameter)*500),paths=[];
 if(arc){
  paths.push([-half,0,half,0,-half].map((x,i)=>[x/1000,arc*i/4,z]));
 }else for(let i=0;i<6;i++){
  const extent=(half-i*1000)/1000;
  paths.push([[-extent,0,z],[extent,0,z]]);
 }
 return {kind:'cuts',unit:'mm',paths};
}
