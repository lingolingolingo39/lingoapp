/** Lowercase + strip markdown asterisks so searching "qoʻl" finds "**qoʻl**". */
export const normalize = (s: string) => s.toLowerCase().replace(/[*_`]/g, '');

/** True if every word typed in `query` appears somewhere in the haystacks. Empty query = match. */
export function matchesQuery(haystacks: (string | null | undefined)[], query: string): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const hay = haystacks.map((h) => normalize(h ?? '')).join('\n');
  return tokens.every((t) => hay.includes(t));
}
