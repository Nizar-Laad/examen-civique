// Validateur de contenu — échoue (exit 1) si la banque viole le schéma.
// Usage: node scripts/validate-content.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = join(root, 'content');

const TAXONOMY = {
  principes: ['devise_symboles', 'laicite', 'egalite', 'libertes', 'fiscalite_solidarite'],
  institutions: ['president_executif', 'parlement_lois', 'justice', 'collectivites', 'ue', 'democratie_elections'],
  droits_devoirs: ['droits_fondamentaux', 'devoirs', 'nationalite', 'vote_citoyennete'],
  histoire_culture: ['reperes_historiques', 'personnages', 'geographie', 'culture_patrimoine'],
  vivre_societe: ['travail_emploi', 'sante_protection_sociale', 'education', 'vie_quotidienne_demarches'],
};
const PRINCIPLES = [
  'laicite', 'egalite_hommes_femmes', 'respect_de_la_loi', 'liberte_de_conscience',
  'service_public_neutre', 'secours_a_personne_en_danger', 'fraternite_solidarite',
  'liberte_expression', 'surete_protection',
];

const errors = [];
const warnings = [];

function loadDir(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
    const path = join(dir, f);
    try {
      const data = JSON.parse(readFileSync(path, 'utf8'));
      if (!Array.isArray(data)) { errors.push(`${f}: n'est pas un tableau JSON`); continue; }
      for (const q of data) out.push({ q, file: f });
    } catch (e) {
      errors.push(`${f}: JSON invalide — ${e.message}`);
    }
  }
  return out;
}

const connaissance = loadDir(join(contentDir, 'connaissance'));
const situations = loadDir(join(contentDir, 'situations'));
const all = [...connaissance, ...situations];

// Seed officiel : les prompts de connaissance doivent lui rester fidèles.
const seed = JSON.parse(readFileSync(join(contentDir, 'questions-officielles.seed.json'), 'utf8'));
const seedById = new Map(seed.questions.map((q) => [q.id, q]));

const seen = new Set();
for (const { q, file } of all) {
  const where = `${file} → ${q.id ?? '(sans id)'}`;
  if (!q.id) { errors.push(`${where}: id manquant`); continue; }
  if (seen.has(q.id)) errors.push(`${where}: id dupliqué`);
  seen.add(q.id);

  if (!Array.isArray(q.options) || q.options.length !== 4)
    errors.push(`${where}: doit avoir exactement 4 options`);
  else if (q.options.some((o) => typeof o !== 'string' || !o.trim()))
    errors.push(`${where}: option vide`);
  else if (new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4)
    errors.push(`${where}: options dupliquées`);

  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3)
    errors.push(`${where}: correctIndex doit être un entier 0-3`);

  if (!TAXONOMY[q.themeKey]) errors.push(`${where}: themeKey inconnu "${q.themeKey}"`);
  else if (!TAXONOMY[q.themeKey].includes(q.subTheme))
    errors.push(`${where}: subTheme "${q.subTheme}" hors taxonomie pour ${q.themeKey}`);

  if (!q.explanation?.fr?.trim()) errors.push(`${where}: explanation.fr manquante`);
  if (!q.prompt?.trim()) errors.push(`${where}: prompt manquant`);
  if (q.mention !== 'naturalisation') errors.push(`${where}: mention invalide`);

  if (q.kind === 'situation') {
    if (!PRINCIPLES.includes(q.principle))
      errors.push(`${where}: situation sans principle valide (reçu: "${q.principle}")`);
    if (q.source?.type !== 'entrainement')
      errors.push(`${where}: une situation doit avoir source.type "entrainement"`);
  } else if (q.kind === 'connaissance') {
    const s = seedById.get(q.id);
    if (!s) errors.push(`${where}: id absent du seed officiel`);
    else if (s.prompt !== q.prompt)
      errors.push(`${where}: prompt modifié par rapport au seed officiel`);
    if (q.source?.type !== 'officiel') errors.push(`${where}: source.type doit être "officiel"`);
  } else {
    errors.push(`${where}: kind invalide "${q.kind}"`);
  }

  if (q.review === true) warnings.push(`${where}: marqué review:true (à vérifier humainement)`);
}

// Couverture : chaque question du seed doit être authorée.
const authoredIds = new Set(connaissance.map(({ q }) => q.id));
const missing = seed.questions.filter((q) => !authoredIds.has(q.id));
if (missing.length > 0)
  errors.push(`${missing.length}/${seed.questions.length} questions du seed non authorées (ex: ${missing.slice(0, 3).map((q) => q.id).join(', ')})`);

// Traductions : ids orphelins = erreur ; couverture incomplète = simple info.
const translationsDir = join(contentDir, 'translations');
if (existsSync(translationsDir)) {
  const allIds = new Set(all.map(({ q }) => q.id));
  const translatedIds = new Set();
  for (const f of readdirSync(translationsDir).filter((f) => f.endsWith('.i18n.json'))) {
    try {
      const data = JSON.parse(readFileSync(join(translationsDir, f), 'utf8'));
      for (const [id, langs] of Object.entries(data)) {
        if (!allIds.has(id)) errors.push(`translations/${f}: id inconnu "${id}"`);
        else if (!langs || typeof langs !== 'object' || Object.values(langs).some((v) => typeof v !== 'string' || !v.trim()))
          errors.push(`translations/${f}: traduction vide ou invalide pour "${id}"`);
        else translatedIds.add(id);
      }
    } catch (e) {
      errors.push(`translations/${f}: JSON invalide — ${e.message}`);
    }
  }
  console.log(`Traductions: ${translatedIds.size}/${allIds.size} questions couvertes`);
}

console.log(`Connaissance: ${connaissance.length} · Situations: ${situations.length}`);
if (warnings.length) console.log(`⚠ ${warnings.length} question(s) à revoir (review:true)`);
if (errors.length) {
  console.error(`\n✗ ${errors.length} erreur(s):`);
  for (const e of errors.slice(0, 50)) console.error('  - ' + e);
  if (errors.length > 50) console.error(`  … et ${errors.length - 50} de plus`);
  process.exit(1);
}
console.log('✓ Contenu valide');
