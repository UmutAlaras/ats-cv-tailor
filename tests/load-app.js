'use strict';
// Runs app.js in a sandbox without a page and returns its pure functions.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

const sandbox = { document: { readyState: 'loading', addEventListener() {} }, navigator: { onLine: true }, console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(read('app.js'), sandbox, { filename: 'app.js' });

// Objects from the sandbox have other prototypes, which deepEqual would reject.
const plain = (value) => JSON.parse(JSON.stringify(value));

module.exports = { app: sandbox.ATSTailor, read, plain };
