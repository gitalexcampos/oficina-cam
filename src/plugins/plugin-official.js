// @ts-check
// Offline manual approvals from stage one. The official publisher remains pinned in the host.
const root='io.github.gitalexcampos.plugins';
const id=root+'.preview';
const fingerprint='fbb934d4b1510e3eef42352e4426bd1addfcacc9396aa34cc224824e157c9662';
export const previewPin=Object.freeze({id,fingerprint,source:'official'});
const approved=new Map([
 ['1.0.0','73dda8549f32584a41ce2f91490250d22ff5a6590a6f9f5182ff044d77dd6a9f'],
 ['1.0.1','328ab6ce7df4cb075b279c84be715dfa01fe2953a0cdc61c115764c50a393738']
]);

export async function reviewedPackage(raw,verified){
 const m=verified.manifest;
 if(m.id!==root&&!m.id.startsWith(root+'.')&&verified.fingerprint!==fingerprint)return verified;
 if(m.publisher!==id||m.id!==id+'.setup-sheet'||verified.fingerprint!==fingerprint)throw Error('publisher');
 const bytes=new TextEncoder().encode(raw);
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 const sha=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 if(approved.get(m.version)!==sha)throw Error('signature');
 return verified;
}
