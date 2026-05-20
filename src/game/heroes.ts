import type { HeroDef } from './types';

export const HERO_DEFS: Record<string, HeroDef> = {
  knight: {
    id: 'knight',
    name: 'Сэр Альдрик',
    maxHp: 40,
    passive: 'В начале хода получает 2 брони.',
  },
};
