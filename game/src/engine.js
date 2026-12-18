// engine.js — the rules of Ember Ledger: turns, lanes, chains and clashes.
// Pure state transitions only; rendering and input live elsewhere.

import { buildDeck, mulberry32, suitBeats, suitLabel } from './cards.js';

export const LANE_COUNT = 3;
export const STARTING_LIFE = 24;
export const MAX_HAND = 7;

function makeHero(name, deck) {
  return {
    name,
    life: STARTING_LIFE,
    maxLife: STARTING_LIFE,
    shield: 0,
    energy: 0,
    maxEnergy: 0,
    deck,
    hand: [],
    lanes: [null, null, null],
    fatigue: 0,
  };
}

export function createGame(seed = Date.now() % 2147483647) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    turn: 0,
    phase: 'title',
    player: makeHero('You, the Challenger', buildDeck(rng)),
    foe: makeHero('The Lantern Keeper', buildDeck(rng)),
    log: [],
    selected: null,
    playedThisTurn: { player: [], foe: [] },
    winner: null,
    lastClash: [],
    message: 'Light your lantern. The Keeper is waiting.',
  };
  drawCards(state, 'player', 5);
  drawCards(state, 'foe', 5);
  return state;
}

export function opponentOf(side) {
  return side === 'player' ? 'foe' : 'player';
}

export function logLine(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 9);
}

export function drawCards(state, side, count) {
  const hero = state[side];
  const drawn = [];
  for (let i = 0; i < count; i += 1) {
    if (hero.deck.length === 0) {
      hero.fatigue += 1;
      damageHero(state, side, hero.fatigue, 'An empty deck');
      continue;
    }
    const card = hero.deck.pop();
    if (hero.hand.length < MAX_HAND) {
      hero.hand.push(card);
      drawn.push(card);
    } else {
      logLine(state, `${hero.name} burned a card — hand full.`);
    }
  }
  return drawn;
}

export function startTurn(state, side) {
  const hero = state[side];
  if (side === 'player') state.turn += 1;
  hero.maxEnergy = Math.min(3 + state.turn, 9);
  hero.energy = hero.maxEnergy;
  state.playedThisTurn[side] = [];
  drawCards(state, side, 1);
  checkWinner(state);
}

export function canAfford(state, side, card) {
  return card && state[side].energy >= card.cost;
}

export function legalLanes(state, side, card) {
  if (!card) return [];
  if (card.kind === 'spell') return [0, 1, 2];
  return state[side].lanes
    .map((slot, index) => (slot === null ? index : -1))
    .filter((index) => index >= 0);
}

function applyChainBonus(state, side, card) {
  const played = state.playedThisTurn[side];
  const sameSuit = played.filter((suit) => suit === card.suit).length;
  played.push(card.suit);
  if (sameSuit === 0) return;
  const hero = state[side];
  if (card.kind === 'creature') {
    card.atk += 1;
    card.hp += 1;
    card.maxHp += 1;
    logLine(state, `Chain! ${suitLabel(card.suit)} again — ${card.name} grows +1/+1.`);
  } else {
    hero.shield += 2;
    logLine(state, `Chain! ${suitLabel(card.suit)} again — ${hero.name} gains shield 2.`);
  }
}

function resolveSpell(state, side, card) {
  const hero = state[side];
  const enemySide = opponentOf(side);
  const enemy = state[enemySide];
  switch (card.effect) {
    case 'burn':
      damageHero(state, enemySide, 3, card.name);
      break;
    case 'mend':
      hero.life = Math.min(hero.maxLife, hero.life + 4);
      logLine(state, `${card.name} restores ${hero.name} to ${hero.life} life.`);
      break;
    case 'draw':
      drawCards(state, side, 2);
      logLine(state, `${hero.name} draws deep — two fresh cards.`);
      break;
    case 'shield':
      hero.shield += 4;
      logLine(state, `${hero.name} raises a shield of ${hero.shield}.`);
      break;
    case 'surge':
      hero.energy += 2;
      logLine(state, `${card.name}! ${hero.name} gains 2 energy.`);
      break;
    case 'snipe': {
      const targets = enemy.lanes.filter(Boolean);
      if (targets.length === 0) {
        damageHero(state, enemySide, 1, card.name);
      } else {
        const strongest = targets.reduce((a, b) => (b.atk > a.atk ? b : a));
        strongest.hp -= 2;
        logLine(state, `${card.name} pricks ${strongest.name} for 2.`);
        sweepDead(state);
      }
      break;
    }
    default:
      logLine(state, `${card.name} fizzles into sparks.`);
  }
}

export function playCard(state, side, handIndex, lane) {
  const hero = state[side];
  const card = hero.hand[handIndex];
  if (!card || state.winner) return { ok: false, reason: 'No card there.' };
  if (!canAfford(state, side, card)) {
    return { ok: false, reason: `Needs ${card.cost} energy — you have ${hero.energy}.` };
  }
  if (card.kind === 'creature' && hero.lanes[lane] !== null) {
    return { ok: false, reason: 'That lane is already held.' };
  }
  hero.hand.splice(handIndex, 1);
  hero.energy -= card.cost;
  card.bornTurn = state.turn;
  applyChainBonus(state, side, card);
  if (card.kind === 'creature') {
    hero.lanes[lane] = card;
    if (card.ability === 'ward') hero.shield += 2;
    if (card.ability === 'rally') {
      hero.lanes.forEach((ally) => {
        if (ally && ally !== card) ally.atk += 1;
      });
    }
    logLine(state, `${hero.name} plays ${card.name} (${card.atk}/${card.hp}) to lane ${lane + 1}.`);
  } else {
    logLine(state, `${hero.name} casts ${card.name}.`);
    resolveSpell(state, side, card);
  }
  checkWinner(state);
  return { ok: true, card };
}

export function toggleStance(state, side, lane) {
  const card = state[side].lanes[lane];
  if (!card) return null;
  card.stance = card.stance === 'attack' ? 'guard' : 'attack';
  logLine(
    state,
    `${card.name} ${card.stance === 'guard' ? 'digs in to guard' : 'leans in to attack'}.`,
  );
  return card;
}

export function damageHero(state, side, amount, source) {
  const hero = state[side];
  let remaining = amount;
  if (hero.shield > 0) {
    const absorbed = Math.min(hero.shield, remaining);
    hero.shield -= absorbed;
    remaining -= absorbed;
    if (absorbed > 0) logLine(state, `${hero.name}'s shield absorbs ${absorbed}.`);
  }
  if (remaining > 0) {
    hero.life -= remaining;
    logLine(state, `${source} hits ${hero.name} for ${remaining}. Life ${Math.max(hero.life, 0)}.`);
  }
  checkWinner(state);
  return remaining;
}

function strikeCreature(state, attacker, defender) {
  let damage = attacker.atk;
  if (suitBeats(attacker.suit, defender.suit)) damage += 1;
  if (defender.stance === 'guard') damage = Math.max(0, damage - 2);
  if (defender.ability === 'guard') damage = Math.max(0, damage - 1);
  defender.hp -= damage;
  if (defender.ability === 'thorns' && damage > 0) attacker.hp -= 1;
  return damage;
}

export function sweepDead(state) {
  for (const side of ['player', 'foe']) {
    state[side].lanes = state[side].lanes.map((card) => {
      if (card && card.hp <= 0) {
        logLine(state, `${card.name} is snuffed out.`);
        return null;
      }
      return card;
    });
  }
}

// One side's creatures strike: lane opponent first, hero if the lane is open.
// Guard-stance creatures hold their lane instead of striking.
export function clash(state, side) {
  const hero = state[side];
  const enemySide = opponentOf(side);
  const enemy = state[enemySide];
  const events = [];
  hero.lanes.forEach((card, lane) => {
    if (!card || state.winner) return;
    if (card.stance === 'guard') {
      events.push(`${card.name} holds lane ${lane + 1}.`);
      return;
    }
    const defender = enemy.lanes[lane];
    if (defender) {
      const dealt = strikeCreature(state, card, defender);
      events.push(`${card.name} hits ${defender.name} for ${dealt}.`);
    } else {
      let damage = card.atk + (card.ability === 'swift' ? 1 : 0);
      const dealt = damageHero(state, enemySide, damage, card.name);
      events.push(`${card.name} strikes the hero for ${damage}.`);
      if (card.ability === 'drain' && dealt > 0) {
        hero.life = Math.min(hero.maxLife, hero.life + dealt);
        logLine(state, `${card.name} drains ${dealt} life back.`);
      }
    }
  });
  sweepDead(state);
  state.lastClash = events;
  events.forEach((event) => logLine(state, event));
  checkWinner(state);
  return events;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0 && state.player.life > 0) state.winner = 'player';
  else if (state.player.life <= 0 && state.foe.life > 0) state.winner = 'foe';
  else if (state.player.life <= 0 && state.foe.life <= 0) state.winner = 'foe';
  if (state.winner) {
    state.phase = state.winner === 'player' ? 'win' : 'lose';
    logLine(
      state,
      state.winner === 'player'
        ? 'The Keeper\'s lantern gutters out. You win!'
        : 'Your lantern goes dark. The Keeper keeps the ledger.',
    );
  }
  return state.winner;
}

export function boardPower(hero) {
  return hero.lanes.reduce((sum, card) => sum + (card ? card.atk + card.hp : 0), 0);
}

// Open lanes are where heroes bleed; the UI and the Keeper both read this.
export function openLanes(hero) {
  return hero.lanes
    .map((slot, index) => (slot === null ? index : -1))
    .filter((index) => index >= 0);
}
