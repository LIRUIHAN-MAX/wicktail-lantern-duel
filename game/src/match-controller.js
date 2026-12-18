'use strict';

const stage = document.getElementById('stage');
const playfield = document.getElementById('scene');
const panels = document.getElementById('overlay');
const effects = document.getElementById('effects');
const live = document.getElementById('announce');
const settingsKey = 'wicktail.settings.v1';

function readSettings() {
  try {
    return JSON.parse(localStorage.getItem(settingsKey) || '{}') || {};
  } catch {
    return {};
  }
}

const initial = readSettings();
const ui = {
  screen: 'title',
  match: null,
  dealer: null,
  selection: -1,
  knot: false,
  busy: false,
  modal: null,
  previous: null,
  focus: null,
  language: initial.language === 'zh' ? 'zh' : 'en',
  reduced: typeof initial.reduced === 'boolean'
    ? initial.reduced : matchMedia('(prefers-reduced-motion: reduce)').matches
};
audio.on = initial.audio !== false;

function storeSettings() {
  const data = { language: ui.language, reduced: ui.reduced, audio: audio.on };
  try {
    localStorage.setItem(settingsKey, JSON.stringify(data));
  } catch {
    // A restricted file origin can still play and keep preferences in this tab.
  }
}

function sizeStage() {
  stage.style.setProperty('--fit', String(stageScale()));
  paintSpirits(stage);
}

function drawPanel() {
  playfield.inert = Boolean(ui.modal);
  panels.innerHTML = overlayPanel();
  if (!ui.modal) return;
  paintSpirits(panels);
  const primary = panels.querySelector('#seed, .action:enabled') || panels.querySelector('button');
  primary?.focus({ preventScroll: true });
}

function updateScreen() {
  document.documentElement.lang = ui.language === 'zh' ? 'zh-CN' : 'en';
  stage.dataset.motion = ui.reduced ? 'reduced' : 'full';
  stage.dataset.screen = ui.screen;
  let content;
  switch (ui.screen) {
    case 'title': content = titleScreen(); break;
    case 'table': content = tableScreen(ui.match); break;
    default: content = resultScreen(ui.match);
  }
  playfield.innerHTML = fillDefs() + content;
  paintSpirits(playfield);
  drawPanel();
}

function openPanel(name) {
  if (!ui.modal) ui.focus = document.activeElement?.dataset?.act || null;
  ui.previous = ui.modal === 'pause' && name !== 'exit' ? ui.modal : null;
  ui.modal = name;
  drawPanel();
}

function dismissPanel() {
  ui.modal = ui.previous;
  ui.previous = null;
  drawPanel();
  if (!ui.modal && ui.focus) {
    const target = playfield.querySelector('[data-act="' + ui.focus + '"]');
    target?.focus({ preventScroll: true });
    ui.focus = null;
  }
}

function resetPicks() {
  ui.selection = -1;
  ui.knot = false;
  ui.modal = null;
  ui.previous = null;
  ui.focus = null;
  effects.replaceChildren();
}

function returnToMarket() {
  resetPicks();
  ui.match = null;
  ui.dealer = null;
  ui.screen = 'title';
  live.textContent = '';
  updateScreen();
}

function sayTable() {
  const m = ui.match;
  const announcement = [
    turnNote(m), followNote(m), suitName(m.light) + ' +3',
    sideName('you') + ' ' + m.score.you,
    sideName('rival') + ' ' + m.score.rival
  ];
  live.textContent = announcement.join('. ');
}

// Only one transaction can touch the match until the cards land.
async function runTransition(play) {
  if (ui.busy) return;
  ui.busy = true;
  stage.dataset.locked = 'true';
  stage.setAttribute('aria-busy', 'true');
  try {
    await play();
  } finally {
    ui.busy = false;
    stage.dataset.locked = 'false';
    stage.setAttribute('aria-busy', 'false');
    if (ui.screen === 'table') sayTable();
  }
}

function askDealer() {
  if (turnFor(ui.match) !== 'rival') return;
  const publicView = dealerView(ui.match);
  const choice = pickRivalCard(publicView, ui.dealer);
  playAndRefill(ui.match, 'rival', choice.index, choice.link);
}

function openDeal(code) {
  const seed = code ?? crypto.getRandomValues(new Uint32Array(1))[0];
  return runTransition(() => {
    resetPicks();
    ui.match = dealFiveEach(seed);
    ui.dealer = dealRandom(0x6c417076 ^ seed);
    ui.screen = 'table';
    askDealer();
    updateScreen();
    return firstDeal();
  });
}

function canChoose() {
  return ui.screen === 'table' && !ui.modal && !ui.busy && turnFor(ui.match) === 'you';
}

// Keep the hand mounted when selecting. The pointed-at card keeps its focus.
function refreshChoice() {
  const temporary = document.createElement('template');
  temporary.innerHTML = clashCard('you', ui.match);
  playfield.querySelector('.lead').replaceWith(temporary.content);
  const move = previewPlay(ui.match, 'you', ui.selection, ui.knot);
  const hand = playfield.querySelectorAll('.pocket');
  hand.forEach((el, index) => {
    const active = index === ui.selection;
    const tied = index === move.partner;
    el.classList.toggle('picked', active);
    el.classList.toggle('paired', tied);
    el.setAttribute('aria-pressed', String(active));
    el.querySelector('.bound')?.remove();
    if (tied) el.insertAdjacentHTML('beforeend', '<span class="bound">' + icon('knot') + '</span>');
  });
  playfield.querySelector('.knot-box').outerHTML = tieKnot(ui.match);
  playfield.querySelector('[data-act="confirm"]').disabled = false;
  paintSpirits(playfield.querySelector('.lead'));
  live.textContent = cardName(move.card) + say(' has power ', '，牌力 ') + move.power;
}

function chooseSlot(index, silent = false) {
  if (!canChoose() || !Number.isInteger(index) || index < 0 || index >= HAND_SIZE) return;
  if (ui.selection !== index) ui.knot = false;
  ui.selection = index;
  if (!silent) soundCue('choose');
  refreshChoice();
}

function changePartner() {
  if (!canChoose() || !ui.match.knot.you) return;
  if (knotPartner(ui.match.hand.you, ui.selection) === -1) return;
  ui.knot = !ui.knot;
  soundCue(ui.knot ? 'link' : 'click');
  refreshChoice();
  const badge = playfield.querySelector('.lead .power');
  animateElement(badge, [
    { scale: 0.8 },
    { scale: 1.09, offset: 0.66 },
    { scale: 1 }
  ], 195);
}

function commitSelection(origin) {
  if (!canChoose() || ui.selection < 0) return;
  const source = origin || centerOf(playfield.querySelector('.picked'));
  return runTransition(() => {
    const move = ui.selection;
    const useKnot = ui.knot;
    playAndRefill(ui.match, 'you', move, useKnot);
    askDealer();
    resetPicks();
    updateScreen();
    return resolveTrick(source, ui.match);
  });
}

function finishOrContinue() {
  const winner = matchWinner(ui.match);
  resetPicks();
  if (winner !== null) {
    const won = winner === 'you';
    ui.screen = won ? 'victory' : 'defeat';
    updateScreen();
    stageEnding(won);
    live.textContent = won ? say('Victory', '胜利') : say('Defeat', '惜败');
    return;
  }
  return runTransition(() => {
    passLantern(ui.match);
    askDealer();
    updateScreen();
    return startNextTrick();
  });
}

function confirmTurn() {
  if (ui.screen !== 'table') return openDeal();
  if (ui.match.winner) return finishOrContinue();
  if (ui.selection === -1) return chooseSlot(0);
  return commitSelection();
}

function setOption(name) {
  if (name === 'mute') {
    muteMarket(audio.on);
    for (const control of stage.querySelectorAll('[data-act="mute"]')) {
      control.outerHTML = soundButton();
    }
  } else {
    if (name === 'language') ui.language = ui.language === 'zh' ? 'en' : 'zh';
    if (name === 'motion') ui.reduced = !ui.reduced;
    updateScreen();
  }
  storeSettings();
}

function dispatchMove(action) {
  if (ui.busy) return;
  wakeInstruments();
  switch (action) {
    case 'start': return openDeal();
    case 'replay': return openDeal(ui.match.seed);
    case 'confirm': return confirmTurn();
    case 'knot': return changePartner();
    case 'mute': case 'language': case 'motion':
      return setOption(action);
    case 'rules': case 'history': case 'exit': case 'pause': case 'deal':
      soundCue('click');
      return openPanel(action);
    case 'close':
      soundCue('click');
      return dismissPanel();
    case 'title':
      soundCue('click');
      return returnToMarket();
  }
}

window.addEventListener('resize', sizeStage);
sizeStage();
updateScreen();
stage.dataset.locked = 'false';
