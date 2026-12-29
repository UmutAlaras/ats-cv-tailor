'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { app, plain } = require('./load-app');

const DEVELOPER = {
  personal: { fullName: 'Jo Ray' },
  summary: 'Backend developer with 5 years of experience in payment systems. Reduced cloud costs by $1.2M.',
  experience: [
    {
      id: 'exp-1', role: 'Backend Developer', company: 'Finch Pay', startDate: 'Mar 2022', endDate: 'Present',
      bullets: [
        'Cut API latency by 40% and saved $1,200 per month on AWS.',
        'Grew test coverage from 55% to 80% over 18 months.',
        'Handled 3x more traffic after moving 12 services to Kubernetes.',
        'Processed 2.5 million payments per day in Go and PostgreSQL.'
      ]
    },
    { id: 'exp-2', role: 'Junior Developer', company: 'Acme', startDate: '2020', endDate: '2022', bullets: ['Wrote Java services for a team of ten people.', 'Managed a budget of EUR 15,000.'] }
  ],
  projects: [{ id: 'proj-1', name: 'Tiny Queue', technologies: ['Zig', 'Go'], bullets: ['Built a job queue that handles 10k jobs per second.'] }],
  skills: [{ category: 'Tools', items: ['Go', 'Java', 'Kubernetes', 'AWS', 'PostgreSQL', 'Docker'] }]
};

const EXPORTER = {
  personal: { fullName: 'Ay\u015fe Y\u0131lmaz' },
  summary: 'Dış ticaret alanında 4 yıl deneyimli ihracat uzmanı. Akreditifli ödemeler ve gümrük süreçleri konusunda bilgi sahibi.',
  experience: [{
    id: 'exp-1', role: 'İhracat Uzmanı', company: 'Çınar Tekstil', startDate: 'Oca 2022', endDate: 'Halen',
    bullets: [
      'Yıllık 2,5 milyon dolar tutarındaki ihracatın akreditif ve gümrük evraklarını hazırladı.',
      'Navlun maliyetlerini %12 azalttı.',
      '2023 yılında 3 yeni ülkeye satış başlattı ve SAP ile 1.500 siparişi takip etti.'
    ]
  }],
  skills: [{ category: 'Yetenekler', items: ['Akreditif', 'SAP', 'Gümrük işlemleri', 'Excel'] }]
};

const response = (parts = {}) => ({
  matchScore: 70, matchedKeywords: [], missingKeywords: [], tailoredSummary: '',
  tailoredExperience: [], tailoredProjects: [], prioritizedSkills: [], ...parts
});
const guard = (profile, parts, options) => app.applyIntegrityGuard(profile, app.validateResponse(response(parts)), options);

/** Sends one AI line through the guard: 'kept', 'warned' or 'removed'. */
function judge(profile, id, text, { missing = [], jdLang = 'en' } = {}) {
  const parts = { missingKeywords: missing };
  if (id === 'summary') parts.tailoredSummary = text;
  else parts[id.startsWith('exp') ? 'tailoredExperience' : 'tailoredProjects'] = [{ id, role: '', bullets: [text] }];
  const { cv, audit } = guard(profile, parts, { jdLang });
  const used = id === 'summary' ? cv.summary === text : [...cv.experience, ...cv.projects].find((e) => e.id === id).bullets.includes(text);
  if (!used) return 'removed';
  return audit.some((a) => a.level === 'warning') ? 'warned' : 'kept';
}

function judgeAll(expected, profile, options, lines) {
  for (const [id, text] of lines) assert.equal(judge(profile, id, text, options), expected, id + ': ' + text);
}

test('keeps honest rewording in English', () => judgeAll('kept', DEVELOPER, {}, [
  ['summary', 'Backend developer with 5+ years of experience in payment systems who cut cloud costs by $1.2 million.'],
  ['summary', 'Backend developer with five years of experience in payment systems.'],
  ['exp-1', 'Saved 1,200 USD per month on AWS and reduced API latency by 40 percent.'],
  ['exp-1', 'Scaled to three times the traffic by moving twelve services to Kubernetes.'],
  ['exp-1', 'Processed 2,500,000 payments per day using Go and PostgreSQL.'],
  ['exp-2', 'Managed a budget of 15.000 euros.'],
  ['exp-2', 'Developed Java services in a team of 10 people.'],
  ['proj-1', 'Built a job queue in Zig that handles 10,000 jobs per second.']
]));

test('keeps honest rewording in and into Turkish', () => {
  judgeAll('kept', DEVELOPER, { jdLang: 'tr' }, [
    ['summary', 'Ödeme sistemleri alanında 5 yıllık deneyime sahip backend geliştirici. Bulut maliyetlerini 1,2 milyon dolar azalttı.'],
    ['exp-1', 'API gecikmesini %40 azalttı ve AWS üzerinde ayda 1.200 dolar tasarruf sağladı.'],
    ['exp-1', '12 servisi Kubernetes\'e taşıyarak 3 kat daha fazla trafiği karşıladı.']
  ]);
  judgeAll('kept', EXPORTER, { jdLang: 'tr' }, [
    ['exp-1', '2023 yılında 3 yeni ülkede satışları başlattı ve SAP\'de 1500 siparişi takip etti.'],
    ['exp-1', 'Navlun maliyetlerinde yüzde 12 tasarruf sağladı.']
  ]);
  judgeAll('kept', EXPORTER, {}, [['exp-1', 'Prepared letter of credit and customs documents for exports worth 2.5 million dollars per year.']]);
});

const TRADER = {
  personal: { fullName: 'Jo Ray' },
  summary: 'Export specialist with 5 years of experience.',
  experience: [{
    id: 'exp-1', role: 'Export Specialist', company: 'Finch', startDate: '2020', endDate: '2022',
    bullets: ['Prepared customs documents for exports worth $2.5 million per year.', 'Reduced freight costs by 12% in 3 months.', 'Tracked 1,500 orders in SAP with ten carriers.']
  }],
  skills: [{ category: 'Tools', items: ['SAP', 'Excel'] }]
};

test('Portuguese: keeps honest translations and removes invented numbers', () => {
  judgeAll('kept', TRADER, { jdLang: 'pt' }, [
    ['summary', 'Especialista em exportação com 5 anos de experiência.'],
    ['exp-1', 'Preparou a documentação aduaneira de exportações no valor de 2,5 milhões de dólares por ano.'],
    ['exp-1', 'Reduziu os custos de frete em 12 por cento em 3 meses.'],
    ['exp-1', 'Acompanhou 1.500 pedidos no SAP com dez transportadoras.']
  ]);
  judgeAll('removed', TRADER, { jdLang: 'pt' }, [
    ['summary', 'Especialista em exportação com 12 anos de experiência.'],
    ['exp-1', 'Gerenciou um orçamento de R$ 12 mil.'],
    ['exp-1', 'Preparou exportações no valor de 3 milhões de reais.']
  ]);
  judgeAll('warned', TRADER, { jdLang: 'pt' }, [['exp-1', 'Coordenou o trabalho em sete países.']]);
});

test('Russian: keeps honest translations and removes invented numbers', () => {
  judgeAll('kept', TRADER, { jdLang: 'ru' }, [
    ['summary', 'Специалист по экспорту с опытом работы 5 лет.'],
    ['summary', 'Специалист по экспорту с 5-летним опытом.'],
    ['exp-1', 'Подготовил таможенные документы для экспорта на 2,5 млн долларов в год.'],
    ['exp-1', 'Сократил затраты на фрахт на 12 процентов за 3 месяца.'],
    ['exp-1', 'Отследил 1 500 заказов в SAP, работал с десятью перевозчиками.']
  ]);
  judgeAll('removed', TRADER, { jdLang: 'ru' }, [
    ['summary', 'Специалист по экспорту с опытом работы 12 лет.'],
    ['exp-1', 'Управлял бюджетом 12 млн руб.'],
    ['exp-1', 'Сократил затраты за 12 месяцев.']
  ]);
  judgeAll('removed', TRADER, { jdLang: 'ru', missing: ['Аккредитив'] }, [['exp-1', 'Работал с аккредитивами в SAP.']]);
  judgeAll('warned', TRADER, { jdLang: 'ru' }, [['exp-1', 'Работал с семью странами.'], ['exp-1', 'Готовил таможенные документы для Газпрома.']]);
});

test('removes invented numbers, also in unusual spellings', () => judgeAll('removed', DEVELOPER, {}, [
  ['summary', 'Backend developer with 8 years of experience.'],
  ['exp-1', 'Improved latency 12x on AWS.'],
  ['exp-1', 'Moved \uff14\uff17 services to Kubernetes.'],
  ['exp-1', 'Moved \u0664\u0667 services to Kubernetes.'],
  ['exp-1', 'Ran 1\u200b2\u206099 services.']
]));

test('a number only supports the same unit in the same entry', () => judgeAll('removed', DEVELOPER, {}, [
  ['summary', 'Backend developer with 40 years of experience.'], // from "40%"
  ['exp-1', 'Cut API latency by 80% and costs by $40.'],
  ['exp-2', 'Cut API latency by 40%.'], // from exp-1
  ['proj-1', 'Handled 10k jobs for $10k.']
]));

test('removes hard skills that the AI itself lists as missing', () => {
  judgeAll('removed', EXPORTER, { missing: ['Power BI'] }, [['exp-1', 'Built Power BI reports for customs data.']]);
  // Everyday words are too common to delete a line over.
  assert.notEqual(judge(DEVELOPER, 'exp-2', 'Wrote Java services with clear communication in a team of ten people.', { missing: ['Communication'] }), 'removed');
});

test('warns about unknown names, moved tools and quantities in words', () => judgeAll('warned', DEVELOPER, {}, [
  ['exp-1', 'Moved services to Kubernetes for Netflix and Spotify.'],
  ['exp-2', 'Deployed Java services to Kubernetes on AWS.'],
  ['exp-1', 'Moved forty-seven services to Kubernetes.']
]));

test('a warning names the line it is about', () => {
  const text = 'Moved services to Kubernetes for Netflix.';
  const { audit } = guard(DEVELOPER, { tailoredExperience: [{ id: 'exp-1', role: '', bullets: [text] }] });
  assert.equal(audit.find((a) => a.level === 'warning').about, text);
});

test('company, dates and title come from the profile', () => {
  const { cv } = guard(DEVELOPER, { tailoredExperience: [{ id: 'exp-2', role: 'CTO', bullets: ['Wrote Java services.'] }] });
  const { role, company, startDate } = cv.experience[0];
  assert.deepEqual({ role, company, startDate }, { role: 'Junior Developer', company: 'Acme', startDate: '2020' });
});

test('a translated title is used and reported', () => {
  const { cv, audit } = guard(EXPORTER, {
    tailoredSummary: 'Export specialist with 4 years of experience in foreign trade and customs procedures.',
    tailoredExperience: [{ id: 'exp-1', role: 'Export Specialist', bullets: ['Reduced freight costs by 12%.'] }]
  }, { jdLang: 'en' });
  assert.equal(cv.experience[0].role, 'Export Specialist');
  assert.ok(audit.some((a) => /translated by the AI/.test(a.text)));
});

test('drops unknown and repeated ids and keeps entries the AI left out', () => {
  const entry = (id) => ({ id, role: '', bullets: ['Wrote Java services.'] });
  const { cv, audit } = guard(DEVELOPER, { tailoredExperience: ['exp-2', 'exp-2', 'exp-99', '__proto__'].map(entry) });
  assert.deepEqual(plain(cv.experience.map((e) => e.id)), ['exp-2', 'exp-1']);
  assert.equal(audit.filter((a) => a.level === 'removed').length, 3);
});

test('restores the original bullets when none survive', () => {
  const { cv } = guard(DEVELOPER, { tailoredExperience: [{ id: 'exp-2', role: '', bullets: ['Led 99 people.'] }] });
  assert.deepEqual(plain(cv.experience[0].bullets), DEVELOPER.experience[1].bullets);
});

test('skills are only reordered, never added or lost', () => {
  const { cv, audit } = guard(DEVELOPER, { prioritizedSkills: ['docker', 'Rust'] });
  assert.equal(cv.skills[0].items[0], 'Docker');
  assert.deepEqual(plain(cv.skills[0].items).sort(), DEVELOPER.skills[0].items.slice().sort());
  assert.ok(audit.some((a) => a.level === 'removed' && a.text.includes('Rust')));
});

test('an empty answer leaves the CV unchanged', () => {
  const sample = app.getSampleProfile();
  assert.deepEqual(plain(guard(sample, {}).cv), plain(sample));
});
