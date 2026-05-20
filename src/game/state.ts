import { CARD_DEFS, STARTER_DECK } from './cards';
import { ENEMY_DEFS } from './enemies';
import { HERO_DEFS } from './heroes';
import type { BattleState, CardInstance, EnemyInstance, HeroState } from './types';

// Случайное перемешивание массива на месте (Fisher–Yates).
export function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function makeStarterDeck(state: BattleState): CardInstance[] {
  const deck: CardInstance[] = [];
  for (const entry of STARTER_DECK) {
    const def = CARD_DEFS[entry.id];
    if (!def) throw new Error(`Unknown card id: ${entry.id}`);
    for (let i = 0; i < entry.copies; i++) {
      deck.push({ uid: state.nextUid++, def });
    }
  }
  return shuffle(deck);
}

export function makeHero(heroId: string): HeroState {
  const def = HERO_DEFS[heroId];
  if (!def) throw new Error(`Unknown hero: ${heroId}`);
  return {
    def,
    hp: def.maxHp,
    armor: 0,
    mana: 0,
    maxMana: 0,
    units: [],
  };
}

export function makeEnemy(enemyId: string): EnemyInstance {
  const def = ENEMY_DEFS[enemyId];
  if (!def) throw new Error(`Unknown enemy: ${enemyId}`);
  return {
    def,
    hp: def.maxHp,
    armor: 0,
    intentIndex: 0,
    currentIntent: def.pattern[0],
  };
}

export function makeInitialBattle(): BattleState {
  const state: BattleState = {
    turn: 0,
    phase: 'player',
    hero: makeHero('knight'),
    enemy: makeEnemy('goblin_captain'),
    deck: [],
    hand: [],
    discard: [],
    log: [
      { kind: 'system', text: 'Битва началась. Гоблин-вожак преграждает путь.' },
    ],
    nextUid: 1,
  };
  state.deck = makeStarterDeck(state);
  return state;
}
