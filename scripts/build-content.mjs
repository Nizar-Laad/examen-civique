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

const outDir = join(root, 'src', 'generated');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'questions.json'), JSON.stringify(questions, null, 1), 'utf8');

const byKind = {};
for (const q of questions) byKind[q.kind] = (byKind[q.kind] ?? 0) + 1;
console.log(`✓ src/generated/questions.json — ${questions.length} questions`, byKind);
