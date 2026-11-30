/** The 7 language sets ("batches") of the learning path. Only set 1 has study data so far. */

export interface BatchLanguage {
  code: string;
  name: string;
  flag: string;
}

export interface Batch {
  id: number;
  name: string;
  /** Korean name, shown as a subtitle. */
  nameKo: string;
  languages: BatchLanguage[];
  /** Where its pin sits on the map. */
  pin: { lon: number; lat: number };
  color: string;
  /** false = shown as "coming soon". */
  available: boolean;
}

const L = (code: string, name: string, flag: string): BatchLanguage => ({ code, name, flag });

export const BATCHES: Batch[] = [
  {
    id: 1,
    name: 'Nomads',
    nameKo: '유목민',
    languages: [
      L('tr', 'Turkish', '🇹🇷'),
      L('kz', 'Kazakh', '🇰🇿'),
      L('uz', 'Uzbek', '🇺🇿'),
      L('mn', 'Mongolian', '🇲🇳'),
    ],
    pin: { lon: 68, lat: 47 },
    color: '#e8590c',
    available: true,
  },
  {
    id: 2,
    name: 'Balkans & Nordic',
    nameKo: '발칸·북유럽',
    languages: [
      L('ro', 'Romanian', '🇷🇴'),
      L('sr', 'Serbian', '🇷🇸'),
      L('bg', 'Bulgarian', '🇧🇬'),
      L('no', 'Norwegian', '🇳🇴'),
    ],
    pin: { lon: 24, lat: 45 },
    color: '#1c7ed6',
    available: false,
  },
  {
    id: 3,
    name: 'European cases',
    nameKo: '유럽 격',
    languages: [
      L('lt', 'Lithuanian', '🇱🇹'),
      L('hu', 'Hungarian', '🇭🇺'),
      L('el', 'Greek', '🇬🇷'),
      L('sq', 'Albanian', '🇦🇱'),
    ],
    pin: { lon: 22, lat: 56 },
    color: '#7048e8',
    available: false,
  },
  {
    id: 4,
    name: 'Consonant scripts',
    nameKo: '자음 문자',
    languages: [
      L('ar', 'Arabic', '🇸🇦'),
      L('he', 'Hebrew', '🇮🇱'),
      L('hi', 'Hindi', '🇮🇳'),
      L('bn', 'Bengali', '🇧🇩'),
    ],
    pin: { lon: 44, lat: 25 },
    color: '#c2255c',
    available: false,
  },
  {
    id: 5,
    name: 'Caucasus & Iran',
    nameKo: '캅카스·이란',
    languages: [
      L('hy', 'Armenian', '🇦🇲'),
      L('ka', 'Georgian', '🇬🇪'),
      L('ku', 'Kurmanji', '☀️'),
      L('ps', 'Pashto', '🇦🇫'),
    ],
    pin: { lon: 53, lat: 36 },
    color: '#0ca678',
    available: false,
  },
  {
    id: 6,
    name: 'Dravidian',
    nameKo: '드라비다',
    languages: [
      L('ta', 'Tamil', '🇮🇳'),
      L('kn', 'Kannada', '🇮🇳'),
      L('te', 'Telugu', '🇮🇳'),
      L('ml', 'Malayalam', '🇮🇳'),
    ],
    pin: { lon: 78, lat: 14 },
    color: '#f08c00',
    available: false,
  },
  {
    id: 7,
    name: 'Southeast Asia',
    nameKo: '동남아',
    languages: [
      L('th', 'Thai', '🇹🇭'),
      L('vi', 'Vietnamese', '🇻🇳'),
      L('id', 'Indonesian', '🇮🇩'),
      L('tl', 'Tagalog', '🇵🇭'),
    ],
    pin: { lon: 108, lat: 10 },
    color: '#15aabf',
    available: false,
  },
];

export const getBatch = (id: number) => BATCHES.find((b) => b.id === id);
