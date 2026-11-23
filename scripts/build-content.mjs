// Fusionne content/connaissance/*.json + content/situations/*.json
// en un seul src/generated/questions.json embarqué dans le bundle (offline).
// Usage: node scripts/build-content.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadDir(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
}

// clé de rapprochement tolérante (identique à build-crcsp-seeds.mjs)
function key(s) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\[\s*…\s*\]|\.{3}|…/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const natQuestions = loadDir(join(root, 'content', 'connaissance'));
const situationQuestions = loadDir(join(root, 'content', 'situations'));

// ---- Matérialisation CR / CSP : seed officiel + (pool authoré | réutilisation nat) ----
const natByKey = new Map(natQuestions.map((q) => [key(q.prompt), q]));
const pool = new Map(
  loadDir(join(root, 'content', 'authoring-pool')).map((p) => [p.key, p]),
);

function materializeMention(mention) {
  const seedPath = join(root, 'content', `questions-officielles-${mention}.seed.json`);
  if (!existsSync(seedPath)) return [];
  const seed = JSON.parse(readFileSync(seedPath, 'utf8'));
  const out = [];
  const missing = [];
  for (const s of seed.questions) {
    const k = key(s.prompt);
    const src = pool.get(k) ?? natByKey.get(k);
    if (!src) {
      missing.push(s.id);
      continue;
    }
    out.push({
      // id nat d'origine quand le contenu est réutilisé → héritage des traductions ;
      // clé de pool quand le contenu est authoré → traductions pool-*.i18n.json
      _natId: natByKey.get(k)?.id,
      _poolKey: pool.has(k) ? k : undefined,
      id: s.id,
      theme: s.theme,
      themeKey: s.themeKey,
      subTheme: src.subTheme,
      mention,
      kind: 'connaissance',
      prompt: s.prompt, // l'intitulé officiel de CETTE liste, jamais celui de la source
      options: src.options,
      correctIndex: src.correctIndex,
      explanation: src.explanation,
      source: {
        type: 'officiel',
        label: `Ministère de l'Intérieur — liste officielle ${mention.toUpperCase()}, formation-civique.interieur.gouv.fr`,
        url: seed.meta.url,
        license: 'Etalab-2.0',
      },
      review: src.review ?? false,
    });
  }
  if (missing.length > 0)
    throw new Error(
      `${mention}: ${missing.length} question(s) du seed sans contenu authoré (pool ou nat). Ex: ${missing.slice(0, 3).join(', ')}`,
    );
  return out;
}

const questions = [
  ...natQuestions,
  ...materializeMention('cr'),
  ...materializeMention('csp'),
  ...situationQuestions,
].sort((a, b) => a.id.localeCompare(b.id));

// Fusion des traductions d'explications : content/translations/*.i18n.json
// au format { "<question-id>": { "ar": "...", "en": "..." } }
const translationsDir = join(root, 'content', 'translations');
const translations = new Map();
if (existsSync(translationsDir)) {
  for (const f of readdirSync(translationsDir).filter((f) => f.endsWith('.i18n.json'))) {
    const data = JSON.parse(readFileSync(join(translationsDir, f), 'utf8'));
    for (const [id, langs] of Object.entries(data)) {
      translations.set(id, { ...(translations.get(id) ?? {}), ...langs });
    }
  }
}
let translated = 0;
for (const q of questions) {
  const t =
    translations.get(q.id) ??
    (q._natId ? translations.get(q._natId) : undefined) ??
    (q._poolKey ? translations.get(q._poolKey) : undefined);
  if (t) {
    q.explanation = { ...q.explanation, ...t };
    translated++;
  }
  delete q._natId;
  delete q._poolKey;
}

const outDir = join(root, 'src', 'generated');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'questions.json'), JSON.stringify(questions, null, 1), 'utf8');

const byMention = {};
for (const q of questions)
  byMention[q.kind === 'situation' ? 'situations' : q.mention] =
    (byMention[q.kind === 'situation' ? 'situations' : q.mention] ?? 0) + 1;
console.log(`✓ src/generated/questions.json — ${questions.length} questions`, byMention);
console.log(`  traductions fusionnées : ${translated}/${questions.length} questions`);
