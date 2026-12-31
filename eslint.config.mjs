import globals from 'globals';

// Start with mistakes that break the application or hide dead code. Layout
// rules are left out on purpose: they would touch every existing line.
const correctness = {
  'array-callback-return': 'error',
  'no-const-assign': 'error',
  'no-constant-binary-expression': 'error',
  'no-dupe-args': 'error',
  'no-dupe-else-if': 'error',
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-eval': 'error',
  'no-func-assign': 'error',
  'no-implied-eval': 'error',
  'no-import-assign': 'error',
  'no-new-func': 'error',
  'no-redeclare': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'error',
  'no-undef': 'error',
  'no-unreachable': 'error',
  'no-unsafe-optional-chaining': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
  // A preflight loop drains a generator only for its validation.
  'no-unused-vars': ['error', {args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^(?:line|_)$'}],
};

export default [
  {ignores: ['node_modules/', 'site/', 'portable-output/', 'desktop-dist/', '**/target/', 'src/vendor/', 'src/cam/cam-bytes.js']},
  {
    files: ['src/**/*.js', 'scripts/**/*.mjs', 'sdk/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: {ecmaVersion: 'latest', sourceType: 'module', globals: {...globals.browser, ...globals.worker, ...globals.node}},
    linterOptions: {reportUnusedDisableDirectives: 'error'},
    rules: correctness,
  },
  {
    // This source is evaluated inside the isolated post-processor, next to
    // the functions and properties that a CPS script declares.
    files: ['src/postprocessors/cps-api.js'],
    languageOptions: {globals: Object.fromEntries(['properties', 'propertyDefinitions', 'capabilities', 'description', 'extension', 'vendor',
      'onOpen', 'onSection', 'onRapid', 'onLinear', 'onCircular', 'onDwell', 'onRapid5D', 'onLinear5D', 'onFeedMode', 'onExactStop',
      'onSynchronize', 'onSectionEnd', 'onClose', 'allowedCircularPlanes', 'allowHelicalMoves', 'minimumCircularRadius',
      'maximumCircularRadius', 'minimumCircularSweep', 'maximumCircularSweep'].map(name => [name, 'readonly']))},
  },
  // app.js only shrinks. Lower this number after each extraction.
  {files: ['src/app/app.js'], rules: {'max-lines': ['error', 5550]}},
  {files: ['src/workers/cad-worker.js'], languageOptions: {globals: {occtimportjs: 'readonly'}}},
  {
    // Its functions run inside the Emscripten runtime that it patches.
    files: ['scripts/build/build-opencv.mjs'],
    rules: {'no-undef': 'off'},
  },
];
