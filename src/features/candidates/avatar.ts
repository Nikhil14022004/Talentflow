export interface AvatarColors {
  bg: string;
  fg: string;
}

const AVATAR_PALETTES: readonly AvatarColors[] = [
  { bg: '#dbeafe', fg: '#1d4ed8' },
  { bg: '#dcfce7', fg: '#15803d' },
  { bg: '#fef3c7', fg: '#b45309' },
  { bg: '#f3e8ff', fg: '#7e22ce' },
  { bg: '#ffe4e6', fg: '#be123c' },
  { bg: '#cffafe', fg: '#0e7490' },
];

/**
 * Purpose: Deterministically picks a soft pastel avatar palette from a candidate's name.
 * Why needed: Shared across virtualized list rows and Kanban cards to eliminate duplicated palette tables.
 */
export function getAvatarColors(name: string): AvatarColors {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}
