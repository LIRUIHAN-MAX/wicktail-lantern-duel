'use strict';

// Each suit is a row in the spirits painting. Keep this ordering for its four tiles.
const SUITS = Object.freeze(['koi', 'crane', 'moth', 'hare']);
const RANKS = 9;
const GOAL = 4;
const HAND_SIZE = 5;
const LIGHT_BONUS = 3;
const KNOT_BONUS = 2;
const FIRST_DEALER = 'rival';

function otherSide(side) {
  if (side === 'rival') return 'you';
  if (side === 'you') return 'rival';
  throw new RangeError('Unknown player.');
}

// A 32-bit deal code captures the initial conditions alone.
function dealRandom(seed) {
  let word = seed >>> 0;
  return function sample() {
    word = (word + 0x6d2b79f5) >>> 0;
    const mixed = Math.imul(word ^ (word >>> 15), word | 1);
    const final = mixed ^ (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61));
    return ((final ^ (final >>> 14)) >>> 0) / 0x100000000;
  };
}

function buildPack(sample) {
  const pack = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= RANKS; rank++) {
      pack.push(Object.freeze({ suit, rank }));
    }
  }
  for (let remaining = pack.length; remaining > 1; remaining--) {
    const ix = Math.trunc(sample() * remaining);
    const tail = remaining - 1;
    [pack[tail], pack[ix]] = [pack[ix], pack[tail]];
  }
  return pack;
}

function dealFiveEach(seed) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
    throw new RangeError('A deal code must fit in 32 bits.');
  }
  const sample = dealRandom(seed);
  const deck = buildPack(sample);
  const you = deck.splice(0, HAND_SIZE);
  const rival = deck.splice(0, HAND_SIZE);
  return {
    seed,
    deck,
    hand: { you, rival },
    light: SUITS[Math.trunc(sample() * SUITS.length)],
    lead: FIRST_DEALER,
    round: 1,
    score: { you: 0, rival: 0 },
    knot: { you: true, rival: true },
    trick: {},
    winner: null,
    history: []
  };
}

function lanternPower(card, light, hasPartner = false) {
  const spark = card.suit === light ? LIGHT_BONUS : 0;
  const loan = hasPartner ? KNOT_BONUS : 0;
  return card.rank + spark + loan;
}

function knotPartner(hand, index) {
  if (!Number.isInteger(index) || !hand[index]) return -1;
  const primary = hand[index];
  for (let i = 0; i < hand.length; ++i) {
    if (index === i) continue;
    if (primary.suit === hand[i].suit || primary.rank === hand[i].rank) return i;
  }
  return -1;
}

// Previewing never draws, spends a knot or consumes randomness.
function previewPlay(match, side, index, link = false) {
  const cards = match.hand[side];
  if (!cards || !Number.isInteger(index) || index < 0 || index >= cards.length) {
    throw new RangeError('Use one of your five hand positions.');
  }
  const partner = link ? knotPartner(cards, index) : -1;
  if (link && (!match.knot[side] || partner < 0)) {
    throw new RangeError('Cannot tie this silk knot.');
  }
  const card = cards[index];
  const witness = partner >= 0 ? cards[partner] : null;
  const power = lanternPower(card, match.light, witness !== null);
  return Object.freeze({ card, index, partner, witness, power });
}

function turnFor(match) {
  if (match.winner !== null) return null;
  const openingPlayed = Object.hasOwn(match.trick, match.lead);
  return openingPlayed ? otherSide(match.lead) : match.lead;
}

function matchWinner(match) {
  if (match.score.you >= GOAL) return 'you';
  if (match.score.rival >= GOAL) return 'rival';
  return null;
}

function losingSuit(match) {
  if (match.winner === null) return null;
  const loser = otherSide(match.winner);
  return match.trick[loser].card.suit;
}

function scoreLantern(match) {
  const first = match.lead;
  const last = otherSide(first);
  const opener = match.trick[first];
  const reply = match.trick[last];
  // Equal power awards the light to the reply, in either direction.
  const winner = reply.power < opener.power ? first : last;
  match.score[winner] += 1;
  match.winner = winner;
  const entry = Object.freeze({
    round: match.round,
    light: match.light,
    lead: first,
    you: match.trick.you,
    rival: match.trick.rival,
    tied: opener.power === reply.power,
    next: losingSuit(match),
    score: Object.freeze({ ...match.score }),
    winner
  });
  match.history.push(entry);
  return entry;
}

function playAndRefill(match, side, index, link = false) {
  if (turnFor(match) !== side || side === null) {
    throw new Error('Wait for your turn.');
  }
  if (match.deck.length === 0) throw new Error('The deck ran out unexpectedly.');
  const move = previewPlay(match, side, index, link);
  match.trick[side] = move;
  if (move.witness) match.knot[side] = false;
  // Draw into the vacated slot so keyboard positions stay stable.
  match.hand[side][index] = match.deck.pop();
  if (side !== match.lead) return scoreLantern(match);
  return null;
}

function passLantern(match) {
  const previous = match.history.at(-1);
  if (!match.winner || !previous || matchWinner(match)) {
    throw new Error('Cannot start another round.');
  }
  Object.assign(match, {
    lead: previous.winner,
    light: previous.next,
    round: previous.round + 1,
    winner: null,
    trick: {}
  });
}
