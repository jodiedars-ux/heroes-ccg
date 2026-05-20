import { canPlayCardUI, endPlayerTurn, getUnitEffectiveAttack, tryPlayCard } from '../game/combat';
import type { BattleState, CardInstance, EnemyInstance, HeroState, Intent } from '../game/types';
import { cardArt, enemyArt, heroArt } from './icons';

type Refresh = () => void;
type Restart = () => void;

export function render(root: HTMLElement, state: BattleState, refresh: Refresh, restart: Restart) {
  root.innerHTML = '';

  root.appendChild(renderTopbar(state));
  root.appendChild(renderBattlefield(state));
  root.appendChild(renderHandbar(state, refresh));

  if (state.phase === 'win' || state.phase === 'lose') {
    root.appendChild(renderEndgame(state, restart));
  }

  // Обработчик кнопки End Turn.
  const btn = root.querySelector<HTMLButtonElement>('.end-turn-btn');
  btn?.addEventListener('click', () => {
    endPlayerTurn(state);
    refresh();
  });

  // Обработчики кликов по картам.
  for (const cardEl of root.querySelectorAll<HTMLElement>('.card[data-uid]')) {
    const uid = Number(cardEl.dataset.uid);
    cardEl.addEventListener('click', () => {
      if (tryPlayCard(state, uid)) {
        refresh();
      } else {
        // Мигнуть карте, если нельзя сыграть.
        cardEl.animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(-6px)' },
            { transform: 'translateX(6px)' },
            { transform: 'translateX(0)' },
          ],
          { duration: 180 }
        );
      }
    });
  }
}

function renderTopbar(state: BattleState): HTMLElement {
  const el = document.createElement('div');
  el.className = 'topbar';
  el.innerHTML = `
    <div>
      <div class="title">HEROES &amp; HANDS</div>
      <div class="subtitle">Прототип Фазы 0 — CCG × HoMM</div>
    </div>
    <div class="turn-indicator">Ход ${state.turn} · ${phaseLabel(state.phase)}</div>
  `;
  return el;
}

function phaseLabel(phase: BattleState['phase']): string {
  switch (phase) {
    case 'player': return 'твой ход';
    case 'enemy': return 'ход врага';
    case 'win': return 'победа';
    case 'lose': return 'поражение';
  }
}

function renderBattlefield(state: BattleState): HTMLElement {
  const el = document.createElement('div');
  el.className = 'battlefield';
  const arena = document.createElement('div');
  arena.className = 'arena';

  const combatants = document.createElement('div');
  combatants.className = 'combatants';
  combatants.appendChild(renderHero(state.hero));
  combatants.appendChild(renderEnemy(state.enemy));
  arena.appendChild(combatants);

  el.appendChild(arena);
  el.appendChild(renderBattlelog(state));

  return el;
}

function renderHero(hero: HeroState): HTMLElement {
  const el = document.createElement('div');
  el.className = 'portrait hero';

  const unitsHtml = hero.units.map(u => {
    const eff = getUnitEffectiveAttack(u);
    const atkText = eff > u.def.attack
      ? `<span style="color:var(--emerald-bright)">${eff}</span>`
      : `${u.attack}`;
    return `
      <div class="unit ${u.def.ranged ? 'ranged' : ''}">
        <div class="uname">${u.def.name}</div>
        <div class="ustats">⚔ ${atkText} / ❤ ${u.hp}/${u.maxHp}</div>
      </div>
    `;
  }).join('');

  el.innerHTML = `
    <div class="frame">${heroArt(hero.def.id)}</div>
    <div class="name">${hero.def.name} · Рыцарь</div>
    <div class="passive">${hero.def.passive}</div>
    <div class="stats">
      ${statRow('hp', '❤', hero.hp, hero.def.maxHp)}
      ${armorRow(hero.armor)}
      ${statRow('mana', '✦', hero.mana, hero.def.maxHp > 0 ? hero.maxMana : 0, true)}
    </div>
    <div class="units">${unitsHtml}</div>
  `;
  return el;
}

function renderEnemy(enemy: EnemyInstance): HTMLElement {
  const el = document.createElement('div');
  el.className = 'portrait enemy';
  el.innerHTML = `
    <div class="frame">${enemyArt(enemy.def.id)}</div>
    <div class="name">${enemy.def.name}</div>
    <div class="passive">Намерение: ${intentText(enemy.currentIntent)}</div>
    ${intentBadge(enemy.currentIntent)}
    <div class="stats">
      ${statRow('hp', '❤', enemy.hp, enemy.def.maxHp)}
      ${armorRow(enemy.armor)}
    </div>
  `;
  return el;
}

function intentText(intent: Intent): string {
  switch (intent.kind) {
    case 'attack': return `атака на ${intent.value}`;
    case 'attack-x2': return `${intent.hits ?? 2}× атака на ${intent.value}`;
    case 'defend': return `защита (+${intent.value} брони)`;
    case 'buff': return 'готовится';
  }
}

function intentBadge(intent: Intent): string {
  const cls = intent.kind === 'defend' ? 'defend' : (intent.kind === 'buff' ? 'buff' : '');
  const icon = intent.kind === 'defend' ? '🛡' : intent.kind === 'buff' ? '🔥' : '⚔';
  const label = intent.kind === 'attack' ? `${intent.value}`
    : intent.kind === 'attack-x2' ? `${intent.value}×${intent.hits ?? 2}`
    : intent.kind === 'defend' ? `+${intent.value}`
    : '!';
  return `<div class="intent ${cls}">${icon} ${label}</div>`;
}

function statRow(kind: 'hp' | 'mana', icon: string, cur: number, max: number, useMana = false): string {
  const fillKind = kind === 'hp' ? 'hp' : 'mana';
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((cur / max) * 100))) : 0;
  return `
    <div class="stat-row">
      <span class="stat-label ${kind}">${icon}</span>
      <div class="bar">
        <div class="bar-fill ${fillKind}" style="width:${pct}%"></div>
        <div class="bar-text">${cur}${useMana ? '' : ''} / ${max}</div>
      </div>
    </div>
  `;
}

function armorRow(armor: number): string {
  if (armor <= 0) return '';
  return `
    <div class="stat-row">
      <span class="stat-label armor">🛡</span>
      <div class="bar">
        <div class="bar-fill" style="width:100%; background:linear-gradient(180deg,#aab,#556);"></div>
        <div class="bar-text">${armor}</div>
      </div>
    </div>
  `;
}

function renderBattlelog(state: BattleState): HTMLElement {
  const el = document.createElement('div');
  el.className = 'battlelog';
  const entries = state.log
    .slice()
    .reverse()
    .map(e => `<div class="log-entry ${e.kind}">${escapeHtml(e.text)}</div>`)
    .join('');
  el.innerHTML = `
    <div class="title">Хроника битвы</div>
    <div class="entries">${entries}</div>
  `;
  return el;
}

function renderHandbar(state: BattleState, _refresh: Refresh): HTMLElement {
  const el = document.createElement('div');
  el.className = 'handbar';

  // Колода
  const deck = document.createElement('div');
  deck.className = 'deck-pile';
  deck.innerHTML = `<div class="count">${state.deck.length}</div><div>Колода</div>`;
  el.appendChild(deck);

  // Рука
  const hand = document.createElement('div');
  hand.className = 'hand';
  for (const card of state.hand) {
    hand.appendChild(renderCard(state, card));
  }
  el.appendChild(hand);

  // Сброс
  const discard = document.createElement('div');
  discard.className = 'discard-pile';
  discard.innerHTML = `<div class="count">${state.discard.length}</div><div>Сброс</div>`;
  el.appendChild(discard);

  // Кнопка End Turn
  const btn = document.createElement('button');
  btn.className = 'end-turn-btn';
  btn.textContent = 'ЗАВЕРШИТЬ ХОД';
  btn.disabled = state.phase !== 'player';
  el.appendChild(btn);

  return el;
}

function renderCard(state: BattleState, card: CardInstance): HTMLElement {
  const el = document.createElement('div');
  const playable = canPlayCardUI(state, card);
  el.className = `card ${card.def.type} ${playable ? '' : 'unplayable'}`;
  el.dataset.uid = String(card.uid);
  el.innerHTML = `
    <div class="cost">${card.def.cost}</div>
    <div class="name">${card.def.name}</div>
    <div class="art">${cardArt(card.def.id)}</div>
    <div class="text">${escapeHtml(card.def.text)}</div>
    <div class="type-badge">${typeLabel(card.def.type)}</div>
  `;
  return el;
}

function typeLabel(t: 'attack' | 'skill' | 'summon'): string {
  switch (t) {
    case 'attack': return 'атака';
    case 'skill': return 'умение';
    case 'summon': return 'призыв';
  }
}

function renderEndgame(state: BattleState, restart: Restart): HTMLElement {
  const overlay = document.createElement('div');
  overlay.className = 'endgame-overlay';
  const card = document.createElement('div');
  card.className = `endgame-card ${state.phase === 'win' ? 'win' : 'lose'}`;
  card.innerHTML = `
    <h1>${state.phase === 'win' ? 'ПОБЕДА' : 'ПОРАЖЕНИЕ'}</h1>
    <p>${state.phase === 'win'
      ? 'Гоблин-вожак повержен. Дорога свободна… до следующей битвы.'
      : 'Герой пал. Тёмные силы торжествуют.'}</p>
    <button id="restart-btn">НОВАЯ БИТВА</button>
  `;
  overlay.appendChild(card);
  setTimeout(() => {
    overlay.querySelector('#restart-btn')?.addEventListener('click', restart);
  }, 0);
  return overlay;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
