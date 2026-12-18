'use strict';

// Only exposed cards, scores and the dealer's own hand cross this boundary.
function dealerView(match) {
  const spent = [];
  for (const round of match.history) {
    spent.push(round.you.card, round.rival.card);
  }
  return Object.freeze({
    hand: Object.freeze([...match.hand.rival]),
    scores: Object.freeze({ ...match.score }),
    light: match.light,
    target: match.trick.you?.power,
    hasKnot: match.knot.rival,
    canCounter: match.knot.you,
    spent: Object.freeze(spent)
  });
}

// Count each possible reply once per lead decision, never examining the draw order.
function unseenPowers(view) {
  const known = new Set();
  for (const card of [...view.spent, ...view.hand]) known.add(card.suit + card.rank);
  const values = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= RANKS; rank++) {
      if (known.has(suit + rank)) continue;
      values.push(lanternPower({ suit, rank }, view.light));
    }
  }
  return values;
}

function replyPressure(values, opening, canTieKnot) {
  let danger = 0;
  for (const value of values) {
    if (value >= opening) danger++;
    else if (canTieKnot && value + KNOT_BONUS >= opening) danger += 0.28;
  }
  return danger;
}

// Losing with a suit we still hold sets a better lamp for the following round.
function futureLightValue(hand, slot) {
  const suit = hand[slot].suit;
  let value = 0;
  for (const [i, companion] of hand.entries()) {
    if (i === slot || companion.suit !== suit) continue;
    value += companion.rank >= 6 ? 1.7 : 1;
  }
  return value;
}

function valueLead(power, cost, risk, future, matchPoint, link) {
  const hold = Math.exp(-risk / 6);
  let utility = 0.74 * power - 0.54 * cost + 0.84 * future;
  utility += hold * (matchPoint ? 13 : 6.4);
  if (link && risk > 7) utility -= 3;
  if (matchPoint) utility += 0.52 * power;
  return utility;
}

function pickRivalCard(view, random) {
  const opening = view.target === undefined;
  const seen = opening ? unseenPowers(view) : [];
  const urgent = Math.max(view.scores.rival, view.scores.you) === GOAL - 1;
  let best = null;
  for (const [index, card] of view.hand.entries()) {
    const fallback = futureLightValue(view.hand, index);
    const eligible = view.hasKnot && knotPartner(view.hand, index) >= 0;
    for (const link of eligible ? [false, true] : [false]) {
      const strength = lanternPower(card, view.light, link);
      const cost = card.rank + (link ? (urgent ? 1.4 : 4.7) : 0);
      let value;
      if (opening) {
        const risk = replyPressure(seen, strength, view.canCounter);
        value = valueLead(strength, cost, risk, fallback, urgent, link);
      } else {
        // Save high ranks on a sure win. Spend a knot only when worth its cost.
        const winning = strength >= view.target;
        value = (winning ? 24 : fallback * 2) - cost;
      }
      value += random() * (opening ? 1.9 : 0.9);
      if (!best || value > best.value) best = { index, link, value };
    }
  }
  return best;
}
