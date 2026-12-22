export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemeColor = 'gold' | 'platinum' | 'violet' | 'ocean' | 'emerald' | 'sunset';

export interface ThemeSettings {
  mode: ThemeMode;
  color: ThemeColor;
}

export interface ThemeColorOption {
  id: ThemeColor;
  name: string;
  subtitle: string;
  description: string;
  primaryHex: string;
  gradientHex: [string, string];
  bgHexLight: string;
  bgHexDark: string;
  badgeClass: string;
  isVip?: boolean;
}

export const THEME_COLOR_OPTIONS: ThemeColorOption[] = [
  {
    id: 'gold',
    name: 'Imperial Gold',
    subtitle: '24K Obsidian & Champagne',
    description: 'Executive VIP luxury with liquid 24K gold accents, warm champagne glow, and onyx depth.',
    primaryHex: '#d97706',
    gradientHex: ['#fbbf24', '#b45309'],
    bgHexLight: '#fffbeb',
    bgHexDark: '#0b0a08',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    isVip: true,
  },
  {
    id: 'platinum',
    name: 'Platinum Noir',
    subtitle: 'Titanium & Diamond Cyan',
    description: 'First-class cyber-luxury blending brushed titanium slate with crisp diamond-cyan highlights.',
    primaryHex: '#0284c7',
    gradientHex: ['#38bdf8', '#0369a1'],
    bgHexLight: '#f0f9ff',
    bgHexDark: '#090d14',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    isVip: true,
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    subtitle: 'Classic & Royal',
    description: 'Classic signature palette with rich amethyst and deep indigo accents.',
    primaryHex: '#7c3aed',
    gradientHex: ['#8b5cf6', '#6d28d9'],
    bgHexLight: '#faf5ff',
    bgHexDark: '#131127',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  {
    id: 'ocean',
    name: 'Ocean Blue',
    subtitle: 'Focused & Crisp',
    description: 'Deep azure and sapphire shades designed for clear mental flow.',
    primaryHex: '#2563eb',
    gradientHex: ['#3b82f6', '#1d4ed8'],
    bgHexLight: '#eff6ff',
    bgHexDark: '#0e1726',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'emerald',
    name: 'Forest Emerald',
    subtitle: 'Calm & Botanical',
    description: 'Refreshing jade and mint tones for grounded, sustainable momentum.',
    primaryHex: '#059669',
    gradientHex: ['#10b981', '#047857'],
    bgHexLight: '#ecfdf5',
    bgHexDark: '#0e231b',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'sunset',
    name: 'Coral Sunset',
    subtitle: 'Warm & Energizing',
    description: 'Vibrant rose, coral, and solar warmth to kindle creativity and drive.',
    primaryHex: '#e11d48',
    gradientHex: ['#f43f5e', '#be123c'],
    bgHexLight: '#fff1f2',
    bgHexDark: '#261218',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
];
