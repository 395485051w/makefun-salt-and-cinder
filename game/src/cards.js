// Salt & Cinder card pool: four suits, eighteen original creatures and
// contraptions. Every card is defined once here; decks hold two copies each.

export const SUITS = {
  tide:      { name: 'Tide',      glyph: '◆', color: '#39c2d7', deep: '#0b4f63' },
  cinder:    { name: 'Cinder',    glyph: '▲', color: '#ff8a3d', deep: '#7a2d08' },
  verdigris: { name: 'Verdigris', glyph: '●', color: '#58d68a', deep: '#14532d' },
  gilt:      { name: 'Gilt',      glyph: '✦', color: '#f2c94c', deep: '#7a5410' },
};

// keywords: rush = may attack the turn it is played
//           guard = enemies must attack this card first
//           pierce = excess damage spills onto the enemy hero
//           surge = draw a card when played
//           mend = heal your hero 3 when played
//           spark = deal 2 damage to the enemy hero when played
//           ward = the first damage this card takes is ignored
export const CARDS = [
  { id: 'eel',      name: 'Saltglass Eel',      suit: 'tide',      cost: 1, power: 2, health: 1, art: 'wave',    keywords: ['rush'],           text: 'Rush' },
  { id: 'porter',   name: 'Cinder Porter',      suit: 'cinder',    cost: 1, power: 1, health: 3, art: 'flame',   keywords: ['spark'],          text: 'Spark: 2 to the enemy hero' },
  { id: 'sprout',   name: 'Roofgarden Sprout',  suit: 'verdigris', cost: 1, power: 1, health: 2, art: 'sprout',  keywords: ['mend'],           text: 'Mend: heal your hero 3' },
  { id: 'moth',     name: 'Gilt Moth',          suit: 'gilt',      cost: 2, power: 2, health: 2, art: 'moth',    keywords: ['surge'],          text: 'Surge: draw a card' },
  { id: 'crab',     name: 'Breakwater Crab',    suit: 'tide',      cost: 2, power: 1, health: 5, art: 'crab',    keywords: ['guard'],          text: 'Guard' },
  { id: 'duelist',  name: 'Ashen Duelist',      suit: 'cinder',    cost: 2, power: 3, health: 2, art: 'flame',   keywords: ['pierce'],         text: 'Pierce' },
  { id: 'warden',   name: 'Mossback Warden',    suit: 'verdigris', cost: 3, power: 2, health: 5, art: 'tower',   keywords: ['guard', 'mend'],  text: 'Guard · Mend 3' },
  { id: 'serpent',  name: 'Harbor Serpent',     suit: 'tide',      cost: 3, power: 4, health: 3, art: 'serpent', keywords: [],                 text: 'It counts the ships it sinks.' },
  { id: 'lantern',  name: 'Nine-Bell Lantern',  suit: 'gilt',      cost: 3, power: 2, health: 4, art: 'lantern', keywords: ['surge', 'ward'],  text: 'Surge · Ward' },
  { id: 'foundry',  name: 'Bellfoundry Golem',  suit: 'cinder',    cost: 4, power: 4, health: 5, art: 'bell',    keywords: ['guard'],          text: 'Guard' },
  { id: 'captain',  name: 'Tidebroker Captain', suit: 'tide',      cost: 4, power: 3, health: 4, art: 'anchor',  keywords: ['surge', 'rush'],  text: 'Surge · Rush' },
  { id: 'stag',     name: 'Verdigris Stag',     suit: 'verdigris', cost: 4, power: 5, health: 4, art: 'sprout',  keywords: ['pierce'],         text: 'Pierce' },
  { id: 'comet',    name: 'Comet Herald',       suit: 'gilt',      cost: 5, power: 5, health: 3, art: 'comet',   keywords: ['rush', 'spark'],  text: 'Rush · Spark 2' },
  { id: 'leviathan',name: 'Salt Leviathan',     suit: 'tide',      cost: 6, power: 6, health: 7, art: 'serpent', keywords: ['guard'],          text: 'Guard' },
  { id: 'queen',    name: 'The Verdigris Queen',suit: 'verdigris', cost: 6, power: 5, health: 6, art: 'crown',   keywords: ['mend', 'surge'],  text: 'Mend 3 · Surge' },
  { id: 'phoenix',  name: 'Cinder Phoenix',     suit: 'cinder',    cost: 6, power: 7, health: 4, art: 'flame',   keywords: ['rush', 'pierce'], text: 'Rush · Pierce' },
  { id: 'tollkeeper',name:'Tollkeeper of Bells',suit: 'gilt',      cost: 7, power: 7, health: 7, art: 'bell',    keywords: ['guard', 'ward'],  text: 'Guard · Ward' },
  { id: 'kraken',   name: 'Nine-Bell Kraken',   suit: 'tide',      cost: 8, power: 9, health: 8, art: 'crab',    keywords: ['pierce', 'surge'],text: 'Pierce · Surge' },
];

export const RIVALS = [
  {
    name: 'Mira the Tidebroker', title: 'First Bell · Harbor of Salt',
    life: 22, art: 'anchor', suit: 'tide',
    taunt: 'Every tide owes me a toll.',
    bias: ['tide', 'gilt'],
  },
  {
    name: 'Odo Bellfounder', title: 'Second Bell · The Foundry Steps',
    life: 26, art: 'bell', suit: 'cinder',
    taunt: 'I cast bells. I break heroes.',
    bias: ['cinder', 'gilt'],
  },
  {
    name: 'The Verdigris Queen', title: 'Third Bell · Court of Green Bronze',
    life: 30, art: 'crown', suit: 'verdigris',
    taunt: 'Kneel, and the bells will sing softer.',
    bias: ['verdigris', 'tide'],
  },
];

export const BLESSINGS = [
  { id: 'tide',      suit: 'tide',      name: 'Blessing of Tide',      text: 'Begin each duel with an extra card.' },
  { id: 'cinder',    suit: 'cinder',    name: 'Blessing of Cinder',    text: 'Your first card each duel costs 1 less.' },
  { id: 'verdigris', suit: 'verdigris', name: 'Blessing of Verdigris', text: 'Your hero has +5 life.' },
];

export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

// A 36-card deck: two copies of every card, shuffled with the given rng.
// Rival decks lean into their two suits by swapping in extra copies.
export function buildDeck(rng, biasSuits = []) {
  const ids = [];
  for (const card of CARDS) ids.push(card.id, card.id);
  if (biasSuits.length) {
    const favoured = CARDS.filter((c) => biasSuits.includes(c.suit));
    for (let i = 0; i < 6; i++) ids[i] = favoured[Math.floor(rng() * favoured.length)].id;
  }
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
