import { UNIT_DEFS } from './cards';
import { shuffle } from './state';
import type {
  BattleState,
  CardInstance,
  Intent,
  UnitInstance,
} from './types';

const MAX_HAND = 7;
const MAX_UNITS = 3;
const STARTING_HAND = 5;
const MANA_PER_TURN_GAIN = 1;
const MAX_MANA = 10;

function log(state: BattleState, text: string, kind: 'info' | 'damage' | 'heal' | 'summon' | 'system' = 'info') {
  state.log.push({ text, kind });
  if (state.log.length > 50) state.log.shift();
}

// Нанести урон с учётом брони. Возвращает фактически нанесённый урон по HP.
function damage(target: { hp: number; armor: number }, amount: number): number {
  const absorbed = Math.min(target.armor, amount);
  target.armor -= absorbed;
  const remainder = amount - absorbed;
  target.hp -= remainder;
  return remainder;
}

export function drawCards(state: BattleState, n: number) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= MAX_HAND) {
      log(state, 'Рука переполнена — карта сожжена.', 'system');
      if (state.deck.length === 0 && state.discard.length === 0) break;
      const burnt = state.deck.pop() ?? state.discard.pop()!;
      state.discard.push(burnt);
      continue;
    }
    if (state.deck.length === 0) {
      if (state.discard.length === 0) {
        log(state, 'Колода и сброс пусты.', 'system');
        break;
      }
      state.deck = shuffle(state.discard);
      state.discard = [];
      log(state, 'Колода перетасована из сброса.', 'system');
    }
    const card = state.deck.pop()!;
    state.hand.push(card);
  }
}

export function startBattle(state: BattleState) {
  state.turn = 0;
  startPlayerTurn(state);
}

export function startPlayerTurn(state: BattleState) {
  state.turn += 1;
  state.phase = 'player';

  // Мана: +1 макс, восполняется полностью.
  state.hero.maxMana = Math.min(MAX_MANA, state.hero.maxMana + MANA_PER_TURN_GAIN);
  state.hero.mana = state.hero.maxMana;

  // Пассивка Рыцаря: +2 брони.
  if (state.hero.def.id === 'knight') {
    state.hero.armor += 2;
  }

  // Сбросить разовые бафы атаки у юнитов.
  for (const u of state.hero.units) u.attackBuffThisTurn = 0;

  // Сбросить броню врага (классика — броня держится один ход).
  // Но игроку — нет: его броня сохраняется (позволит копить через Defend).
  state.enemy.armor = 0;

  // Добор карт.
  const drawCount = state.turn === 1 ? STARTING_HAND : 3;
  drawCards(state, drawCount);

  log(state, `Ход ${state.turn}. Мана ${state.hero.mana}/${state.hero.maxMana}.`, 'info');
}

function canPlayCard(state: BattleState, card: CardInstance): { ok: true } | { ok: false; reason: string } {
  if (state.phase !== 'player') return { ok: false, reason: 'Сейчас не твой ход.' };
  if (state.hero.mana < card.def.cost) return { ok: false, reason: 'Недостаточно маны.' };
  if (card.def.type === 'summon' && state.hero.units.length >= MAX_UNITS) {
    return { ok: false, reason: `Максимум ${MAX_UNITS} союзников в строю.` };
  }
  return { ok: true };
}

export function tryPlayCard(state: BattleState, cardUid: number): boolean {
  const idx = state.hand.findIndex(c => c.uid === cardUid);
  if (idx === -1) return false;
  const card = state.hand[idx];

  const check = canPlayCard(state, card);
  if (!check.ok) {
    log(state, check.reason, 'system');
    return false;
  }

  state.hero.mana -= card.def.cost;
  state.hand.splice(idx, 1);
  applyCardEffect(state, card);
  state.discard.push(card);

  checkBattleEnd(state);
  return true;
}

function applyCardEffect(state: BattleState, card: CardInstance) {
  switch (card.def.id) {
    case 'strike':
      dealDamageToEnemy(state, 6, 'удара');
      break;
    case 'defend':
      state.hero.armor += 5;
      log(state, 'Герой принимает защитную стойку (+5 брони).', 'info');
      break;
    case 'heroic_slash':
      dealDamageToEnemy(state, 10, 'геройского удара');
      break;
    case 'summon_pikemen': {
      const unit = makeUnit(state, 'pikemen');
      state.hero.units.push(unit);
      log(state, `Призваны Копейщики (${unit.attack}/${unit.hp}).`, 'summon');
      break;
    }
    case 'summon_archer': {
      const unit = makeUnit(state, 'archer');
      state.hero.units.push(unit);
      log(state, `Призваны Лучники (${unit.attack}/${unit.hp}, дальний бой).`, 'summon');
      break;
    }
    case 'battle_cry':
      for (const u of state.hero.units) u.attackBuffThisTurn += 2;
      log(state, 'Боевой клич! +2 к атаке всем союзникам на этот ход.', 'info');
      break;
    case 'heal': {
      const before = state.hero.hp;
      state.hero.hp = Math.min(state.hero.def.maxHp, state.hero.hp + 8);
      log(state, `Герой исцеляется на ${state.hero.hp - before} ОЗ.`, 'heal');
      break;
    }
    default:
      log(state, `Эффект карты "${card.def.name}" не реализован.`, 'system');
  }
}

function makeUnit(state: BattleState, defId: string): UnitInstance {
  const def = UNIT_DEFS[defId];
  if (!def) throw new Error(`Unknown unit: ${defId}`);
  return {
    uid: state.nextUid++,
    def,
    attack: def.attack,
    maxHp: def.hp,
    hp: def.hp,
    attackBuffThisTurn: 0,
  };
}

function dealDamageToEnemy(state: BattleState, amount: number, source: string) {
  const dealt = damage(state.enemy, amount);
  log(
    state,
    `Герой наносит ${dealt} урона врагу от ${source}.` +
      (amount > dealt ? ` (Поглощено бронёй: ${amount - dealt}.)` : ''),
    'damage'
  );
}

function dealDamageToHero(state: BattleState, amount: number, source: string) {
  const dealt = damage(state.hero, amount);
  log(
    state,
    `${source} наносит ${dealt} урона герою.` +
      (amount > dealt ? ` (Поглощено бронёй: ${amount - dealt}.)` : ''),
    'damage'
  );
}

function dealDamageToUnit(state: BattleState, unit: UnitInstance, amount: number, source: string) {
  unit.hp -= amount;
  log(state, `${source} наносит ${amount} урона ${unit.def.name.toLowerCase()}.`, 'damage');
}

export function endPlayerTurn(state: BattleState) {
  if (state.phase !== 'player') return;

  // Союзники атакуют врага.
  resolveUnitAttacks(state);
  if (state.enemy.hp <= 0) {
    checkBattleEnd(state);
    return;
  }

  // Ход врага.
  state.phase = 'enemy';
  executeEnemyTurn(state);
  if (state.hero.hp <= 0) {
    checkBattleEnd(state);
    return;
  }

  // Сброс руки и новый ход игрока.
  for (const c of state.hand) state.discard.push(c);
  state.hand = [];
  startPlayerTurn(state);
}

function resolveUnitAttacks(state: BattleState) {
  for (const unit of state.hero.units) {
    if (unit.hp <= 0) continue;
    const attack = unit.attack + unit.attackBuffThisTurn;
    const dealt = damage(state.enemy, attack);
    log(state, `${unit.def.name} атакуют врага на ${dealt}.`, 'damage');
    if (state.enemy.hp <= 0) break;
  }
}

function executeEnemyTurn(state: BattleState) {
  const intent: Intent = state.enemy.currentIntent;
  applyEnemyIntent(state, intent);

  // Удалить мёртвых юнитов.
  state.hero.units = state.hero.units.filter(u => u.hp > 0);

  // Передвинуть указатель интента.
  state.enemy.intentIndex = (state.enemy.intentIndex + 1) % state.enemy.def.pattern.length;
  state.enemy.currentIntent = state.enemy.def.pattern[state.enemy.intentIndex];
}

function applyEnemyIntent(state: BattleState, intent: Intent) {
  switch (intent.kind) {
    case 'attack':
      enemyAttack(state, intent.value, 1);
      break;
    case 'attack-x2':
      enemyAttack(state, intent.value, intent.hits ?? 2);
      break;
    case 'defend':
      state.enemy.armor += intent.value;
      log(state, `Гоблин-вожак уходит в защиту (+${intent.value} брони).`, 'info');
      break;
    case 'buff':
      log(state, 'Гоблин-вожак рычит и готовится к удару.', 'info');
      // Будущая логика: усилить следующий удар. Сейчас — флавор.
      break;
  }
}

// Враг атакует: сперва бьёт юнитов (один по одному), оставшимся уроном — героя.
// Лучники (ranged) на старте не блокируются, бьют только если своих
// союзников нет. Упрощённая модель ближнего/дальнего боя.
function enemyAttack(state: BattleState, amount: number, hits: number) {
  for (let i = 0; i < hits; i++) {
    const blockers = state.hero.units.filter(u => u.hp > 0 && !u.def.ranged);
    if (blockers.length > 0) {
      const target = blockers[0];
      dealDamageToUnit(state, target, amount, 'Гоблин-вожак');
    } else {
      // Если нет ближников — добиваем стрелков, потом героя.
      const ranged = state.hero.units.find(u => u.hp > 0 && u.def.ranged);
      if (ranged) {
        dealDamageToUnit(state, ranged, amount, 'Гоблин-вожак');
      } else {
        dealDamageToHero(state, amount, 'Гоблин-вожак');
      }
    }
    state.hero.units = state.hero.units.filter(u => u.hp > 0);
  }
}

function checkBattleEnd(state: BattleState) {
  if (state.enemy.hp <= 0) {
    state.phase = 'win';
    log(state, 'Победа! Гоблин-вожак повержен.', 'system');
  } else if (state.hero.hp <= 0) {
    state.phase = 'lose';
    log(state, 'Поражение. Герой пал в битве.', 'system');
  }
}

// Хелперы для UI:
export function getUnitEffectiveAttack(unit: UnitInstance): number {
  return unit.attack + unit.attackBuffThisTurn;
}

export function canPlayCardUI(state: BattleState, card: CardInstance): boolean {
  return canPlayCard(state, card).ok;
}

// Константы для UI.
export { MAX_UNITS, MAX_HAND };
