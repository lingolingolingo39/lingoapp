/** Fetching your study files from a GitHub repository (the same repo the app code lives in, or another). */

export interface GithubSource {
  /** "owner/name", e.g. "someone/lingoapp". */
  repo: string;
  branch: string;
  /** Path of the notes file inside the repo, e.g. "data/notes.md". */
  notesPath: string;
  /** Path of vocab_counter.py inside the repo (optional file). */
  stemsPath: string;
  /** A read-only access token. Leave empty for a public repository. */
  token?: string;
}

export const DEFAULT_SOURCE: GithubSource = {
  repo: 'lingolingolingo39/lingoapp',
  branch: 'main',
  notesPath: 'data/notes.md',
  stemsPath: 'data/vocab_counter.py',
};

export class GithubError extends Error {}

/** Parses "owner/name" (also accepts a full github.com URL). Returns null if it is not valid. */
export function parseRepo(input: string): string | null {
  const cleaned = input
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\.git$/i, '')
    .replace(/\/+$/, '');
  return /^[\w.-]+\/[\w.-]+$/.test(cleaned) ? cleaned : null;
}

export function contentsUrl(src: Pick<GithubSource, 'repo' | 'branch'>, path: string): string {
  const repo = parseRepo(src.repo);
  if (!repo) throw new GithubError('The repository must look like owner/name.');
  const encodedPath = path.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  return `https://api.github.com/repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(src.branch || 'main')}`;
}

type FetchLike = (
  url: string,
  init: { headers: Record<string, string> },
) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
}>;

/**
 * Downloads one text file. Returns null if the file does not exist (404) and `optional` is set.
 * Uses GitHub's "raw" media type, so the response is the file itself.
 */
export async function fetchGithubText(
  src: GithubSource,
  path: string,
  opts: { optional?: boolean; fetchImpl?: FetchLike } = {},
): Promise<string | null> {
  const doFetch = opts.fetchImpl ?? (fetch as unknown as FetchLike);
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.raw+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (src.token?.trim()) headers.Authorization = `Bearer ${src.token.trim()}`;

  let res;
  try {
    res = await doFetch(contentsUrl(src, path), { headers });
  } catch (e) {
    if (e instanceof GithubError) throw e;
    throw new GithubError('Could not reach GitHub. Check your internet connection.');
  }
  if (res.ok) return res.text();
  if (res.status === 404) {
    if (opts.optional) return null;
    throw new GithubError(
      src.token?.trim()
        ? `Could not find ${path}. Check the repository name, branch and file path (and that the token can read this repository).`
        : `Could not find ${path}. Check the name, branch and path. If the repository is private you also need a token.`,
    );
  }
  if (res.status === 401)
    throw new GithubError('GitHub rejected the token. It may be wrong or expired.');
  if (res.status === 403)
    throw new GithubError('GitHub refused the request (rate limit or missing permission).');
  throw new GithubError(`GitHub answered with an error (${res.status}).`);
}

/** Fetches notes.md and (if present) vocab_counter.py. */
export async function fetchStudyFiles(
  src: GithubSource,
  fetchImpl?: FetchLike,
): Promise<{ notes: string; stems: string | null }> {
  const notes = await fetchGithubText(src, src.notesPath, { fetchImpl });
  const stems = src.stemsPath.trim()
    ? await fetchGithubText(src, src.stemsPath, { optional: true, fetchImpl })
    : null;
  return { notes: notes as string, stems };
}
