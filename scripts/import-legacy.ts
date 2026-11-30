/**
 * Builds assets/seed.json from docs/legacy/* (run: npm run import-legacy).
 * Runs on your computer at build time, never on the phone. Does not modify the legacy files.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildSeed } from '../src/core/legacyParse';

if (require.main === module) {
  const root = join(__dirname, '..');
  const notes = readFileSync(join(root, 'docs/legacy/turkic-mongolian-notes.md'), 'utf8');
  const py = readFileSync(join(root, 'docs/legacy/vocab_counter.py'), 'utf8');
  const seed = buildSeed(notes, py);
  writeFileSync(join(root, 'assets/seed.json'), JSON.stringify(seed) + '\n');
  const missing = seed.words.filter((w) => w.legacyCount === null || w.forms.tr.stems.length === 0);
  console.log(
    `seed.json: ${seed.sentences.length} sentences, ${seed.words.length} words, ${seed.notes.length} notes`,
  );
  if (missing.length)
    console.log('Words without stems/count:', missing.map((w) => w.key).join(', '));
}
