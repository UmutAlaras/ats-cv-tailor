'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { app } = require('./load-app');

const has = (list, ...terms) => {
  const lower = list.map((t) => t.toLowerCase());
  for (const t of terms) assert.ok(lower.includes(t.toLowerCase()), t + ' not in: ' + list.join(' | '));
};
const hasNot = (list, ...terms) => {
  const lower = list.map((t) => t.toLowerCase());
  for (const t of terms) assert.equal(lower.includes(t.toLowerCase()), false, t + ' in: ' + list.join(' | '));
};

test('English posting: finds skills, not filler', () => {
  const r = app.analyzeKeywords(app.getSampleJd(), app.getSampleProfile());
  assert.equal(r.lang, 'en');
  has(r.matched, 'Incoterms', 'HS Codes', 'Customs Clearance', 'Pivot Tables');
  has(r.missing, 'SAP', 'Letter of Credit', 'Power BI');
  hasNot([...r.matched, ...r.missing], 'Northquay', 'Istanbul', 'Responsibilities', 'Requirements', 'Team');
});

test('Turkish posting matches an English profile', () => {
  const r = app.analyzeKeywords(
    'Dış ticaret uzmanı arıyoruz. Gümrük mevzuatına ve Incoterms kurallarına hakim, akreditif bilgisi olan, SAP ve Excel kullanabilen adaylar başvurabilir.',
    app.getSampleProfile()
  );
  assert.equal(r.lang, 'tr');
  assert.ok(r.matched.some((t) => /incoterms/i.test(t)));
  assert.ok(r.missing.some((t) => /akreditif|letter of credit/i.test(t)));
  assert.ok(r.missing.includes('SAP'));
});

test('short messy posting still works', () => {
  const r = app.analyzeKeywords('URGENT!!! ops asst needed asap..must know excel + some SAP,, english ok', app.getSampleProfile());
  has(r.matched, 'Excel', 'English');
  has(r.missing, 'SAP');
  hasNot([...r.matched, ...r.missing], 'URGENT', 'asap', 'Know');
});

test('terms match whole words in both alphabets', () => {
  assert.equal(app.containsTerm('Good at going places', 'Go'), false);
  assert.equal(app.containsTerm('C++, C# and Node.js', 'C++'), true);
  assert.equal(app.containsTerm('İHRACAT operasyonları', 'ihracat'), true);
  assert.equal(app.containsTerm('INCOTERMS 2020', 'incoterms'), true);
});

test('detects the supported languages', () => {
  const samples = {
    en: 'We are looking for a colleague who will work with our team in the warehouse.',
    tr: 'Ekibimizde görev alacak, sorumluluk sahibi bir takım arkadaşı arıyoruz.',
    de: 'Wir suchen eine Kollegin oder einen Kollegen für unser Team in der Logistik.',
    fr: 'Nous recherchons une personne pour rejoindre notre équipe dans le service des achats.',
    es: 'Buscamos una persona para trabajar con nuestro equipo en el departamento de compras.'
  };
  for (const [lang, text] of Object.entries(samples)) assert.equal(app.detectLanguage(text), lang);
});
