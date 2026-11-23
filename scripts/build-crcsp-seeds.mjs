// Construit les seeds officiels CR/CSP depuis les pages HTML du ministère,
// calcule la réutilisation vs la banque naturalisation, et émet les lots
// d'authoring pour les questions réellement nouvelles.
// Usage: node scripts/build-crcsp-seeds.mjs <liste-cr.html> <liste-csp.html> <out-slices-dir>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [crPath, cspPath, slicesDir] = process.argv.slice(2);

const THEME_KEYS = {
  'Principes et valeurs de la République': 'principes',
  'Système institutionnel et politique': 'institutions',
  'Droits et devoirs': 'droits_devoirs',
  'Histoire géographie et culture': 'histoire_culture',
  'Histoire, géographie et culture': 'histoire_culture',
  'Vivre dans la société française': 'vivre_societe',
};
const THEME_CANON = {
  principes: 'Principes et valeurs de la République',
  institutions: 'Système institutionnel et politique',
  droits_devoirs: 'Droits et devoirs',
  histoire_culture: 'Histoire, géographie et culture',
  vivre_societe: 'Vivre dans la société française',
};

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
}

function parseList(html) {
  const out = [];
  const themeRe = /<b>([^<]+?)\s*:?\s*<\/b><\/p>\s*<ul>([\s\S]*?)<\/ul>/g;
  let m;
  while ((m = themeRe.exec(html))) {
    const theme = decodeEntities(m[1].trim());
    const themeKey = THEME_KEYS[theme];
    if (!themeKey) throw new Error(`Thème inconnu: "${theme}"`);
    for (const x of m[2].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)) {
      const prompt = decodeEntities(x[1].replace(/<[^>]+>/g, '').trim()).replace(/\s+/g, ' ');
      if (prompt) out.push({ themeKey, prompt });
    }
  }
  return out;
}

export function key(s) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\[\s*…\s*\]|\.{3}|…/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slug(s) {
  return key(s).split(' ').slice(0, 7).join('-');
}

function tokens(s) {
  return new Set(key(s).split(' ').filter((w) => w.length > 2));
}
function jaccard(a, b) {
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / (a.size + b.size - inter || 1);
}

function buildSeed(mention, entries, sourceUrl) {
  const counters = {};
  const questions = entries.map((e) => {
    counters[e.themeKey] = (counters[e.themeKey] ?? 0) + 1;
    const n = String(counters[e.themeKey]).padStart(3, '0');
    return {
      id: `${mention}-${e.themeKey}-${n}-${slug(e.prompt)}`,
      theme: THEME_CANON[e.themeKey],
      themeKey: e.themeKey,
      mention,
      prompt: e.prompt,
    };
  });
  return {
    meta: {
      mention,
      source: `Ministère de l'Intérieur — formation-civique.interieur.gouv.fr, consulté le 2026-11-23`,
      url: sourceUrl,
      license: 'Licence Ouverte / Etalab 2.0',
      total: questions.length,
    },
    questions,
  };
}

const crEntries = parseList(readFileSync(crPath, 'utf8'));
const cspEntries = parseList(readFileSync(cspPath, 'utf8'));
const crSeed = buildSeed('cr', crEntries, 'https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-cr/');
const cspSeed = buildSeed('csp', cspEntries, 'https://formation-civique.interieur.gouv.fr/examen-civique/liste-officielle-des-questions-de-connaissance-csp/');
writeFileSync(join(root, 'content', 'questions-officielles-cr.seed.json'), JSON.stringify(crSeed, null, 1), 'utf8');
writeFileSync(join(root, 'content', 'questions-officielles-csp.seed.json'), JSON.stringify(cspSeed, null, 1), 'utf8');

// banque naturalisation authorée (source de réutilisation + suggestions)
const natSeed = JSON.parse(readFileSync(join(root, 'content', 'questions-officielles.seed.json'), 'utf8'));
const nat = JSON.parse(readFileSync(join(root, 'src', 'generated', 'questions.json'), 'utf8'))
  .filter((q) => q.kind === 'connaissance');
const natByKey = new Map(nat.map((q) => [key(q.prompt), q]));
const natToks = nat.map((q) => ({ q, t: tokens(q.prompt) }));

// questions à authorer : clés CR∪CSP absentes de la banque nat (dédupliquées)
const need = new Map();
for (const e of [...crSeed.questions, ...cspSeed.questions]) {
  const k = key(e.prompt);
  if (natByKey.has(k) || need.has(k)) continue;
  const t = tokens(e.prompt);
  let best = null;
  for (const n of natToks) {
    const j = jaccard(t, n.t);
    if (j > 0.55 && (!best || j > best.j)) best = { j, q: n.q };
  }
  need.set(k, {
    key: k,
    prompt: e.prompt,
    themeKey: e.themeKey,
    similar: best
      ? { prompt: best.q.prompt, options: best.q.options, correctIndex: best.q.correctIndex, explanationFr: best.q.explanation.fr, subTheme: best.q.subTheme }
      : null,
  });
}

const all = [...need.values()];
mkdirSync(slicesDir, { recursive: true });
const SLICES = 7;
const per = Math.ceil(all.length / SLICES);
for (let i = 0; i < SLICES; i++) {
  const slice = all.slice(i * per, (i + 1) * per);
  if (slice.length) writeFileSync(join(slicesDir, `slice-${i + 1}.json`), JSON.stringify(slice, null, 1), 'utf8');
}

const reusedCr = crSeed.questions.filter((q) => natByKey.has(key(q.prompt))).length;
const reusedCsp = cspSeed.questions.filter((q) => natByKey.has(key(q.prompt))).length;
console.log(`✓ seeds: CR ${crSeed.questions.length} (réutilisables nat: ${reusedCr}) · CSP ${cspSeed.questions.length} (réutilisables: ${reusedCsp})`);
console.log(`✓ à authorer (clés uniques): ${all.length}, avec suggestion proche: ${all.filter((x) => x.similar).length}, en ${Math.min(SLICES, Math.ceil(all.length / per))} lots → ${slicesDir}`);
