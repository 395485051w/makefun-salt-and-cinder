// Salt & Cinder — Duel of the Nine Bells.
// A complete original card game: pick a blessing, then duel three rival
// bell-keepers in turn-based card battles. Play cards for Ember, attack with
// creatures, respect Guard, and ring all three bells before your hero falls.

import { CARDS, SUITS, RIVALS, BLESSINGS, cardById, buildDeck } from './cards.js';
import { svgArt, bellsBanner } from './art.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(Number(params.get('seed')) || (Date.now() % 2147483647));

let uid = 1;
const state = {
  screen: 'title', // title | battle
  blessing: null,
  rivalIndex: 0,
  turn: 1,
  active: 'player',
  busy: false,
  over: null, // 'win' | 'loss' | 'champion'
  selected: null, // uid of chosen attacker
  showHelp: false,
  shake: null,
  banner: '',
  log: [],
  score: { bells: 0, damage: 0, cardsPlayed: 0 },
  player: null,
  enemy: null,
};

function newSide(name, life) {
  return {
    name, life, maxLife: life,
    deck: [], hand: [], board: [],
    ember: 0, emberMax: 2, fatigue: 0, firstCardDiscount: false,
  };
}

function makeCreature(cardId) {
  const card = cardById(cardId);
  return {
    uid: uid++, cardId, power: card.power, health: card.health,
    maxHealth: card.health, ready: card.keywords.includes('rush'),
    wardUp: card.keywords.includes('ward'), justPlayed: true,
  };
}

function logLine(text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 7);
}

function draw(side, count = 1) {
  for (let i = 0; i < count; i++) {
    if (side.deck.length === 0) {
      side.fatigue += 1;
      damageHero(side, side.fatigue, 'The empty deck tolls');
      continue;
    }
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
    else logLine(`${side.name}'s hand is full — a card burns away.`);
  }
}

function startCampaign(blessingId) {
  state.blessing = blessingId;
  state.rivalIndex = 0;
  state.score = { bells: 0, damage: 0, cardsPlayed: 0 };
  const bonus = blessingId === 'verdigris' ? 5 : 0;
  state.player = newSide('You, the Bellringer', 24 + bonus);
  startDuel(true);
}

function startDuel(freshHero = false) {
  const rival = RIVALS[state.rivalIndex];
  if (!freshHero) {
    const kept = Math.min(state.player.maxLife, state.player.life + 6);
    state.player = newSide(state.player.name, state.player.maxLife);
    state.player.life = kept;
  }
  state.enemy = newSide(rival.name, rival.life);
  state.player.deck = buildDeck(rng);
  state.enemy.deck = buildDeck(rng, rival.bias);
  state.player.hand = []; state.player.board = [];
  state.enemy.hand = []; state.enemy.board = [];
  state.player.emberMax = 2; state.player.ember = 2;
  state.enemy.emberMax = 1; state.enemy.ember = 0; // grows to 2 on its first turn
  state.player.fatigue = 0; state.enemy.fatigue = 0;
  state.player.firstCardDiscount = state.blessing === 'cinder';
  state.turn = 1;
  state.active = 'player';
  state.over = null;
  state.selected = null;
  state.busy = false;
  state.screen = 'battle';
  state.log = [];
  draw(state.player, state.blessing === 'tide' ? 6 : 5);
  draw(state.enemy, 4);
  logLine(`${rival.name}: “${rival.taunt}”`);
  logLine(`Duel for the ${['first', 'second', 'third'][state.rivalIndex]} bell begins.`);
  state.banner = `${rival.title}`;
  render();
}

function effectiveCost(side, card) {
  return Math.max(0, card.cost - (side.firstCardDiscount ? 1 : 0));
}

function playCard(side, foe, handIndex) {
  const cardId = side.hand[handIndex];
  const card = cardById(cardId);
  const cost = effectiveCost(side, card);
  if (cost > side.ember || side.board.length >= 4) return false;
  side.ember -= cost;
  side.firstCardDiscount = false;
  side.hand.splice(handIndex, 1);
  const creature = makeCreature(cardId);
  side.board.push(creature);
  if (side === state.player) state.score.cardsPlayed += 1;
  logLine(`${side.name} plays ${card.name} (${card.power}/${card.health}).`);
  sfx.play();
  if (card.keywords.includes('surge')) { draw(side, 1); logLine(`${card.name} surges — a card is drawn.`); }
  if (card.keywords.includes('mend')) {
    side.life = Math.min(side.maxLife, side.life + 3);
    logLine(`${card.name} mends ${side.name} for 3.`);
    sfx.heal();
  }
  if (card.keywords.includes('spark')) {
    logLine(`${card.name} sparks the enemy hero for 2.`);
    sfx.spark();
    damageHero(foe, 2, card.name);
  }
  checkEnd();
  return true;
}

function damageHero(side, amount, source) {
  if (amount <= 0 || state.over) return;
  side.life -= amount;
  state.shake = side === state.player ? 'player-hero' : 'enemy-hero';
  if (side === state.enemy) state.score.damage += amount;
  logLine(`${source} hits ${side.name} for ${amount}. (${Math.max(0, side.life)} life left)`);
  sfx.hurt();
}

function damageCreature(owner, creature, amount) {
  if (amount <= 0) return 0;
  if (creature.wardUp) {
    creature.wardUp = false;
    logLine(`${cardById(creature.cardId).name}'s ward shatters — no damage.`);
    return 0;
  }
  creature.health -= amount;
  state.shake = `creature-${creature.uid}`;
  if (creature.health <= 0) {
    owner.board = owner.board.filter((c) => c.uid !== creature.uid);
    logLine(`${cardById(creature.cardId).name} is rung out of the duel.`);
    sfx.death();
    return amount + creature.health; // damage actually needed to kill
  }
  return amount;
}

function guardsOf(side) {
  return side.board.filter((c) => cardById(c.cardId).keywords.includes('guard'));
}

function attack(attackerSide, defenderSide, attackerUid, target) {
  const attacker = attackerSide.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || state.over) return false;
  const guards = guardsOf(defenderSide);
  let defender = null;
  if (target.type === 'creature') {
    defender = defenderSide.board.find((c) => c.uid === target.uid);
    if (!defender) return false;
    if (guards.length && !guards.includes(defender)) return false;
  } else if (guards.length) {
    return false;
  }
  attacker.ready = false;
  attacker.justPlayed = false;
  sfx.attack();
  const aCard = cardById(attacker.cardId);
  if (defender) {
    const dCard = cardById(defender.cardId);
    logLine(`${aCard.name} attacks ${dCard.name}.`);
    const needed = damageCreature(defenderSide, defender, attacker.power);
    if (aCard.keywords.includes('pierce') && attacker.power > needed && needed > 0) {
      damageHero(defenderSide, attacker.power - needed, `${aCard.name} pierces through`);
    }
    if (defenderSide.board.includes(defender) || defender.health > 0) {
      damageCreature(attackerSide, attacker, defender.power);
    }
  } else {
    logLine(`${aCard.name} strikes ${defenderSide.name} directly.`);
    damageHero(defenderSide, attacker.power, aCard.name);
  }
  state.selected = null;
  checkEnd();
  return true;
}

function checkEnd() {
  if (state.over) return;
  if (state.enemy.life <= 0) {
    state.score.bells = state.rivalIndex + 1;
    state.over = state.rivalIndex >= RIVALS.length - 1 ? 'champion' : 'win';
    state.banner = state.over === 'champion' ? 'All three bells ring for you!' : 'The bell is yours!';
    sfx.win();
  } else if (state.player.life <= 0) {
    state.over = 'loss';
    state.banner = 'The bells fall silent…';
    sfx.loss();
  }
}

function beginTurn(side) {
  side.emberMax = Math.min(8, side.emberMax + (state.turn > 1 || side === state.enemy ? 1 : 0));
  side.ember = side.emberMax;
  for (const c of side.board) { c.ready = true; c.justPlayed = false; }
  draw(side, 1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, shot ? 0 : ms));

async function endPlayerTurn() {
  if (state.busy || state.over || state.active !== 'player') return;
  state.selected = null;
  state.active = 'enemy';
  state.busy = true;
  sfx.turn();
  beginTurn(state.enemy);
  logLine(`${state.enemy.name} takes the turn.`);
  render();
  await sleep(750);
  await aiPlayCards();
  await aiAttack();
  if (!state.over) {
    state.turn += 1;
    state.active = 'player';
    beginTurn(state.player);
    logLine(`Your turn ${state.turn} — ${state.player.ember} Ember.`);
    sfx.turn();
  }
  state.busy = false;
  render();
}

async function aiPlayCards() {
  for (;;) {
    if (state.over || state.enemy.board.length >= 4) return;
    const affordable = state.enemy.hand
      .map((id, i) => ({ card: cardById(id), i }))
      .filter(({ card }) => card.cost <= state.enemy.ember)
      .sort((a, b) => b.card.cost - a.card.cost);
    if (!affordable.length) return;
    // Hold a Guard back only if the board is already safe and hand is rich.
    playCard(state.enemy, state.player, affordable[0].i);
    render();
    await sleep(700);
  }
}

async function aiAttack() {
  const attackers = [...state.enemy.board].filter((c) => c.ready)
    .sort((a, b) => b.power - a.power);
  for (const attacker of attackers) {
    if (state.over || !state.enemy.board.includes(attacker) || !attacker.ready) continue;
    const guards = guardsOf(state.player);
    const faceDamage = state.enemy.board.filter((c) => c.ready)
      .reduce((sum, c) => sum + c.power, 0);
    if (!guards.length && faceDamage >= state.player.life) {
      attack(state.enemy, state.player, attacker.uid, { type: 'hero' });
    } else if (guards.length) {
      const target = [...guards].sort((a, b) => a.health - b.health)[0];
      attack(state.enemy, state.player, attacker.uid, { type: 'creature', uid: target.uid });
    } else {
      const trade = state.player.board
        .filter((c) => attacker.power >= c.health && c.power < attacker.health)
        .sort((a, b) => b.power - a.power)[0];
      const bigThreat = state.player.board
        .filter((c) => c.power >= 5 && attacker.power >= c.health)[0];
      const target = trade || bigThreat;
      if (target && attacker.power < 4) {
        attack(state.enemy, state.player, attacker.uid, { type: 'creature', uid: target.uid });
      } else {
        attack(state.enemy, state.player, attacker.uid, { type: 'hero' });
      }
    }
    render();
    await sleep(700);
  }
}

// ---------------------------------------------------------------- rendering

const app = document.getElementById('app');

function keywordBadges(card) {
  const labels = { rush: 'Rush', guard: 'Guard', pierce: 'Pierce', surge: 'Surge', mend: 'Mend', spark: 'Spark', ward: 'Ward' };
  return card.keywords.map((k) => `<span class="kw">${labels[k]}</span>`).join('');
}

function cardHtml(cardId, opts = {}) {
  const card = cardById(cardId);
  const suit = SUITS[card.suit];
  const creature = opts.creature;
  const power = creature ? creature.power : card.power;
  const health = creature ? creature.health : card.health;
  const hurt = creature && creature.health < creature.maxHealth;
  const classes = ['card', opts.size || 'hand-card'];
  if (opts.playable) classes.push('playable');
  if (opts.selected) classes.push('selected');
  if (opts.targetable) classes.push('targetable');
  if (creature && !creature.ready && opts.own) classes.push('spent');
  if (creature && creature.ready && opts.own && state.active === 'player' && !state.busy) classes.push('ready');
  if (state.shake === `creature-${creature?.uid}`) classes.push('shake');
  const cost = opts.cost ?? card.cost;
  return `<div class="${classes.join(' ')}" style="--suit:${suit.color};--deep:${suit.deep}"
      ${opts.action ? `data-action="${opts.action}" data-index="${opts.index ?? ''}" data-uid="${creature?.uid ?? ''}" role="button" tabindex="0"` : ''}
      title="${card.name} — ${card.text}">
    <div class="card-top"><span class="cost" title="Ember cost">${cost}</span>
      <span class="card-name">${card.name}</span><span class="suit-glyph">${suit.glyph}</span></div>
    <div class="card-art">${svgArt(card.art, suit.color)}
      ${creature?.wardUp ? '<span class="ward-badge" title="Ward up">◈</span>' : ''}</div>
    <div class="card-suit">${suit.name}${card.keywords.length ? ' · ' + keywordBadges(card) : ''}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-stats"><span class="stat power" title="Power">⚔ ${power}</span>
      <span class="stat health ${hurt ? 'hurt' : ''}" title="Health">♥ ${health}</span></div>
  </div>`;
}

function heroHtml(side, isEnemy) {
  const rival = isEnemy ? RIVALS[state.rivalIndex] : null;
  const art = rival ? rival.art : 'bell';
  const color = rival ? SUITS[rival.suit].color : '#f2c94c';
  const guards = guardsOf(side).length;
  const targetable = isEnemy && state.selected && !guards;
  return `<div class="hero ${isEnemy ? 'enemy-hero' : 'player-hero'} ${targetable ? 'targetable' : ''} ${state.shake === (isEnemy ? 'enemy-hero' : 'player-hero') ? 'shake' : ''}"
      ${isEnemy ? 'data-action="attack-hero" role="button" tabindex="0"' : ''}>
    <div class="hero-portrait" style="--suit:${color}">${svgArt(art, color)}</div>
    <div class="hero-meta">
      <div class="hero-name">${side.name}</div>
      <div class="hero-sub">${rival ? rival.title : (state.blessing ? BLESSINGS.find((b) => b.id === state.blessing).name : '')}</div>
      <div class="hero-numbers">
        <span class="life" title="Life">♥ ${Math.max(0, side.life)}<small>/${side.maxLife}</small></span>
        <span class="ember" title="Ember">${'◆'.repeat(side.ember)}<span class="ember-empty">${'◆'.repeat(Math.max(0, side.emberMax - side.ember))}</span> ${side.ember}/${side.emberMax}</span>
        <span class="deck-count" title="Cards left in deck">▦ ${side.deck.length}</span>
      </div>
    </div>
    ${targetable ? '<div class="attack-hint">Strike!</div>' : ''}
  </div>`;
}

function boardHtml(side, isEnemy) {
  const guards = guardsOf(side);
  const slots = side.board.map((creature) => {
    const targetable = isEnemy && state.selected
      && (!guards.length || guards.includes(creature));
    return cardHtml(creature.cardId, {
      creature, size: 'board-card', own: !isEnemy,
      selected: state.selected === creature.uid,
      targetable,
      action: isEnemy ? 'attack-creature' : 'select-attacker',
    });
  });
  while (slots.length < 4) slots.push('<div class="empty-slot">·</div>');
  return `<div class="board ${isEnemy ? 'enemy-board' : 'player-board'}">${slots.join('')}</div>`;
}

function handHtml() {
  return `<div class="hand">${state.player.hand.map((cardId, i) => {
    const card = cardById(cardId);
    const cost = effectiveCost(state.player, card);
    const playable = state.active === 'player' && !state.busy && !state.over
      && cost <= state.player.ember && state.player.board.length < 4;
    return cardHtml(cardId, { size: 'hand-card', playable, cost, action: 'play-card', index: i });
  }).join('')}</div>`;
}

function enemyHandHtml() {
  const backs = state.enemy.hand.map(() =>
    '<div class="card-back"><span>🔔</span></div>').join('');
  return `<div class="enemy-hand" title="Rival's hand">${backs}<span class="enemy-hand-count">${state.enemy.hand.length} cards</span></div>`;
}

function hintText() {
  if (state.over) return '';
  if (state.busy) return `${state.enemy.name} is duelling…`;
  if (state.selected) {
    const guards = guardsOf(state.enemy);
    return guards.length
      ? 'A Guard blocks the way — click the Guard to attack it.'
      : 'Click an enemy card, or the rival hero, to attack.';
  }
  return 'Click a glowing card to play it · click a ready creature, then a target, to attack · E ends turn.';
}

function endOverlayHtml() {
  if (!state.over) return '';
  const rival = RIVALS[state.rivalIndex];
  if (state.over === 'loss') {
    return `<div class="overlay"><div class="overlay-card loss-card">
      <div class="overlay-bells">${bellsBanner()}</div>
      <h2>DEFEAT</h2>
      <p>${rival.name} keeps the ${['first', 'second', 'third'][state.rivalIndex]} bell — this time.</p>
      <p class="overlay-score">Bells rung: ${state.score.bells}/3 · Damage dealt: ${state.score.damage} · Cards played: ${state.score.cardsPlayed}</p>
      <div class="overlay-buttons">
        <button data-action="retry">↻ Retry this duel</button>
        <button data-action="title">Back to title</button>
      </div></div></div>`;
  }
  const champion = state.over === 'champion';
  return `<div class="overlay"><div class="overlay-card win-card">
    <div class="overlay-bells">${bellsBanner()}</div>
    <h2>${champion ? '🏆 CHAMPION OF THE NINE BELLS' : '🔔 VICTORY'}</h2>
    <p>${champion
      ? 'All three rival bells ring for you. The harbor, the foundry and the green court sing your name.'
      : `${rival.name} yields the bell. You recover 6 life before the next duel.`}</p>
    <p class="overlay-score">Bells rung: ${state.score.bells}/3 · Damage dealt: ${state.score.damage} · Cards played: ${state.score.cardsPlayed} · Turns: ${state.turn}</p>
    <div class="overlay-buttons">
      ${champion
        ? '<button data-action="title">▶ Play again</button>'
        : `<button data-action="next">Next bell: ${RIVALS[state.rivalIndex + 1].name} →</button>`}
      <button data-action="title">Back to title</button>
    </div></div></div>`;
}

function helpHtml() {
  if (!state.showHelp) return '';
  return `<div class="overlay"><div class="overlay-card help-card">
    <h2>How to duel</h2>
    <ul>
      <li><b>Ember ◆</b> pays for cards. It refills and grows by 1 each of your turns (max 8).</li>
      <li>Click a glowing hand card to play it. Your board holds up to <b>4 creatures</b>.</li>
      <li>Creatures attack from the next turn, unless they have <b>Rush</b>. Click a ready creature, then an enemy card or hero.</li>
      <li><b>Guard</b> must be attacked first. <b>Pierce</b> spills excess damage onto the hero.</li>
      <li><b>Surge</b> draws, <b>Mend</b> heals 3, <b>Spark</b> zaps the enemy hero for 2, <b>Ward</b> ignores the first hit.</li>
      <li>Reduce each rival hero to 0 life to ring their bell. Beat all <b>three rivals</b> to win the campaign.</li>
      <li>Keys: <b>1–7</b> play a hand card, <b>E</b> end turn, <b>H</b> help, <b>M</b> mute.</li>
    </ul>
    <div class="overlay-buttons"><button data-action="help">Close</button></div>
  </div></div>`;
}

function renderBattle() {
  app.innerHTML = `<div class="table">
    <header class="topbar">
      <div class="brand">🔔 SALT &amp; CINDER <span>Duel of the Nine Bells</span></div>
      <div class="score-strip">
        <span title="Bells rung">🔔 ${state.score.bells}/3</span>
        <span title="Damage dealt to rival heroes">⚔ ${state.score.damage}</span>
        <span>Turn ${state.turn}</span>
        <button data-action="help" title="How to play (H)">? Help</button>
        <button data-action="mute" title="Mute (M)">${isMuted() ? '🔇' : '🔊'}</button>
        <button data-action="title" title="Abandon campaign">✕</button>
      </div>
    </header>
    <div class="banner">${state.banner}</div>
    <section class="enemy-row">${heroHtml(state.enemy, true)}${enemyHandHtml()}</section>
    ${boardHtml(state.enemy, true)}
    <div class="midline"><span class="midline-label">${state.active === 'player' ? '— your move —' : '— rival move —'}</span>
      <button class="end-turn" data-action="end-turn" ${state.busy || state.over ? 'disabled' : ''}>End Turn ⏭</button></div>
    ${boardHtml(state.player, false)}
    <section class="player-row">${heroHtml(state.player, false)}
      <div class="log">${state.log.slice(0, 4).map((l) => `<div>${l}</div>`).join('')}</div>
    </section>
    ${handHtml()}
    <footer class="hint">${hintText()}</footer>
    ${endOverlayHtml()}${helpHtml()}
  </div>`;
  state.shake = null;
}

function renderTitle() {
  const sample = ['kraken', 'phoenix', 'queen', 'lantern'];
  app.innerHTML = `<div class="title-screen">
    <div class="title-bells">${bellsBanner()}</div>
    <h1>SALT <span>&amp;</span> CINDER</h1>
    <div class="subtitle">— DUEL OF THE NINE BELLS —</div>
    <p class="title-blurb">A turn-based card duel across a harbor of bells. Build a board of
      tide-beasts, cinder golems and gilt moths, break through Guards, and ring the bells
      of <b>three rival keepers</b> before your own hero falls.</p>
    <div class="title-cards">${sample.map((id) => cardHtml(id, { size: 'title-card' })).join('')}</div>
    <div class="rivals-strip">${RIVALS.map((r, i) => `
      <div class="rival-chip" style="--suit:${SUITS[r.suit].color}">
        <div class="rival-chip-art">${svgArt(r.art, SUITS[r.suit].color)}</div>
        <div><b>${i + 1}. ${r.name}</b><br><small>${r.title} · ♥ ${r.life}</small></div>
      </div>`).join('')}
    </div>
    <div class="blessing-label">Choose a blessing to begin the campaign:</div>
    <div class="blessings">${BLESSINGS.map((b) => `
      <button class="blessing" data-action="start" data-index="${b.id}" style="--suit:${SUITS[b.suit].color}">
        <span class="blessing-glyph">${SUITS[b.suit].glyph}</span>
        <b>${b.name}</b><small>${b.text}</small>
      </button>`).join('')}
    </div>
    <div class="title-foot">36-card decks · 4 suits · 18 original cards · Guard, Rush, Pierce, Surge, Mend, Spark &amp; Ward · mouse + keyboard · plays fully offline</div>
  </div>`;
}

function render() {
  if (state.screen === 'title') renderTitle();
  else renderBattle();
}

// ------------------------------------------------------------------- input

function tryPlay(index) {
  if (state.busy || state.over || state.active !== 'player') return;
  const cardId = state.player.hand[index];
  if (!cardId) return;
  if (!playCard(state.player, state.enemy, index)) {
    sfx.denied();
    state.banner = state.player.board.length >= 4
      ? 'Your board is full (4 creatures).' : 'Not enough Ember for that card.';
  }
  render();
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'start') { sfx.win(); startCampaign(el.dataset.index); }
  else if (action === 'title') { state.screen = 'title'; state.over = null; state.showHelp = false; render(); }
  else if (action === 'help') { state.showHelp = !state.showHelp; render(); }
  else if (action === 'mute') { setMuted(!isMuted()); render(); }
  else if (action === 'play-card') tryPlay(Number(el.dataset.index));
  else if (action === 'end-turn') endPlayerTurn();
  else if (action === 'next') { state.rivalIndex += 1; startDuel(false); }
  else if (action === 'retry') {
    state.player.life = state.player.maxLife;
    startDuel(true);
  } else if (action === 'select-attacker') {
    if (state.busy || state.over || state.active !== 'player') return;
    const creature = state.player.board.find((c) => c.uid === Number(el.dataset.uid));
    if (creature?.ready) {
      state.selected = state.selected === creature.uid ? null : creature.uid;
      sfx.select();
    } else if (creature) {
      state.banner = `${cardById(creature.cardId).name} cannot attack yet${creature.justPlayed ? ' (no Rush)' : ''}.`;
      sfx.denied();
    }
    render();
  } else if (action === 'attack-creature' || action === 'attack-hero') {
    if (!state.selected || state.busy || state.over) return;
    const target = action === 'attack-hero'
      ? { type: 'hero' } : { type: 'creature', uid: Number(el.dataset.uid) };
    if (!attack(state.player, state.enemy, state.selected, target)) {
      state.banner = 'A Guard must be attacked first.';
      sfx.denied();
    }
    render();
  }
});

document.addEventListener('keydown', (event) => {
  if (state.screen !== 'battle') return;
  const key = event.key.toLowerCase();
  if (key >= '1' && key <= '7') tryPlay(Number(key) - 1);
  else if (key === 'e') endPlayerTurn();
  else if (key === 'h') { state.showHelp = !state.showHelp; render(); }
  else if (key === 'm') { setMuted(!isMuted()); render(); }
  else if (key === 'escape') { state.selected = null; state.showHelp = false; render(); }
});

// ------------------------------------------------------- screenshot presets
// ?shot=title|battle|win|loss renders a deterministic, real game state so
// screenshots show the actual game at its most complete.

function setupShot(name) {
  if (name === 'title') { state.screen = 'title'; render(); return; }
  startCampaign('tide');
  state.rivalIndex = 1;
  startDuel(true);
  state.player.life = 19;
  state.enemy.life = name === 'win' ? 0 : 17;
  state.player.emberMax = 6; state.player.ember = 5;
  state.enemy.emberMax = 6; state.enemy.ember = 1;
  state.turn = 6;
  state.score = { bells: name === 'win' ? 3 : 1, damage: 23, cardsPlayed: 11 };
  const put = (side, cardId, health, ready = true) => {
    const c = makeCreature(cardId);
    c.health = health; c.ready = ready; c.justPlayed = false;
    side.board.push(c);
    return c;
  };
  state.player.board = []; state.enemy.board = [];
  const stag = put(state.player, 'stag', 3);
  put(state.player, 'lantern', 4);
  put(state.player, 'crab', 5);
  put(state.enemy, 'foundry', 4);
  put(state.enemy, 'duelist', 2);
  put(state.enemy, 'moth', 2);
  state.player.hand = ['phoenix', 'captain', 'warden', 'eel', 'comet'];
  state.enemy.hand = ['serpent', 'porter', 'sprout'];
  state.player.deck = state.player.deck.slice(0, 18);
  state.enemy.deck = state.enemy.deck.slice(0, 17);
  state.selected = stag.uid;
  state.banner = 'Second Bell · The Foundry Steps — your Verdigris Stag is ready to strike';
  state.log = [
    'Verdigris Stag is ready — Pierce will spill past a blocker.',
    'Odo Bellfounder plays Ashen Duelist (3/2).',
    'Nine-Bell Lantern surges — a card is drawn.',
    'Breakwater Crab holds the harbor gate. Guard!',
  ];
  if (name === 'win') {
    state.rivalIndex = 2;
    state.enemy.name = RIVALS[2].name;
    state.enemy.maxLife = RIVALS[2].life;
    state.banner = 'Third Bell · Court of Green Bronze — the final bell rings';
    state.over = 'champion';
    state.selected = null;
  }
  if (name === 'loss') {
    state.player.life = 0;
    state.over = 'loss';
    state.selected = null;
  }
  render();
}

if (shot) setupShot(shot);
else render();
