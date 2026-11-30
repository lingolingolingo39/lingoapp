import { lowerFor } from './counter';
import { compileStem } from './stems';

interface NoteLike {
  id: string;
  kind: string;
  bodyMd: string;
}

/**
 * Trap / etymology notes that mention the word, found with the word's own stems.
 * Skipped for tiny function words ("one", "I / we") because they match almost everything.
 */
export function relatedNotes<T extends NoteLike>(
  stemsByLang: Record<string, string[]>,
  notes: T[],
  limit = 5,
): T[] {
  const patterns = Object.entries(stemsByLang).flatMap(([lang, list]) =>
    list.map((s) => [lang, compileStem(s)] as const),
  );
  if (patterns.length === 0) return [];
  const out: T[] = [];
  for (const n of notes) {
    if (n.kind === 'grammar') continue;
    const hit = patterns.some(([lang, re]) => re.test(lowerFor(lang, n.bodyMd)));
    if (hit) out.push(n);
    if (out.length >= limit) break;
  }
  return out;
}
