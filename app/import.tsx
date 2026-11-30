import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';

import { fetchStudyFiles, GithubError } from '@/core/github';
import { buildSeed } from '@/core/legacyParse';
import { loadSource } from '@/db/githubSource';
import { useUndoInfo } from '@/db/hooks';
import { applyImport, planImport, undoLastImport, type ImportPlan } from '@/db/importMerge';
import { useDb } from '@/db/provider';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { readPickedText } from '@/ui/readPicked';
import { useTheme } from '@/ui/theme';

interface Picked {
  name: string;
  text: string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const list = (items: string[], max = 8) =>
  items.length <= max
    ? items.join(', ')
    : `${items.slice(0, max).join(', ')} … (+${items.length - max} more)`;

export default function ImportScreen() {
  const t = useTheme();
  const router = useRouter();
  const db = useDb();
  const undo = useUndoInfo();
  const [notes, setNotes] = useState<Picked | null>(null);
  const [py, setPy] = useState<Picked | null>(null);
  const [removeMissing, setRemoveMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ImportPlan | null>(null);
  const [fetching, setFetching] = useState(false);

  const pick = async (set: (p: Picked) => void) => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets[0]) return;
      const asset = res.assets[0];
      set({ name: asset.name, text: await readPickedText(asset) });
      setError(null);
      setDone(null);
    } catch (e) {
      setError(`Could not read that file: ${String(e)}`);
    }
  };

  const fromGithub = async () => {
    setFetching(true);
    setError(null);
    try {
      const src = await loadSource(db);
      const files = await fetchStudyFiles(src);
      setNotes({ name: `GitHub: ${src.notesPath}`, text: files.notes });
      setPy(files.stems === null ? null : { name: `GitHub: ${src.stemsPath}`, text: files.stems });
      setDone(null);
    } catch (e) {
      setError(e instanceof GithubError ? e.message : `Could not fetch from GitHub: ${String(e)}`);
    } finally {
      setFetching(false);
    }
  };

  const { plan, problem } = useMemo(() => {
    if (!notes) return { plan: null, problem: null };
    try {
      const seed = buildSeed(notes.text, py?.text);
      if (seed.sentences.length === 0 || seed.words.length === 0) {
        return {
          plan: null,
          problem:
            "That doesn't look like your notes file (no sentences or vocabulary tables found).",
        };
      }
      return { plan: planImport(db, seed, { removeMissing }), problem: null };
    } catch (e) {
      return { plan: null, problem: `Could not read the files: ${String(e)}` };
    }
  }, [db, notes, py, removeMissing]);

  const run = () => {
    if (!plan) return;
    try {
      applyImport(db, plan);
      setDone(plan);
      setNotes(null);
      setPy(null);
    } catch (e) {
      setError(`Import failed, nothing was changed: ${String(e)}`);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }}
    >
      <Text style={{ color: t.muted, fontSize: 15, lineHeight: 22 }}>
        Download your updated <Text style={{ fontWeight: '700' }}>notes.md</Text> (and{' '}
        <Text style={{ fontWeight: '700' }}>vocab_counter.py</Text>) from your Claude chat, then
        choose them here. New sentences and words are added. Your review progress is never touched.
      </Text>

      {done && (
        <Card style={{ borderWidth: 2, borderColor: '#2e9e4f' }}>
          <Text style={{ color: '#2e9e4f', fontSize: 18, fontWeight: '800' }}>✅ Import done</Text>
          <Text style={{ color: t.text, fontSize: 16 }}>
            +{plural(done.newSentences.length, 'sentence')} · +
            {plural(done.newWords.length, 'word')} · progress {done.progressBefore} →{' '}
            {done.progressAfter}
          </Text>
        </Card>
      )}

      <Card>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>From GitHub</Text>
        <Button
          label={fetching ? 'Fetching…' : '⬇️  Fetch from GitHub'}
          disabled={fetching}
          onPress={fromGithub}
        />
        <Text
          onPress={() => router.push('/github')}
          style={{ color: t.accent, fontSize: 14, paddingVertical: 6 }}
          accessibilityRole="link"
        >
          GitHub settings (repository, token) ›
        </Text>
      </Card>

      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>
        — or choose files from your phone —
      </Text>

      <Card>
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800' }}>1. Notes file</Text>
        <Button
          label={notes ? `📄 ${notes.name}` : 'Choose notes.md'}
          variant={notes ? 'secondary' : 'primary'}
          onPress={() => pick(setNotes)}
        />
        <Text style={{ color: t.text, fontSize: 17, fontWeight: '800', marginTop: 8 }}>
          2. Stems file{' '}
          <Text style={{ color: t.muted, fontWeight: '400', fontSize: 14 }}>(recommended)</Text>
        </Text>
        <Button
          label={py ? `🐍 ${py.name}` : 'Choose vocab_counter.py'}
          variant="secondary"
          onPress={() => pick(setPy)}
        />
        <Text style={{ color: t.muted, fontSize: 13 }}>
          The stems file teaches the app how to find new words in your sentences. Without it, new
          words count 0 until you import it.
        </Text>
      </Card>

      {(problem || error) && (
        <Text style={{ color: '#d93025', fontSize: 15 }}>⚠️ {problem ?? error}</Text>
      )}

      {plan && (
        <>
          <Card>
            <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700' }}>
              PREVIEW — nothing is saved yet
            </Text>
            <Text style={{ color: t.text, fontSize: 30, fontWeight: '800' }}>
              {plan.progressBefore} → {plan.progressAfter}{' '}
              <Text style={{ color: t.muted, fontSize: 16, fontWeight: '400' }}>
                core words used
              </Text>
            </Text>
            <Line
              t={t}
              label={`+${plural(plan.newSentences.length, 'new sentence')}`}
              detail={list(plan.newSentences, 4)}
            />
            <Line t={t} label={`${plural(plan.updatedSentences, 'sentence')} changed`} />
            <Line
              t={t}
              label={`+${plural(plan.newWords.length, 'new word')}`}
              detail={list(plan.newWords.map((w) => `${w.key} (${w.category})`))}
            />
            <Line t={t} label={`${plural(plan.updatedWords, 'existing word')} changed`} />
            <Line
              t={t}
              label="Notes replaced by the file"
              detail={`${plan.noteCounts.trap} traps · ${plan.noteCounts.grammar} grammar · ${plan.noteCounts.etymology} etymology`}
            />
          </Card>

          {plan.newWordsWithoutStems.length > 0 && (
            <Warn
              text={`New words without stems (they count 0 until you import vocab_counter.py): ${list(plan.newWordsWithoutStems)}`}
            />
          )}
          {plan.countMismatches.length > 0 && (
            <Warn
              text={`The counts for ${plan.countMismatches.length} words differ from the # column in your notes file, so vocab_counter.py may be out of date or a stem too broad: ${list(
                plan.countMismatches.map((m) => `${m.key} (app ${m.app}, file ${m.file})`),
                5,
              )}`}
            />
          )}

          {(plan.missingWords.length > 0 || plan.missingSentences.length > 0) && (
            <Card>
              <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
                In the app, but not in this file
              </Text>
              {plan.missingWords.length > 0 && (
                <Text style={{ color: t.muted, fontSize: 14 }}>
                  {plan.missingWords.length} words: {list(plan.missingWords)}
                </Text>
              )}
              {plan.missingSentences.length > 0 && (
                <Text style={{ color: t.muted, fontSize: 14 }}>
                  {plan.missingSentences.length} sentences
                </Text>
              )}
              <Text style={{ color: t.muted, fontSize: 13 }}>
                They are kept by default. A word you renamed in the notes shows up here and as a new
                word.
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Switch value={removeMissing} onValueChange={setRemoveMissing} />
                <Text style={{ color: t.text, fontSize: 15, flex: 1 }}>
                  Remove them too (including their review progress)
                </Text>
              </View>
            </Card>
          )}

          <Button label="Import now" onPress={run} />
        </>
      )}

      {undo && (
        <Card>
          <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>Undo</Text>
          <Text style={{ color: t.muted, fontSize: 14 }}>
            Last import: {new Date(undo.takenAt).toLocaleString()}. Undoing puts your sentences,
            words and notes back as they were before. Review progress stays.
          </Text>
          <Button
            label="↩️  Undo last import"
            variant="secondary"
            onPress={() => {
              undoLastImport(db);
              setDone(null);
            }}
          />
        </Card>
      )}
    </ScrollView>
  );
}

function Line({
  t,
  label,
  detail,
}: {
  t: ReturnType<typeof useTheme>;
  label: string;
  detail?: string;
}) {
  return (
    <View style={{ gap: 1 }}>
      <Text style={{ color: t.text, fontSize: 16, fontWeight: '600' }}>{label}</Text>
      {detail ? <Text style={{ color: t.muted, fontSize: 14 }}>{detail}</Text> : null}
    </View>
  );
}

function Warn({ text }: { text: string }) {
  return <Text style={{ color: '#b26a00', fontSize: 14, lineHeight: 20 }}>⚠️ {text}</Text>;
}
