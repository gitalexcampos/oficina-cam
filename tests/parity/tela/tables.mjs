// Texts the original modules keep in their own tables, outside I18N_CATALOG.
// Nothing is copied here. Each table is read from its source and keyed by pt.
import { readFileSync } from 'node:fs';
import { INTERFACE_LANGUAGES, translateText } from '../../../src/i18n/i18n.js';
import { I18N_CATALOG } from '../../../src/i18n/i18n-catalog.js';

const root = new URL('../../../src/', import.meta.url);

function literal(path, name) {
  const source = readFileSync(new URL(path, root), 'utf8');
  const at = source.search(new RegExp('(const|let) ' + name + ' ?= ?[[{]'));
  if (at < 0) throw Error(path + ' has no ' + name);
  const start = at + source.slice(at).search(/[[{]/);
  let depth = 0;
  let quote = '';
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = '';
    } else if ('"\'`'.includes(c)) quote = c;
    else if ('[{'.includes(c)) depth++;
    else if (']}'.includes(c) && --depth === 0) {
      return new Function('return ' + source.slice(start, i + 1))();
    }
  }
  throw Error('unterminated ' + name);
}

const rows = new Map();
function add(values) {
  const pt = values.pt;
  if (typeof pt !== 'string' || !pt || rows.has(pt)) return;
  for (const code of INTERFACE_LANGUAGES) {
    if (typeof values[code] !== 'string') throw Error('missing ' + code + ': ' + pt);
  }
  rows.set(pt, values);
}
function byLanguage(table) {
  for (const key of Object.keys(table.pt)) {
    add(Object.fromEntries(INTERFACE_LANGUAGES.map(code => [code, table[code][key]])));
  }
}
const byPosition = list => add(Object.fromEntries(INTERFACE_LANGUAGES.map((code, i) => [code, list[i]])));

byLanguage(literal('projects/project-tabs.js', 'projectTabWords'));
byLanguage(literal('app/web-version.js', 'webVersionText'));
byLanguage(literal('app/web-version.js', 'ebookText'));
byLanguage(literal('ui/configuration-tree.js', 'words'));
byPosition(literal('ui/draft-tree.js', 'titles'));
byPosition(literal('assembly/assembly-i18n.js', 'labels').add);

byPosition(literal('ui/workspace.js', 'labels'));
// Coolant of the operation.
byPosition(literal('postprocessors/custom-editor-i18n.js', 'labels').off.split('|'));

const download = literal('app/web-version.js', 'desktopDownload');
add(Object.fromEntries(INTERFACE_LANGUAGES.map(code => [code, download[code].label])));
byLanguage(literal('ui/unit-controls.js', 'strings'));

// translateText replaces known words inside an unknown sentence. A module
// table therefore answers its own texts, unless the catalog has that key too.
// The one exception is the button of the project tabs, drawn from its table.
const tabs = new Set(['Novo projeto']);
export function reference(key) {
  const own = key in I18N_CATALOG && !tabs.has(key) ? undefined : rows.get(key);
  return INTERFACE_LANGUAGES.map(code => own?.[code] ?? translateText(key, code));
}

const words = literal('projects/project-tabs.js', 'projectTabWords');
export const unnamed = INTERFACE_LANGUAGES.map(code => words[code].unnamed);
