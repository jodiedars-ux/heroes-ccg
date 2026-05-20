// Unicode-эмодзи как плейсхолдеры для арта. На следующей итерации
// заменим на SVG-иллюстрации из Game-icons.net (CC-BY).

const CARD_ART: Record<string, string> = {
  strike: '⚔️',
  defend: '🛡️',
  heroic_slash: '⚜️',
  summon_pikemen: '🗡️',
  summon_archer: '🏹',
  battle_cry: '📯',
  heal: '✨',
};

const HERO_ART: Record<string, string> = {
  knight: '⚔',
};

const ENEMY_ART: Record<string, string> = {
  goblin_captain: '👹',
};

export function cardArt(cardId: string): string {
  return CARD_ART[cardId] ?? '?';
}

export function heroArt(heroId: string): string {
  return HERO_ART[heroId] ?? '?';
}

export function enemyArt(enemyId: string): string {
  return ENEMY_ART[enemyId] ?? '?';
}
