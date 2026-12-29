'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { app, read } = require('./load-app');

const sandbox = {};
sandbox.window = sandbox;
vm.runInNewContext(read('lang-tr.js'), sandbox);
const tr = sandbox.ATSTailorTranslations.tr;

const html = read('index.html');
const js = read('app.js');

// Names and samples that are the same in every language.
const SAME = new Set(['ATS Tailor', 'JSON', 'LinkedIn', 'GitHub', 'linkedin.com/in/...', 'github.com/...', 'C1', 'English', 'Türkçe', 'Google Gemini', 'OpenAI', 'Anthropic', 'Form']);

const STRING = "'((?:[^'\\\\]|\\\\.)*)'";
const find = (pattern) => [...js.matchAll(new RegExp(pattern, 'g'))].flatMap((m) => m.slice(1)).map((s) => s.replace(/\\(.)/g, '$1'));

const inPage = [
  ...html.replace(/<!--[^]*?-->|<noscript>[^]*?<\/noscript>/g, '').split('<body>')[1].split(/<[^>]*>/).map((s) => s.replace(/\s+/g, ' ').trim()),
  ...[...html.matchAll(/\s(?:placeholder|aria-label)="([^"]*)"/g)].map((m) => m[1])
];
const inCode = [
  ...find('\\bmsg\\(' + STRING),
  ...find('\\bmsgN\\([^,]+, ' + STRING + ', ' + STRING),
  ...find('\\bsetSaveStatus\\((?:cleared \\? )?' + STRING),
  ...find("(?:\\bmessage = |[?:] )'([A-Z][A-Z .]{8,}(?:\\{\\w+\\})?)'"),
  ...app.getInterfaceTexts()
];
const texts = [...new Set([...inPage, ...inCode])].filter((s) => /\p{L}/u.test(s) && !SAME.has(s));

test('every interface text has a Turkish translation', () => {
  assert.ok(texts.length > 200);
  assert.deepEqual(texts.filter((s) => !tr[s]), []);
});

test('there are no unused translations', () => {
  assert.deepEqual(Object.keys(tr).filter((s) => !texts.includes(s) && !SAME.has(s)), []);
});

test('translations keep every placeholder', () => {
  const names = (s) => [...new Set(s.match(/\{\w+\}/g))].sort();
  assert.deepEqual(Object.entries(tr).filter(([en, own]) => String(names(en)) !== String(names(own))), []);
});

test('all other messages go through msg()', () => {
  const direct = js.split('\n').filter((line) => /(?:\btoast|setAiStatus|settingsStatus|confirmDialog|new (?:Api|Response|Type)?Error)\('[^']/.test(line));
  assert.deepEqual(direct, []);
});
