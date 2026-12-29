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

test('German and Spanish postings: finds inflected forms', () => {
  const de = app.extractKeywords('Wir suchen Unterstützung für den Export und die Logistik.\nIhre Aufgaben:\n- Prüfung von Akkreditiven und Konnossementen\n- Erstellung von Handelsrechnungen, Packlisten und Zollanmeldungen\n- Sehr gute Englischkenntnisse sind von Vorteil');
  assert.equal(de.lang, 'de');
  has(de.keywords.map((k) => k.term), 'Akkreditiv', 'Konnossement', 'Handelsrechnung', 'Packliste', 'Zollanmeldung', 'Englischkenntnisse');
  const es = app.extractKeywords('Buscamos una persona para el departamento de logística.\nFunciones:\n- Preparar facturas comerciales y certificados de origen\n- Contacto con los transitarios');
  has(es.keywords.map((k) => k.term), 'Factura comercial', 'Certificado de origen', 'Transitario');
});

test('Portuguese posting: own language, own spelling', () => {
  const r = app.analyzeKeywords([
    'Buscamos uma pessoa para atuar na nossa equipe de logística e exportação.', 'Responsabilidades:',
    '- Preparar faturas comerciais, romaneios de carga e certificados de origem', '- Desembaraço aduaneiro no Siscomex',
    '- Gestão de estoque e cartas de crédito', 'Requisitos:', '- Domínio de Excel e SAP', '- Inglês avançado', 'Oferecemos:', '- Vale-refeição'
  ].join('\n'), app.getSampleProfile());
  assert.equal(r.lang, 'pt');
  has(r.matched, 'Fatura comercial', 'Romaneio de carga', 'Certificado de origem', 'Desembaraço aduaneiro', 'Logística', 'Exportação', 'Excel');
  has(r.missing, 'SAP', 'Siscomex', 'Gestão de estoque', 'Carta de crédito');
  assert.ok(r.matched.includes('Inglês'));
  hasNot([...r.matched, ...r.missing], 'Equipe', 'Requisitos', 'Domínio', 'Vale-refeição');
});

test('Russian posting: finds inflected forms, not company forms or cities', () => {
  const r = app.analyzeKeywords([
    'Менеджер по логистике, Москва', 'Компания ООО «Северный Причал» ищет сотрудника в отдел логистики.', 'Обязанности:',
    '- Подготовка коммерческих инвойсов и упаковочных листов', '- Подача таможенных деклараций, работа с аккредитивами',
    '- Организация морских перевозок', 'Требования:', '- Уверенное владение Excel и 1С', '- Английский язык на уровне B2', 'Мы предлагаем:', '- ДМС и обучение SAP'
  ].join('\n'), app.getSampleProfile());
  assert.equal(r.lang, 'ru');
  has(r.matched, 'Коммерческий инвойс', 'Упаковочный лист', 'Английский язык', 'Логистика', 'Excel');
  has(r.missing, 'Аккредитив', 'Таможенная декларация', 'Морские перевозки', '1С');
  hasNot([...r.matched, ...r.missing], 'ООО', 'Москва', 'B2', 'ДМС', 'SAP', 'Северный', 'Причал', 'Компания');
});

test('a city in the title is not a skill', () => {
  const { keywords } = app.extractKeywords('Assistant import-export (H/F) \u2013 Lyon\n\nVotre mission est de suivre les expéditions pour notre équipe.');
  hasNot(keywords.map((k) => k.term), 'Lyon');
});

test('other fields: software in Portuguese and Russian, marketing in German', () => {
  const terms = (text) => app.extractKeywords(text).keywords.map((k) => k.term);
  const pt = terms('Desenvolvedor Backend (Remoto)\nRequisitos:\n- Experiência em Python, Go e PostgreSQL\n- Testes unitários e Docker\nVocê vai trabalhar com a nossa equipe.');
  has(pt, 'Python', 'Go', 'PostgreSQL', 'Docker', 'Testes unitários');
  hasNot(pt, 'Remoto', 'Requisitos');
  const ru = terms('Разработчик (Middle)\nМы ожидаем:\n- Опыт работы с Docker и Kafka\n- Понимание принципов машинного обучения\nМы предлагаем гибкий график и ДМС.');
  has(ru, 'Docker', 'Kafka', 'Машинное обучение');
  hasNot(ru, 'Middle', 'ДМС');
  const de = terms('Du unterstützt unser Team bei Kampagnen in Google Ads.\n- Mitarbeit bei der Suchmaschinenoptimierung und in Social Media');
  has(de, 'Google Ads', 'Suchmaschinenoptimierung', 'Social Media');
});

test('detects the supported languages', () => {
  const samples = {
    en: 'We are looking for a colleague who will work with our team in the warehouse.',
    tr: 'Ekibimizde görev alacak, sorumluluk sahibi bir takım arkadaşı arıyoruz.',
    de: 'Wir suchen eine Kollegin oder einen Kollegen für unser Team in der Logistik.',
    fr: 'Nous recherchons une personne pour rejoindre notre équipe dans le service des achats.',
    es: 'Buscamos una persona para trabajar con nuestro equipo en el departamento de compras.',
    pt: 'Procuramos uma pessoa para trabalhar com a nossa equipe no departamento de compras.',
    ru: 'Мы ищем сотрудника, который будет работать с нашей командой в отделе закупок.'
  };
  for (const [lang, text] of Object.entries(samples)) assert.equal(app.detectLanguage(text), lang);
  assert.notEqual(app.detectLanguage('Ми шукаємо працівника для роботи з нашою командою у відділі закупівель.'), 'ru');
});
