import * as SecureStore from 'expo-secure-store';

import { DEFAULT_SOURCE, type GithubSource } from '../core/github';
import { getSetting, setSetting } from './queries';
import type { Db } from './types';

const TOKEN_KEY = 'github_token';
const SETTING_KEY = 'github_source';

/** The token goes in the phone's secure storage. (The browser preview falls back to localStorage.) */
async function readToken(): Promise<string> {
  try {
    if (await SecureStore.isAvailableAsync())
      return (await SecureStore.getItemAsync(TOKEN_KEY)) ?? '';
  } catch {
    /* fall through */
  }
  try {
    return globalThis.localStorage?.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

async function writeToken(token: string): Promise<void> {
  try {
    if (await SecureStore.isAvailableAsync()) {
      if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
      else await SecureStore.deleteItemAsync(TOKEN_KEY);
      return;
    }
  } catch {
    /* fall through */
  }
  try {
    if (token) globalThis.localStorage?.setItem(TOKEN_KEY, token);
    else globalThis.localStorage?.removeItem(TOKEN_KEY);
  } catch {
    /* nothing more to try */
  }
}

export async function loadSource(db: Db): Promise<GithubSource> {
  const saved = getSetting<Partial<GithubSource>>(db, SETTING_KEY, {});
  return { ...DEFAULT_SOURCE, ...saved, token: await readToken() };
}

/** True once the user has opened the GitHub settings and saved them. */
export const hasSavedSource = (db: Db) =>
  Object.keys(getSetting<object>(db, SETTING_KEY, {})).length > 0;

export async function saveSource(db: Db, src: GithubSource): Promise<void> {
  const { token, ...rest } = src;
  setSetting(db, SETTING_KEY, rest);
  await writeToken(token?.trim() ?? '');
}
