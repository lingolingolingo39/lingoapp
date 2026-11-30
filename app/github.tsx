import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import {
  DEFAULT_SOURCE,
  fetchGithubText,
  GithubError,
  parseRepo,
  type GithubSource,
} from '@/core/github';
import { loadSource, saveSource } from '@/db/githubSource';
import { useDb } from '@/db/provider';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { useTheme } from '@/ui/theme';

function Field({
  label,
  hint,
  value,
  onChange,
  secure,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  secure?: boolean;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: t.text, fontSize: 15, fontWeight: '700' }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secure}
        accessibilityLabel={label}
        style={{
          minHeight: 48,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: t.border,
          backgroundColor: t.bg,
          color: t.text,
          paddingHorizontal: 12,
          fontSize: 16,
        }}
      />
      {hint ? <Text style={{ color: t.muted, fontSize: 12 }}>{hint}</Text> : null}
    </View>
  );
}

export default function GithubSettings() {
  const t = useTheme();
  const db = useDb();
  const [src, setSrc] = useState<GithubSource>({ ...DEFAULT_SOURCE, token: '' });
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void loadSource(db).then((s) => {
      setSrc(s);
      setLoaded(true);
    });
  }, [db]);

  const set = (patch: Partial<GithubSource>) => {
    setSrc((s) => ({ ...s, ...patch }));
    setMessage(null);
  };

  const normalized = (): GithubSource => ({ ...src, repo: parseRepo(src.repo) ?? src.repo.trim() });

  const save = async () => {
    if (!parseRepo(src.repo))
      return setMessage({ ok: false, text: 'The repository must look like owner/name.' });
    await saveSource(db, normalized());
    setMessage({ ok: true, text: 'Saved.' });
  };

  const test = async () => {
    setBusy(true);
    try {
      const s = normalized();
      const text = await fetchGithubText(s, s.notesPath);
      setMessage({
        ok: true,
        text: `✅ Connected. Found ${s.notesPath} (${Math.round((text?.length ?? 0) / 1024)} KB).`,
      });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof GithubError ? e.message : String(e) });
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ color: t.muted, fontSize: 15, lineHeight: 22 }}>
        Keep your notes file on GitHub and pull it with one tap. Upload the updated files on
        github.com (Add file → Upload files, same file names), then use “Fetch from GitHub” in
        Import.
      </Text>
      <Card>
        <Field
          label="Repository"
          hint="owner/name, e.g. lingolingolingo39/lingoapp"
          value={src.repo}
          onChange={(repo) => set({ repo })}
        />
        <Field label="Branch" value={src.branch} onChange={(branch) => set({ branch })} />
        <Field
          label="Notes file path"
          hint="Where notes.md lives in the repository"
          value={src.notesPath}
          onChange={(notesPath) => set({ notesPath })}
        />
        <Field
          label="Stems file path"
          hint="vocab_counter.py (leave empty if you don't use one)"
          value={src.stemsPath}
          onChange={(stemsPath) => set({ stemsPath })}
        />
        <Field
          label="Access token (private repositories)"
          hint="Leave empty for a public repository. Stored only on this phone, in secure storage."
          value={src.token ?? ''}
          onChange={(token) => set({ token })}
          secure
        />
      </Card>

      {message && (
        <Text style={{ color: message.ok ? '#2e9e4f' : '#d93025', fontSize: 15 }}>
          {message.text}
        </Text>
      )}
      <Button label="Save" onPress={save} />
      <Button
        label={busy ? 'Testing…' : 'Test connection'}
        variant="secondary"
        disabled={busy}
        onPress={test}
      />

      <Card>
        <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>
          Making a token (private repositories)
        </Text>
        <Text style={{ color: t.muted, fontSize: 14, lineHeight: 21 }}>
          1. On github.com: your profile picture → Settings → Developer settings → Personal access
          tokens → Fine-grained tokens → Generate new token.{'\n'}
          2. Repository access: “Only select repositories”, choose this one.{'\n'}
          3. Permissions → Repository permissions → Contents:{' '}
          <Text style={{ fontWeight: '700' }}>Read-only</Text>.{'\n'}
          4. Generate, copy the token, paste it above. Set an expiry you are comfortable with and
          make a new one when it runs out.
        </Text>
      </Card>
    </ScrollView>
  );
}
