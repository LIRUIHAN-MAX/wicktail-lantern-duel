'use strict';

function stageScale() {
  return Math.min(window.innerWidth / 1280, window.innerHeight / 800);
}

function centerOf(node) {
  const bounds = node.getBoundingClientRect();
  return { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 };
}

function stagePoint(point) {
  const rect = stage.getBoundingClientRect();
  return {
    x: (point.x - rect.x) / stageScale(),
    y: (point.y - rect.y) / stageScale()
  };
}

function shift(x, y) {
  return 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
}

// The laid-out cards are the final positions. Animation only affects the journey.
async function animateElement(node, frames, duration, delay = 0, easing = 'cubic-bezier(.26,.65,.28,1)') {
  if (!node || ui.reduced || document.hidden || !node.animate) return;
  const motion = node.animate(frames, { duration, delay, easing, fill: 'backwards' });
  try {
    await motion.finished;
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  }
}

function arriveFromDeck(target, delay) {
  const source = centerOf(playfield.querySelector('.deck'));
  const end = centerOf(target);
  const dx = (source.x - end.x) / stageScale();
  const dy = (source.y - end.y) / stageScale();
  const twist = target.matches('.pocket') ? ' rotateY(75deg)' : '';
  const from = shift(dx, dy) + ' rotate(-10deg) scale(.58)';
  const apex = shift(dx * .46, dy * .44 - 42) + ' rotate(7deg) scale(.91)';
  const finish = getComputedStyle(target).transform;
  return animateElement(target, [
    { transform: from, opacity: 0 },
    { transform: from, opacity: 1, offset: .065 },
    { transform: apex + twist, offset: .46 },
    { transform: 'translateY(-7px) scale(1.02)', offset: .84 },
    { transform: finish }
  ], 365, delay);
}

function showPower(side, delay) {
  const tag = playfield.querySelector(side + ' .power');
  return animateElement(tag, [
    { opacity: 0, scale: .63 },
    { opacity: 1, scale: 1.08, offset: .72 },
    { opacity: 1, scale: 1 }
  ], 181, delay);
}

async function revealOpposingCard(delay) {
  const front = playfield.querySelector('.counter .face');
  if (!front || ui.reduced) return;
  const slot = playfield.querySelectorAll('.rival-slot')[ui.match.trick.rival.index];
  const initial = centerOf(slot);
  const end = centerOf(front);
  const x = (initial.x - end.x) / stageScale();
  const y = (initial.y - end.y) / stageScale();
  const sleeve = document.createElement('div');
  sleeve.className = 'back flip-sleeve';
  sleeve.setAttribute('aria-hidden', 'true');
  front.after(sleeve);
  const hiddenFace = animateElement(sleeve, [
    { transform: shift(x, y) + ' scale(.55)', opacity: 0 },
    { transform: shift(.82 * x, .81 * y) + ' scale(.7)', opacity: 1, offset: .26 },
    { transform: 'translateY(-8px) rotate(7deg) rotateY(-90deg)' }
  ], 212, delay, 'ease-in');
  const turningFace = animateElement(front, [
    { transform: 'perspective(720px) rotate(7deg) rotateY(90deg)', opacity: 0 },
    { transform: 'perspective(720px) rotate(7deg) rotateY(83deg)', opacity: 1, offset: .07 },
    { transform: 'perspective(720px) rotate(10deg) rotateY(-6deg) scale(1.03)', offset: .72 },
    { transform: 'rotate(7deg)' }
  ], 251, delay + 210);
  await Promise.all([
    hiddenFace.then(() => sleeve.remove()),
    turningFace,
    showPower('.counter', delay + 354)
  ]);
}

function firstDeal() {
  soundCue('deal');
  const sequence = [revealOpposingCard(350)];
  for (const [index, card] of playfield.querySelectorAll('.rival-slot, .pocket').entries()) {
    const bottom = index >= HAND_SIZE;
    const wait = (index % HAND_SIZE) * 58 + (bottom ? 82 : 0);
    sequence.push(arriveFromDeck(card, wait));
  }
  return Promise.all(sequence);
}

function startNextTrick() {
  soundCue('throw');
  const light = playfield.querySelector('.favor');
  const swap = animateElement(light, [
    { opacity: 0, transform: 'translateY(-38px) scale(.48)' },
    { opacity: 1, transform: 'scale(1.11)', offset: .75 },
    { transform: 'scale(1)' }
  ], 315);
  return Promise.all([swap, revealOpposingCard(45)]);
}

function playFromHand(origin) {
  const destination = playfield.querySelector('.lead .face');
  const end = centerOf(destination);
  const x = (origin.x - end.x) / stageScale();
  const y = (origin.y - end.y) / stageScale();
  return animateElement(destination, [
    { transform: shift(x, y) + ' rotate(3deg) scale(.85)' },
    { transform: 'translateY(-12px) scale(1.075) rotate(-10deg)', offset: .67 },
    { transform: 'rotate(-7deg)' }
  ], 318);
}

function glitter(point, quantity, radius) {
  if (ui.reduced || document.hidden) return;
  const colors = ['#fff3bb', '#ffa538', '#ffc758', '#fff4de'];
  for (let n = 0; n < quantity; n++) {
    const particle = document.createElement('i');
    const angle = n * 2 * Math.PI / quantity + Math.random() * .09;
    const speed = radius * (.5 + .48 * Math.random());
    const x = speed * Math.cos(angle);
    const y = speed * Math.sin(angle);
    const tint = colors[n % colors.length];
    particle.className = 'spark';
    Object.assign(particle.style, {
      left: point.x + 'px',
      top: point.y + 'px',
      color: tint,
      background: tint,
      width: (Math.random() * 7 + 2.5) + 'px'
    });
    effects.append(particle);
    const flight = animateElement(particle, [
      { opacity: 0, transform: 'scale(.1)' },
      { opacity: 1, transform: shift(.35 * x, .36 * y) + ' rotate(45deg)', offset: .21 },
      { opacity: .87, transform: shift(.81 * x, .78 * y + 12) + ' rotate(94deg)', offset: .56 },
      { opacity: 0, transform: shift(x, y + 64) + ' rotate(208deg) scale(.28)' }
    ], 680 + Math.random() * 402, Math.random() * 95, 'ease-out');
    flight.finally(() => particle.remove());
  }
}

// A lamp travels to the next unlit slot after both faces have landed.
async function awardLantern(match, home, oldScore) {
  const light = [...home.querySelectorAll('.bright')].at(-1);
  const position = stagePoint(centerOf(light));
  const winningCard = playfield.querySelector('.won .face');
  const from = stagePoint(centerOf(winningCard));
  const counter = home.querySelector('.points');
  const earned = match.score[match.winner];
  if (earned !== oldScore + 1) return;
  soundCue(match.winner === 'you' ? 'light' : 'miss');
  glitter(from, 31, 166);
  if (!ui.reduced) {
    const token = light.cloneNode(true);
    token.style.visibility = 'visible';
    token.classList.add('gift');
    effects.append(token);
    const lift = shift(from.x - 17, from.y - 18);
    const via = shift((from.x + position.x) / 2 - 17, Math.min(from.y, position.y) - 88);
    const finish = shift(position.x - 17, position.y - 18);
    await animateElement(token, [
      { transform: lift + ' scale(.6)', opacity: 0 },
      { transform: via + ' scale(1.75) rotate(-9deg)', opacity: 1, offset: .55 },
      { transform: finish, opacity: 1 }
    ], 348, 0, 'ease-in-out');
    token.remove();
  }
  counter.firstChild.nodeValue = String(earned);
  light.style.visibility = '';
  await Promise.all([
    animateElement(counter, [{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], 230),
    animateElement(light, [{ scale: 1.55 }, { scale: 1 }], 234)
  ]);
}

async function resolveTrick(origin, match) {
  const answering = match.lead === 'you';
  const badge = playfield.querySelector(match.winner === 'you' ? '.badge.left' : '.badge.right');
  const oldScore = match.score[match.winner] - 1;
  badge.querySelector('.points').firstChild.nodeValue = String(oldScore);
  const lamp = [...badge.querySelectorAll('.bright')].at(-1);
  lamp.style.visibility = 'hidden';
  stage.classList.add('waiting-for-reveal');
  soundCue('throw');
  const motions = [
    playFromHand(origin),
    showPower('.lead', 185),
    arriveFromDeck(playfield.querySelectorAll('.pocket')[match.trick.you.index], 194)
  ];
  if (answering) {
    motions.push(revealOpposingCard(129));
    const replacement = playfield.querySelectorAll('.rival-slot')[match.trick.rival.index];
    motions.push(arriveFromDeck(replacement, 269));
  }
  try {
    await Promise.all(motions);
  } finally {
    stage.classList.remove('waiting-for-reveal');
  }
  await awardLantern(match, badge, oldScore);
}

function stageEnding(won) {
  soundCue(won ? 'victory' : 'defeat');
  animateElement(playfield.querySelector('.outcontent'), [
    { opacity: 0, transform: 'translateY(23px) scale(.96)' },
    { opacity: 1, transform: 'none' }
  ], 535);
  if (!won) return;
  for (const [x, y] of [[944, 116], [1115, 183], [690, 254]]) {
    glitter({ x, y }, 30, 176);
  }
}
