import type { EnemyDef } from './types';

// Простой набор «программных» врагов: каждый ход выбирается следующий
// intent из pattern (циклически).
export const ENEMY_DEFS: Record<string, EnemyDef> = {
  goblin_captain: {
    id: 'goblin_captain',
    name: 'Гоблин-вожак',
    maxHp: 35,
    pattern: [
      { kind: 'attack', value: 7 },
      { kind: 'defend', value: 6 },
      { kind: 'attack-x2', value: 4, hits: 2 },
      { kind: 'attack', value: 9 },
      { kind: 'buff', value: 0 }, // готовится: следующий удар будет сильнее (упрощённо)
    ],
  },
};
