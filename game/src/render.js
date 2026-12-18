// render.js — draws the table: heroes, lanes, hands and the side ledger.
// Everything is DOM (no canvas) so cards stay crisp and clickable at any size.

import { SUITS, suitLabel } from './cards.js';
import { aiIntent } from './ai.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function energyPips(hero) {
  const wrap = el('span', 'energy-pips');
  wrap.title = `Energy ${hero.energy} of ${hero.maxEnergy}`;
  for (let i = 0; i < hero.maxEnergy; i += 1) {
    wrap.append(el('i', i < hero.energy ? 'pip lit' : 'pip'));
  }
  return wrap;
}

function heroBar(state, side) {
  const hero = state[side];
  const bar = el('div', `hero-bar ${side}`);
  const portrait = el('div', 'portrait', side === 'foe' ? '🏮' : '🕯');
  const identity = el('div', 'hero-identity');
  identity.append(el('strong', '', hero.name));
  const stats = el('span', 'hero-stats');
  stats.append(el('span', 'life', `♥ ${Math.max(hero.life, 0)}`));
  if (hero.shield > 0) stats.append(el('span', 'shield', `⬣ ${hero.shield}`));
  stats.append(el('span', 'deck-count', `Deck ${hero.deck.length}`));
  identity.append(stats);
  bar.append(portrait, identity, energyPips(hero));
  const lifeTrack = el('div', 'life-track');
  const fill = el('div', 'life-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (hero.life / hero.maxLife) * 100))}%`;
  lifeTrack.append(fill);
  bar.append(lifeTrack);
  return bar;
}

function cardFace(card, options = {}) {
  const suit = SUITS[card.suit];
  const node = el('article', `card suit-${card.suit} kind-${card.kind}`);
  node.style.setProperty('--suit', suit.colour);
  if (options.selected) node.classList.add('selected');
  if (options.unaffordable) node.classList.add('unaffordable');
  if (options.small) node.classList.add('small');
  if (card.stance === 'guard' && options.inLane) node.classList.add('guarding');

  const head = el('div', 'card-head');
  head.append(el('span', 'cost-orb', String(card.cost)));
  head.append(el('span', 'card-name', card.name));
  head.append(el('span', 'suit-icon', suit.icon));
  node.append(head);

  const art = el('div', 'card-art');
  art.append(el('span', 'card-glyph', card.icon));
  art.append(el('span', 'art-suit', suitLabel(card.suit)));
  node.append(art);

  node.append(el('p', 'card-text', card.text));

  const foot = el('div', 'card-foot');
  if (card.kind === 'creature') {
    foot.append(el('span', 'stat atk', `⚔ ${card.atk}`));
    if (options.inLane) {
      foot.append(el('span', 'stance-tag', card.stance === 'guard' ? 'GUARD' : 'ATTACK'));
    }
    const hp = el('span', `stat hp${card.hp < card.maxHp ? ' hurt' : ''}`, `♥ ${card.hp}`);
    foot.append(hp);
  } else {
    foot.append(el('span', 'spell-tag', 'SPELL'));
  }
  node.append(foot);
  return node;
}

function cardBack() {
  const node = el('div', 'card-back');
  node.append(el('span', '', '◆'));
  return node;
}

function laneSlot(state, side, lane, ui, handlers) {
  const card = state[side].lanes[lane];
  const slot = el('div', `lane-slot ${side}`);
  slot.dataset.lane = String(lane);
  const isTarget =
    side === 'player' &&
    ui.selected !== null &&
    state.phase === 'play' &&
    !state.winner &&
    (state.player.hand[ui.selected]?.kind === 'spell' || card === null);
  if (isTarget) {
    slot.classList.add('targetable');
    slot.title = `Play the selected card in lane ${lane + 1}`;
  }
  if (!card) {
    slot.append(el('span', 'lane-hint', side === 'player' ? `Lane ${lane + 1}` : '·'));
  } else {
    const face = cardFace(card, { inLane: true, small: true });
    if (side === 'player' && state.phase === 'play') {
      face.classList.add('clickable');
      face.title = 'Click to flip Attack / Guard stance';
      face.addEventListener('click', () => handlers.onCreature(lane));
    }
    slot.append(face);
  }
  if (side === 'player') {
    slot.addEventListener('click', (event) => {
      if (event.target.closest('.card.clickable')) return;
      handlers.onLane(lane);
    });
  }
  return slot;
}

function handRow(state, ui, handlers) {
  const row = el('div', 'hand-row');
  state.player.hand.forEach((card, index) => {
    const face = cardFace(card, {
      selected: ui.selected === index,
      unaffordable: card.cost > state.player.energy,
    });
    face.classList.add('in-hand');
    face.title = `Key ${index + 1}: ${card.name} — ${card.text}`;
    const key = el('span', 'key-badge', String(index + 1));
    face.append(key);
    face.addEventListener('click', () => handlers.onHandCard(index));
    row.append(face);
  });
  if (state.player.hand.length === 0) {
    row.append(el('p', 'empty-hand', 'Your hand is empty — end the turn and draw.'));
  }
  return row;
}

function foeHandRow(state) {
  const row = el('div', 'foe-hand');
  state.foe.hand.forEach(() => row.append(cardBack()));
  row.append(el('span', 'foe-hand-count', `${state.foe.hand.length} cards in hand`));
  return row;
}

export function renderTable(state, ui, handlers) {
  const table = document.getElementById('table');
  table.replaceChildren();

  table.append(heroBar(state, 'foe'));
  table.append(foeHandRow(state));

  const lanes = el('div', 'lanes');
  for (let lane = 0; lane < 3; lane += 1) {
    const column = el('div', 'lane-column');
    column.append(laneSlot(state, 'foe', lane, ui, handlers));
    column.append(el('div', 'lane-vs', '⚔'));
    column.append(laneSlot(state, 'player', lane, ui, handlers));
    lanes.append(column);
  }
  table.append(lanes);

  table.append(heroBar(state, 'player'));
  table.append(handRow(state, ui, handlers));

  const message = el('p', 'table-message', ui.message || state.message);
  table.append(message);

  document.getElementById('turn-badge').textContent =
    state.phase === 'title' ? 'A duel awaits' : `Turn ${Math.max(state.turn, 1)}`;
  document.getElementById('end-turn').disabled =
    state.phase !== 'play' || Boolean(state.winner);

  const intent = aiIntent(state);
  const intentBox = document.getElementById('intent');
  intentBox.replaceChildren();
  const intentHead = el('div', 'intent-head');
  intentHead.append(el('span', 'intent-icon', intent.icon));
  intentHead.append(el('strong', '', intent.title));
  intentBox.append(intentHead, el('p', '', intent.text));

  const log = document.getElementById('log');
  log.replaceChildren();
  state.log.slice(0, 7).forEach((line) => log.append(el('li', '', line)));
  if (state.log.length === 0) log.append(el('li', '', 'The ledger is blank. For now.'));
}

export function renderOverlay(state, handlers) {
  const overlay = document.getElementById('overlay');
  overlay.replaceChildren();
  if (state.phase === 'play') {
    overlay.hidden = true;
    return;
  }
  overlay.hidden = false;
  const panel = el('div', `overlay-panel phase-${state.phase}`);
  if (state.phase === 'title') {
    panel.append(el('div', 'overlay-mark', '◆'));
    panel.append(el('h2', '', 'Ember Ledger'));
    panel.append(
      el(
        'p',
        'overlay-lede',
        'A three-lane card duel against the Lantern Keeper. ' +
          'Out-read the shown intent, chain your suits, and snuff the Keeper\'s lantern first.',
      ),
    );
    const rules = el('ul', 'overlay-rules');
    [
      '♥ 24 life each — empty lanes strike the hero.',
      '▲ Ember burns ✦ Thorn · ✦ Thorn drinks ● Tide · ● Tide douses ▲ Ember.',
      'Two cards of one suit in a turn spark a chain bonus.',
      'Click a creature to flip it between Attack and Guard.',
    ].forEach((line) => rules.append(el('li', '', line)));
    panel.append(rules);
    const start = el('button', 'big-button', 'Light the lantern — start');
    start.addEventListener('click', handlers.onStart);
    panel.append(start);
  } else {
    const won = state.phase === 'win';
    panel.append(el('div', 'overlay-mark', won ? '✧' : '☾'));
    panel.append(el('h2', '', won ? 'The lantern is yours!' : 'Your lantern went dark'));
    panel.append(
      el(
        'p',
        'overlay-lede',
        won
          ? `The Keeper bows over a cold wick. You finished on ${Math.max(state.player.life, 0)} life in ${state.turn} turns.`
          : `The Keeper trims the wick and turns the page. You lasted ${state.turn} turns — the ledger remembers.`,
      ),
    );
    const again = el('button', 'big-button', 'Play again');
    again.addEventListener('click', handlers.onRestart);
    panel.append(again);
  }
  overlay.append(panel);
}

export function showToast(text) {
  const toast = document.getElementById('toast');
  toast.textContent = text;
  toast.classList.add('visible');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 2200);
}
