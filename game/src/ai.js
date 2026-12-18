// ai.js — the Lantern Keeper: a readable opponent with a shown intent.
// The intent banner tells the player what is coming, so it can be countered:
// guard a lane against Aggressive, race a Gathering Keeper, hold burn for Guarding.

import { suitBeats } from './cards.js';
import { legalLanes, playCard } from './engine.js';

export function aiIntent(state) {
  const foe = state.foe;
  const affordable = foe.hand.filter((card) => card.cost <= Math.min(3 + state.turn + 1, 9));
  const spells = affordable.filter((card) => card.kind === 'spell');
  const bigCreatures = affordable.filter(
    (card) => card.kind === 'creature' && card.atk >= 4,
  );
  const openLanes = foe.lanes.filter((slot) => slot === null).length;
  if (foe.life <= 8 && spells.some((card) => card.effect === 'mend')) {
    return {
      key: 'mending',
      icon: '✚',
      title: 'Mending',
      text: 'The Keeper will heal. Burst now, or save your Flare for after.',
    };
  }
  if (bigCreatures.length > 0 && openLanes > 0) {
    return {
      key: 'aggressive',
      icon: '⚔',
      title: 'Aggressive',
      text: `Something heavy (${bigCreatures[0].name}) is coming. Guard a lane or race it.`,
    };
  }
  if (spells.some((card) => card.effect === 'burn') && state.player.life <= 10) {
    return {
      key: 'burning',
      icon: '✹',
      title: 'Burning',
      text: 'A Flare is lit. A shield or a heal blunts the finish.',
    };
  }
  if (openLanes >= 2) {
    return {
      key: 'gathering',
      icon: '◆',
      title: 'Gathering',
      text: 'Empty lanes to fill. Press your advantage before they fill.',
    };
  }
  return {
    key: 'guarding',
    icon: '⬣',
    title: 'Guarding',
    text: 'The Keeper will dig in. Suit advantage cracks a guard stance.',
  };
}

function laneScore(state, card, lane) {
  const defender = state.player.lanes[lane];
  let score = 0;
  if (!defender) {
    score += 4 + card.atk; // open lane: face damage next clash
  } else {
    if (suitBeats(card.suit, defender.suit)) score += 3;
    if (card.atk >= defender.hp) score += 4; // clean trade
    if (defender.atk >= card.hp) score -= 2; // dies for free
    score += defender.atk; // blocking a big attacker matters
  }
  if (card.ability === 'rally') {
    score += state.foe.lanes.filter(Boolean).length * 2;
  }
  if (card.ability === 'ward') score += 1;
  return score;
}

function spellScore(state, card) {
  const foe = state.foe;
  switch (card.effect) {
    case 'burn':
      return state.player.life <= 6 ? 12 : 4;
    case 'mend':
      return foe.life <= 10 ? 10 : foe.life <= 16 ? 5 : -2;
    case 'draw':
      return foe.hand.length <= 3 ? 7 : 3;
    case 'shield':
      return foe.life <= 12 ? 7 : 3;
    case 'surge':
      return foe.hand.some((held) => held.cost === foe.energy + 1 || held.cost === foe.energy + 2)
        ? 8
        : -1;
    case 'snipe': {
      const targets = state.player.lanes.filter(Boolean);
      if (targets.length === 0) return -1;
      return targets.some((target) => target.hp <= 2) ? 8 : 4;
    }
    default:
      return 0;
  }
}

// Plays the Keeper's whole turn: best card first, chains preferred, then
// flips doomed attackers to guard stance so the player must spend to clear.
export function takeAiTurn(state) {
  const foe = state.foe;
  let guard = 0;
  while (guard < 12 && !state.winner) {
    guard += 1;
    let best = null;
    foe.hand.forEach((card, handIndex) => {
      if (card.cost > foe.energy) return;
      const chainBonus = state.playedThisTurn.foe.includes(card.suit) ? 2.5 : 0;
      if (card.kind === 'spell') {
        const score = spellScore(state, card) + chainBonus;
        if (!best || score > best.score) best = { handIndex, lane: 0, score };
      } else {
        legalLanes(state, 'foe', card).forEach((lane) => {
          const score = laneScore(state, card, lane) + card.atk + card.hp * 0.6 + chainBonus;
          if (!best || score > best.score) best = { handIndex, lane, score };
        });
      }
    });
    if (!best || best.score <= 0) break;
    const result = playCard(state, 'foe', best.handIndex, best.lane);
    if (!result.ok) break;
  }
  foe.lanes.forEach((card, lane) => {
    if (!card) return;
    const opposite = state.player.lanes[lane];
    if (opposite && opposite.atk >= card.hp && card.atk < opposite.hp) {
      card.stance = 'guard';
    } else if (!opposite) {
      card.stance = 'attack';
    }
  });
}
