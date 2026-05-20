import type { CardDef, UnitDef } from './types';

// Базовая колода Рыцаря для Фазы 0. 15 карт.
export const CARD_DEFS: Record<string, CardDef> = {
  strike: {
    id: 'strike',
    name: 'Удар',
    cost: 1,
    type: 'attack',
    text: 'Нанести 6 урона.',
  },
  defend: {
    id: 'defend',
    name: 'Защита',
    cost: 1,
    type: 'skill',
    text: 'Получить 5 брони.',
  },
  heroic_slash: {
    id: 'heroic_slash',
    name: 'Героический удар',
    cost: 2,
    type: 'attack',
    text: 'Нанести 10 урона.',
  },
  summon_pikemen: {
    id: 'summon_pikemen',
    name: 'Призвать копейщиков',
    cost: 2,
    type: 'summon',
    text: 'Призвать союзника 3 / 6.',
  },
  summon_archer: {
    id: 'summon_archer',
    name: 'Призвать лучника',
    cost: 3,
    type: 'summon',
    text: 'Призвать стрелка 4 / 3 (дальний бой).',
  },
  battle_cry: {
    id: 'battle_cry',
    name: 'Боевой клич',
    cost: 1,
    type: 'skill',
    text: 'Все союзники получают +2 к атаке на этот ход.',
  },
  heal: {
    id: 'heal',
    name: 'Лечение',
    cost: 2,
    type: 'skill',
    text: 'Восстановить 8 ОЗ герою.',
  },
};

export const UNIT_DEFS: Record<string, UnitDef> = {
  pikemen: { id: 'pikemen', name: 'Копейщики', attack: 3, hp: 6 },
  archer: { id: 'archer', name: 'Лучники', attack: 4, hp: 3, ranged: true },
};

// Стартовая колода: какие карты и сколько копий.
export const STARTER_DECK: Array<{ id: string; copies: number }> = [
  { id: 'strike', copies: 4 },
  { id: 'defend', copies: 4 },
  { id: 'heroic_slash', copies: 2 },
  { id: 'summon_pikemen', copies: 2 },
  { id: 'summon_archer', copies: 1 },
  { id: 'battle_cry', copies: 1 },
  { id: 'heal', copies: 1 },
];
