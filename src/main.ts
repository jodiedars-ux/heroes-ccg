import { startBattle } from './game/combat';
import { makeInitialBattle } from './game/state';
import { render } from './ui/render';
import './ui/styles.css';

const root = document.getElementById('app');
if (!root) throw new Error('#app not found');

let state = makeInitialBattle();
startBattle(state);

function refresh() {
  render(root!, state, refresh, restart);
}

function restart() {
  state = makeInitialBattle();
  startBattle(state);
  refresh();
}

refresh();

// Глобальный логгер ошибок для удобства отладки.
window.addEventListener('error', (e) => {
  console.error('Game error:', e.error ?? e.message);
});
