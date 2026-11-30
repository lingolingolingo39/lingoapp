import type { Category } from './progress';

export const CATEGORY_LABEL: Record<Category, string> = {
  verb: 'Verbs',
  adjective: 'Adjectives',
  noun: 'Nouns',
  other: 'Others',
};

export const CATEGORY_SINGULAR: Record<Category, string> = {
  verb: 'verb',
  adjective: 'adjective',
  noun: 'noun',
  other: 'other',
};

export const CATEGORIES: Category[] = ['verb', 'adjective', 'noun', 'other'];
