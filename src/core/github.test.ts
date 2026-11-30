import {
  contentsUrl,
  fetchGithubText,
  fetchStudyFiles,
  GithubError,
  parseRepo,
  type GithubSource,
} from './github';

const SRC: GithubSource = {
  repo: 'me/lingo',
  branch: 'main',
  notesPath: 'data/notes.md',
  stemsPath: 'data/vocab_counter.py',
};

const reply = (status: number, body = '') => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => body,
});

describe('parseRepo', () => {
  test.each([
    ['me/lingo', 'me/lingo'],
    ['  me/lingo  ', 'me/lingo'],
    ['https://github.com/me/lingo', 'me/lingo'],
    ['https://github.com/me/lingo.git', 'me/lingo'],
    ['me/lingo/', 'me/lingo'],
  ])('%j → %j', (input, out) => expect(parseRepo(input)).toBe(out));
  test.each(['', 'lingo', 'a/b/c', 'me /lingo'])('rejects %j', (input) =>
    expect(parseRepo(input)).toBeNull(),
  );
});

test('contentsUrl builds the API address and encodes odd file names', () => {
  expect(contentsUrl(SRC, 'data/notes.md')).toBe(
    'https://api.github.com/repos/me/lingo/contents/data/notes.md?ref=main',
  );
  expect(contentsUrl(SRC, '/my data/turkic notes.md')).toContain(
    '/contents/my%20data/turkic%20notes.md',
  );
  expect(() => contentsUrl({ repo: 'nonsense', branch: 'main' }, 'x')).toThrow(GithubError);
});

describe('fetchGithubText', () => {
  test('sends the raw media type, and the token only when given', async () => {
    const calls: { url: string; headers: Record<string, string> }[] = [];
    const fetchImpl = async (url: string, init: { headers: Record<string, string> }) => {
      calls.push({ url, headers: init.headers });
      return reply(200, 'hello');
    };
    expect(await fetchGithubText(SRC, 'data/notes.md', { fetchImpl })).toBe('hello');
    expect(calls[0].headers.Accept).toBe('application/vnd.github.raw+json');
    expect(calls[0].headers.Authorization).toBeUndefined();

    await fetchGithubText({ ...SRC, token: ' ghp_abc ' }, 'data/notes.md', { fetchImpl });
    expect(calls[1].headers.Authorization).toBe('Bearer ghp_abc');
  });

  test('friendly errors', async () => {
    const run = (status: number, extra: Partial<GithubSource> = {}, optional = false) =>
      fetchGithubText({ ...SRC, ...extra }, 'data/notes.md', {
        fetchImpl: async () => reply(status),
        optional,
      });
    await expect(run(404)).rejects.toThrow(/private/);
    await expect(run(404, { token: 'x' })).rejects.toThrow(/token can read/);
    await expect(run(401)).rejects.toThrow(/token/);
    await expect(run(403)).rejects.toThrow(/rate limit|permission/);
    await expect(run(500)).rejects.toThrow(/500/);
    await expect(run(404, {}, true)).resolves.toBeNull();
  });

  test('network failure', async () => {
    const fetchImpl = async () => {
      throw new Error('boom');
    };
    await expect(fetchGithubText(SRC, 'x', { fetchImpl })).rejects.toThrow(/internet/);
  });
});

describe('fetchStudyFiles', () => {
  test('returns both files; the stems file is optional', async () => {
    const files: Record<string, string> = {
      'data/notes.md': 'NOTES',
      'data/vocab_counter.py': 'PY',
    };
    const fetchImpl = async (url: string) => {
      const path = decodeURIComponent(url.split('/contents/')[1].split('?')[0]);
      return path in files ? reply(200, files[path]) : reply(404);
    };
    expect(await fetchStudyFiles(SRC, fetchImpl)).toEqual({ notes: 'NOTES', stems: 'PY' });
    delete files['data/vocab_counter.py'];
    expect(await fetchStudyFiles(SRC, fetchImpl)).toEqual({ notes: 'NOTES', stems: null });
    delete files['data/notes.md'];
    await expect(fetchStudyFiles(SRC, fetchImpl)).rejects.toThrow(GithubError);
  });
});
