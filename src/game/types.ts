// Базовые типы для игры. Намеренно держим простыми: чистые данные,
// без классов с поведением. Поведение — в функциях combat.ts / ai.ts.

export type CardType = 'attack' | 'skill' | 'summon';

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  type: CardType;
  text: string;
  // Эффект разыгрывается в combat.ts через switch по id.
}

export interface CardInstance {
  uid: number; // уникальный id экземпляра в текущем бою
  def: CardDef;
}

export interface UnitDef {
  id: string;
  name: string;
  attack: number;
  hp: number;
  ranged?: boolean;
}

export interface UnitInstance {
  uid: number;
  def: UnitDef;
  attack: number;
  maxHp: number;
  hp: number;
  attackBuffThisTurn: number;
}

export type IntentKind = 'attack' | 'attack-x2' | 'defend' | 'buff';

export interface Intent {
  kind: IntentKind;
  value: number; // урон или броня
  hits?: number; // для multi-hit
}

export interface EnemyDef {
  id: string;
  name: string;
  maxHp: number;
  // Простая программа из ходов, циклится по списку.
  pattern: Intent[];
}

export interface EnemyInstance {
  def: EnemyDef;
  hp: number;
  armor: number;
  intentIndex: number;
  currentIntent: Intent;
}

export interface HeroDef {
  id: string;
  name: string;
  maxHp: number;
  passive: string; // описание для UI
}

export interface HeroState {
  def: HeroDef;
  hp: number;
  armor: number;
  mana: number;
  maxMana: number;
  units: UnitInstance[]; // призванные союзники
}

export type Phase = 'player' | 'enemy' | 'win' | 'lose';

export interface LogEntry {
  text: string;
  kind: 'info' | 'damage' | 'heal' | 'summon' | 'system';
}

export interface BattleState {
  turn: number;
  phase: Phase;
  hero: HeroState;
  enemy: EnemyInstance;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  log: LogEntry[];
  nextUid: number;
}
