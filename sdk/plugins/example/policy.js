// Provider policy consumes only an opaque account reference and user choices.
// The host checks the proposed object and the allowed conflict policy again.
function run({input}){
 const {account,folder,name,purpose}=JSON.parse(input.text);
 if(!/^[a-f0-9]{32}$/.test(account)||!['save','open'].includes(purpose))throw Error();
 if(![folder,name].every(value=>/^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(value)))throw Error();
 const conflict=purpose==='save'?'confirm-version':'new-tab';
 return {kind:'message',text:JSON.stringify({account,object:folder+'/'+name+'.ofcam',conflict})};
}
