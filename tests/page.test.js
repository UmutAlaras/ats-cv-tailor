'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./load-app');

const html = read('index.html');
const js = read('app.js');
const css = read('style.css');
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);

test('every id is unique', () => assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []));

test('every id that app.js uses exists', () => {
  const used = [...js.matchAll(/(?:\$|\bon|\bset(?:Text|Hidden|Pressed|Disabled|Value)|\bfocusOn|\b(?:open|close)Dialog|\brenderChips)\('([a-z][\w-]+)'/g)].map((m) => m[1]);
  assert.ok(used.length > 50);
  assert.deepEqual([...new Set(used)].filter((id) => !ids.includes(id) && !/-$/.test(id)), []);
});

test('labels and descriptions point to existing elements', () => {
  const refs = [...html.matchAll(/\s(?:for|aria-(?:labelledby|describedby|controls))="([^"]+)"/g)].flatMap((m) => m[1].split(' '));
  assert.deepEqual(refs.filter((id) => !ids.includes(id)), []);
});

test('the page obeys its content security policy', () => {
  assert.match(html, /default-src 'none'; script-src 'self'; style-src 'self'/);
  assert.doesNotMatch(html, /\sstyle="|<style|\son[a-z]+="|<script(?![^>]*\ssrc=)/);
  assert.doesNotMatch(html + css, /(?:src|href)="(?:https?:)?\/\/|url\(|@import/);
});

test('every provider address is allowed by the policy', () => {
  const allowed = html.match(/connect-src ([^"]+)"/)[1].split(' ');
  const hosts = [...js.matchAll(/'(https:\/\/[^/']+)\//g)].map((m) => m[1]);
  assert.ok(hosts.length >= 3);
  assert.deepEqual([...new Set(hosts)].filter((h) => !allowed.includes(h)), []);
});

test('the PDF is never built from images', () => assert.doesNotMatch(js, /html2canvas|jspdf|toDataURL|<canvas/i));
