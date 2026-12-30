import {createHash} from 'node:crypto';

// Same limits as the desktop policy in tauri.conf.json. The web page also runs
// its own inline scripts, by hash, and lets signed plugins reach the services
// that the user connects.
const directives=scripts=>[
 "default-src 'self'",
 "script-src 'self' 'wasm-unsafe-eval' "+scripts.join(' '),
 "style-src 'self' 'unsafe-inline'",
 "img-src 'self' data: blob:",
 "font-src 'self' data:",
 "worker-src 'self' blob:",
 "manifest-src 'self'",
 // The SpaceMouse driver listens on a loopback address.
 "connect-src 'self' https: wss://127.51.68.120:*",
 "frame-src 'self' blob: https://tally.so",
 "object-src 'none'",
 "base-uri 'self'",
 "form-action 'none'"
];

/** Allow only the scripts that this page carries now. */
export function applyWebPolicy(source){
 // The browser hashes the text after it normalizes the line endings.
 const html=source.replace(/\r\n?/g,'\n');
 const inline=[...html.matchAll(/<script(?![^>]*\b(?:type|src)=)[^>]*>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
 const hashes=inline.map(text=>"'sha256-"+createHash('sha256').update(text).digest('base64')+"'");
 const charset=/<meta charset="?utf-8"?>/i;
 if(!charset.test(html))throw Error('The page needs a charset before its policy.');
 return html.replace(charset,tag=>tag+'<meta http-equiv="Content-Security-Policy" content="'+directives(hashes).join('; ')+'">');
}
