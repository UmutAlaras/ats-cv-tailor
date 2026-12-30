'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { read } = require('./load-app');

test('the published site holds every file that the page loads', () => {
  const published = read('.github/workflows/pages.yml').match(/cp (.+) _site\//)[1].split(' ');
  const loaded = [...read('index.html').matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))"/g)].map((m) => m[1]);
  assert.ok(loaded.length >= 3);
  assert.deepEqual(['index.html', ...loaded].filter((f) => !published.includes(f)), []);
});
