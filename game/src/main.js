// main.js — wires input to the engine, stages screenshot scenes, and
// keeps the duel moving: player plays, lanes clash, Keeper answers.

import { makeCard } from './cards.js';
import {
  clash,
  createGame,
  logLine,
  playCard,
  startTurn,
  toggleStance,
} from './engine.js';
import { takeAiTurn } from './ai.js';
import { renderOverlay, renderTable, showToast } from './render.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 20261218);

let state = createGame(seed);
const ui = { selected: null, message: '', sound: true };
let audioContext = null;

function blip(frequency, seconds = 0.09, type = 'sine') {
  if (!ui.sound) return;
  try {
    audioContext ??= new window.AudioContext();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.06, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + seconds);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + seconds);
  } catch {
    // Sound is garnish; a silent duel is still a duel.
  }
}

function refresh() {
  renderTable(state, ui, handlers);
  renderOverlay(state, handlers);
}

function beginDuel() {
  state.phase = 'play';
  state.message = 'Your move. Pick a card, then a lane.';
  logLine(state, 'The duel begins. Three lanes, two lanterns.');
  startTurn(state, 'player');
  ui.selected = null;
  ui.message = 'Turn 1 — play a card or end the turn to clash.';
  blip(523);
  refresh();
}

function restart() {
  state = createGame(Math.floor(Math.random() * 2147483647));
  ui.selected = null;
  ui.message = '';
  beginDuel();
}

function onHandCard(index) {
  if (state.phase !== 'play' || state.winner) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    showToast(`${card.name} needs ${card.cost} energy — you have ${state.player.energy}.`);
    blip(160, 0.12, 'square');
    return;
  }
  ui.selected = ui.selected === index ? null : index;
  ui.message =
    card.kind === 'spell'
      ? `${card.name} selected — click any lane to cast it.`
      : `${card.name} selected — click a glowing lane to play it.`;
  blip(660, 0.05);
  refresh();
}

function onLane(lane) {
  if (state.phase !== 'play' || state.winner || ui.selected === null) return;
  const result = playCard(state, 'player', ui.selected, lane);
  if (!result.ok) {
    showToast(result.reason);
    blip(160, 0.12, 'square');
    return;
  }
  ui.selected = null;
  ui.message = `${result.card.name} is on the table. Play more, flip a stance, or end the turn.`;
  blip(result.card.kind === 'spell' ? 880 : 440, 0.1, 'triangle');
  refresh();
}

function onCreature(lane) {
  if (state.phase !== 'play' || state.winner) return;
  const card = toggleStance(state, 'player', lane);
  if (card) {
    ui.message =
      card.stance === 'guard'
        ? `${card.name} guards: it will not strike, but takes 2 less.`
        : `${card.name} attacks when the turn ends.`;
    blip(330, 0.06);
    refresh();
  }
}

function endTurn() {
  if (state.phase !== 'play' || state.winner) return;
  ui.selected = null;
  ui.message = 'The lanes clash…';
  refresh();
  window.setTimeout(() => {
    clash(state, 'player');
    blip(196, 0.16, 'sawtooth');
    refresh();
    if (state.winner) return;
    window.setTimeout(() => {
      startTurn(state, 'foe');
      takeAiTurn(state);
      clash(state, 'foe');
      blip(147, 0.16, 'sawtooth');
      if (state.winner) {
        refresh();
        return;
      }
      startTurn(state, 'player');
      ui.message = `Turn ${state.turn} — the Keeper has answered. Your move.`;
      refresh();
    }, 650);
  }, 450);
}

const handlers = {
  onHandCard,
  onLane,
  onCreature,
  onStart: beginDuel,
  onRestart: restart,
};

document.getElementById('end-turn').addEventListener('click', endTurn);
document.getElementById('restart-top').addEventListener('click', restart);
document.getElementById('sound-toggle').addEventListener('click', (event) => {
  ui.sound = !ui.sound;
  event.currentTarget.textContent = ui.sound ? 'Sound: on' : 'Sound: off';
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'enter' || key === ' ') {
    event.preventDefault();
    if (state.phase === 'title') beginDuel();
    else if (state.phase === 'win' || state.phase === 'lose') restart();
    else endTurn();
  } else if (key >= '1' && key <= '7') {
    onHandCard(Number(key) - 1);
  } else if (key === 'q' || key === 'w' || key === 'e') {
    onLane({ q: 0, w: 1, e: 2 }[key]);
  } else if (key === 'r') {
    restart();
  } else if (key === 'm') {
    document.getElementById('sound-toggle').click();
  }
});

// --- Screenshot staging -------------------------------------------------
// ?shot=table|title|win|lose builds a real mid-duel position with the same
// engine the game uses, so screenshots are honest renders of the game.
function stageTable() {
  state = createGame(20261218);
  state.phase = 'play';
  state.turn = 5;
  state.player.life = 17;
  state.player.shield = 2;
  state.player.energy = 5;
  state.player.maxEnergy = 8;
  state.foe.life = 13;
  state.foe.energy = 3;
  state.foe.maxEnergy = 8;
  const place = (side, lane, id, tweak = {}) => {
    const card = makeCard(id);
    Object.assign(card, tweak);
    state[side].lanes[lane] = card;
    return card;
  };
  place('foe', 0, 'kiln-brute', { hp: 2 });
  place('foe', 1, 'reef-knight');
  place('foe', 2, 'bramble-ward', { stance: 'guard' });
  place('player', 0, 'briar-duelist', { atk: 4, hp: 2 });
  place('player', 1, 'ash-witch', { stance: 'guard' });
  // Lane 3 stays open and glowing: the selected Ember Drake is about to land.
  state.player.hand = [
    makeCard('ember-drake'),
    makeCard('flare'),
    makeCard('root-singer'),
    makeCard('gilt-ward'),
    makeCard('tide-sprite'),
  ];
  state.foe.hand = [makeCard('moss-giant'), makeCard('surge'), makeCard('lantern-moth'), makeCard('mend')];
  state.log = [
    'Chain! ▲ Ember again — Ash Witch grows +1/+1.',
    'Kiln Brute hits Briar Duelist for 3.',
    'The Lantern Keeper plays Reef Knight (3/4) to lane 2.',
    'You cast Gilt Ward. Shield 2 remains.',
  ];
  ui.selected = 0;
  ui.message = 'Ember Drake selected — click a glowing lane to play it.';
}

if (shot === 'table') {
  stageTable();
} else if (shot === 'title') {
  stageTable();
  state.phase = 'title';
  ui.selected = null;
} else if (shot === 'win') {
  stageTable();
  state.phase = 'win';
  state.winner = 'player';
  state.foe.life = 0;
  state.turn = 9;
  ui.selected = null;
  ui.message = 'The Keeper\'s lantern gutters out.';
} else if (shot === 'lose') {
  stageTable();
  state.phase = 'lose';
  state.winner = 'foe';
  state.player.life = 0;
  state.turn = 11;
  ui.selected = null;
  ui.message = 'Your lantern goes dark.';
}

refresh();
