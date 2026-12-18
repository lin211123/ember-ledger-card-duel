// cards.js — the four suits and every card in Ember Ledger.
// A card definition is plain data; buildDeck() stamps out playable copies.

export const SUITS = {
  ember: { key: 'ember', name: 'Ember', icon: '▲', colour: '#e4572e', beats: 'thorn' },
  thorn: { key: 'thorn', name: 'Thorn', icon: '✦', colour: '#4c9a52', beats: 'tide' },
  tide: { key: 'tide', name: 'Tide', icon: '●', colour: '#2e86ab', beats: 'ember' },
  gilt: { key: 'gilt', name: 'Gilt', icon: '◆', colour: '#c99a2c', beats: null },
};

export function suitBeats(attackerSuit, defenderSuit) {
  const suit = SUITS[attackerSuit];
  return Boolean(suit && suit.beats === defenderSuit);
}

export function suitLabel(suitKey) {
  const suit = SUITS[suitKey];
  return suit ? `${suit.icon} ${suit.name}` : suitKey;
}

// kind: 'creature' holds a lane; 'spell' resolves the moment it is played.
// ability: guard | swift | drain | thorns | rally | ward (creatures)
// effect: burn | mend | draw | shield | surge | snipe (spells)
export const CARD_LIBRARY = [
  { id: 'cinder-imp', name: 'Cinder Imp', kind: 'creature', suit: 'ember', cost: 1, atk: 2, hp: 1, icon: '♨', text: 'Swift. Hits heroes for +1.', ability: 'swift' },
  { id: 'kiln-brute', name: 'Kiln Brute', kind: 'creature', suit: 'ember', cost: 3, atk: 4, hp: 3, icon: '♜', text: 'A walking furnace with opinions.', ability: null },
  { id: 'ash-witch', name: 'Ash Witch', kind: 'creature', suit: 'ember', cost: 2, atk: 2, hp: 3, icon: '☄', text: 'Drain. Hero damage heals you.', ability: 'drain' },
  { id: 'ember-drake', name: 'Ember Drake', kind: 'creature', suit: 'ember', cost: 5, atk: 6, hp: 5, icon: '♞', text: 'Swift. The ledger smoulders.', ability: 'swift' },
  { id: 'bramble-ward', name: 'Bramble Ward', kind: 'creature', suit: 'thorn', cost: 2, atk: 1, hp: 5, icon: '❧', text: 'Thorns. Attackers take 1 back.', ability: 'thorns' },
  { id: 'moss-giant', name: 'Moss Giant', kind: 'creature', suit: 'thorn', cost: 4, atk: 3, hp: 7, icon: '♣', text: 'Slow, green, and very hard to move.', ability: null },
  { id: 'briar-duelist', name: 'Briar Duelist', kind: 'creature', suit: 'thorn', cost: 2, atk: 3, hp: 2, icon: '⚔', text: 'Fences with a rose stem. Wins.', ability: null },
  { id: 'root-singer', name: 'Root Singer', kind: 'creature', suit: 'thorn', cost: 3, atk: 2, hp: 4, icon: '♪', text: 'Rally. Your other creatures get +1 attack.', ability: 'rally' },
  { id: 'tide-sprite', name: 'Tide Sprite', kind: 'creature', suit: 'tide', cost: 1, atk: 1, hp: 2, icon: '≈', text: 'Ward. Arrives behind a shield of 2.', ability: 'ward' },
  { id: 'reef-knight', name: 'Reef Knight', kind: 'creature', suit: 'tide', cost: 3, atk: 3, hp: 4, icon: '♟', text: 'Guard. Takes 1 less from creatures.', ability: 'guard' },
  { id: 'deep-oracle', name: 'Deep Oracle', kind: 'creature', suit: 'tide', cost: 3, atk: 2, hp: 3, icon: '◉', text: 'Drain. Hero damage heals you.', ability: 'drain' },
  { id: 'leviathan-calf', name: 'Leviathan Calf', kind: 'creature', suit: 'tide', cost: 5, atk: 5, hp: 7, icon: '♠', text: 'Still teething. Still enormous.', ability: null },
  { id: 'coin-golem', name: 'Coin Golem', kind: 'creature', suit: 'gilt', cost: 3, atk: 3, hp: 4, icon: '⬢', text: 'Guard. Takes 1 less from creatures.', ability: 'guard' },
  { id: 'ledger-fox', name: 'Ledger Fox', kind: 'creature', suit: 'gilt', cost: 2, atk: 2, hp: 2, icon: '⚑', text: 'Rally. Your other creatures get +1 attack.', ability: 'rally' },
  { id: 'gilded-sphinx', name: 'Gilded Sphinx', kind: 'creature', suit: 'gilt', cost: 5, atk: 4, hp: 6, icon: '♛', text: 'Thorns. Attackers take 1 back.', ability: 'thorns' },
  { id: 'lantern-moth', name: 'Lantern Moth', kind: 'creature', suit: 'gilt', cost: 1, atk: 1, hp: 1, icon: '✧', text: 'Swift. Hits heroes for +1.', ability: 'swift' },
  { id: 'flare', name: 'Flare', kind: 'spell', suit: 'ember', cost: 2, icon: '✹', text: 'Deal 3 to the enemy hero.', effect: 'burn' },
  { id: 'mend', name: 'Mend the Wick', kind: 'spell', suit: 'thorn', cost: 2, icon: '✚', text: 'Restore 4 life to your hero.', effect: 'mend' },
  { id: 'deep-draw', name: 'Deep Draw', kind: 'spell', suit: 'tide', cost: 2, icon: '≋', text: 'Draw 2 cards.', effect: 'draw' },
  { id: 'gilt-ward', name: 'Gilt Ward', kind: 'spell', suit: 'gilt', cost: 1, icon: '⬣', text: 'Gain a shield of 4.', effect: 'shield' },
  { id: 'surge', name: 'Surge', kind: 'spell', suit: 'ember', cost: 1, icon: '⚡', text: 'Gain 2 energy this turn.', effect: 'surge' },
  { id: 'pinprick', name: 'Pinprick', kind: 'spell', suit: 'thorn', cost: 1, icon: '➶', text: 'Deal 2 to the strongest enemy creature.', effect: 'snipe' },
];

const DECK_RECIPE = [
  'cinder-imp', 'cinder-imp', 'kiln-brute', 'ash-witch', 'ember-drake',
  'bramble-ward', 'bramble-ward', 'moss-giant', 'briar-duelist', 'root-singer',
  'tide-sprite', 'tide-sprite', 'reef-knight', 'deep-oracle', 'leviathan-calf',
  'coin-golem', 'ledger-fox', 'ledger-fox', 'gilded-sphinx', 'lantern-moth',
  'flare', 'mend', 'deep-draw', 'gilt-ward', 'surge', 'pinprick',
];

let uidCounter = 0;

export function makeCard(id) {
  const def = CARD_LIBRARY.find((card) => card.id === id);
  if (!def) throw new Error(`unknown card id: ${id}`);
  uidCounter += 1;
  return {
    ...def,
    uid: `${id}-${uidCounter}`,
    maxHp: def.hp ?? null,
    stance: 'attack',
    bornTurn: 0,
  };
}

// Small deterministic RNG so staged screenshots and tests are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(list, rng) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildDeck(rng) {
  return shuffled(DECK_RECIPE.map((id) => makeCard(id)), rng);
}

export function cardById(id) {
  return CARD_LIBRARY.find((card) => card.id === id) ?? null;
}
