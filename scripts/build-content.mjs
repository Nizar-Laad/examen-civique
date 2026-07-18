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

const questions = [
  ...loadDir(join(root, 'content', 'connaissance')),
  ...loadDir(join(root, 'content', 'situations')),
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
  const t = translations.get(q.id);
  if (t) {
    q.explanation = { ...q.explanation, ...t };
    translated++;
  }
}

const outDir = join(root, 'src', 'generated');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'questions.json'), JSON.stringify(questions, null, 1), 'utf8');

const byKind = {};
for (const q of questions) byKind[q.kind] = (byKind[q.kind] ?? 0) + 1;
console.log(`✓ src/generated/questions.json — ${questions.length} questions`, byKind);
console.log(`  traductions fusionnées : ${translated}/${questions.length} questions`);
