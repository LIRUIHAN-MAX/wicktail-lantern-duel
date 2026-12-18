'use strict';

// Track a potential click until the pointer has deliberately left its starting point.
let carry = null;

function pressCard(event) {
  if (!event.isPrimary || event.button !== 0 || carry || !canChoose()) return;
  const card = event.target.closest('button[data-slot]:enabled');
  if (!card) return;
  wakeInstruments();
  carry = {
    card,
    id: event.pointerId,
    slot: Number(card.dataset.slot),
    start: { x: event.clientX, y: event.clientY },
    tile: null,
    overTable: false
  };
}

function tablePosition(event) {
  const area = stage.getBoundingClientRect();
  return {
    x: (event.clientX - area.left) * 1280 / area.width,
    y: (event.clientY - area.top) * 800 / area.height
  };
}

function liftCard() {
  const tile = carry.card.querySelector('.face').cloneNode(true);
  tile.classList.add('dragged');
  effects.append(tile);
  paintSpirits(tile);
  carry.card.classList.add('lifting');
  carry.tile = tile;
  stage.setPointerCapture(carry.id);
}

function dragCard(event) {
  if (!carry || carry.id !== event.pointerId || ui.busy) return;
  if (carry.tile === null) {
    const dx = event.clientX - carry.start.x;
    const dy = event.clientY - carry.start.y;
    if (Math.hypot(dx, dy) < 8) return;
    liftCard();
  }
  const pos = tablePosition(event);
  carry.tile.style.left = pos.x + 'px';
  carry.tile.style.top = pos.y + 'px';
  carry.overTable = pos.x >= 292 && pos.x <= 978 && pos.y >= 151 && pos.y < 527;
  stage.classList.toggle('can-drop', carry.overTable);
}

function releaseCard() {
  if (!carry) return;
  const past = carry;
  carry = null;
  past.card.classList.remove('lifting');
  past.tile?.remove();
  stage.classList.remove('can-drop');
  if (stage.hasPointerCapture(past.id)) stage.releasePointerCapture(past.id);
}

function placeCard(event) {
  if (!carry || carry.id !== event.pointerId) return;
  const picked = carry.slot;
  const commit = carry.tile && carry.overTable;
  releaseCard();
  if (!commit || !canChoose()) return;
  chooseSlot(picked, true);
  commitSelection({ x: event.clientX, y: event.clientY });
}

function activateButton(event) {
  if (ui.busy || carry) return;
  const element = event.target.closest('button:enabled');
  if (element) {
    if (element.dataset.act) {
      dispatchMove(element.dataset.act);
    } else if (element.hasAttribute('data-slot') && canChoose()) {
      const number = Number(element.dataset.slot);
      if (number === ui.selection) commitSelection();
      else chooseSlot(number);
    }
    return;
  }
  if (event.target.matches('.veil')) dismissPanel();
}

function openTypedDeal(event) {
  event.preventDefault();
  if (ui.busy || ui.modal !== 'deal') return;
  const input = panels.querySelector('input#seed');
  const value = input.value.trim();
  if (!/^[0-9a-f]{8}$/i.test(value)) return input.reportValidity();
  wakeInstruments();
  openDeal(Number.parseInt(value, 16));
}

function confineFocus(event) {
  const options = [...panels.querySelectorAll('input,button:enabled')];
  const at = options.indexOf(document.activeElement);
  if (at === -1 || (event.shiftKey ? at === 0 : at === options.length - 1)) {
    event.preventDefault();
    (event.shiftKey ? options.at(-1) : options[0])?.focus();
  }
}

function leaveOrPause() {
  if (carry) return releaseCard();
  if (ui.modal) return dismissPanel();
  if (ui.screen === 'table') return openPanel('pause');
  if (ui.screen !== 'title') return returnToMarket();
}

function moveSelection(direction) {
  const current = ui.selection;
  const index = current < 0 ? (direction > 0 ? 0 : HAND_SIZE - 1)
    : (current + direction + HAND_SIZE) % HAND_SIZE;
  chooseSlot(index);
}

function keyboard(event) {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  const key = event.key.toLowerCase();
  if (ui.busy) {
    if (key === 'enter' || key === ' ') event.preventDefault();
    return;
  }
  if (key === 'escape') {
    event.preventDefault();
    if (!event.repeat) leaveOrPause();
    return;
  }
  if (carry) return;
  if (ui.modal && key === 'tab') return confineFocus(event);
  if (event.target.closest('input')) return;
  if (event.repeat && !key.startsWith('arrow')) {
    event.preventDefault();
    return;
  }
  if (key === 'm') return dispatchMove('mute');
  if (key === 'l') return dispatchMove('language');
  if (ui.modal) return;
  if (key === '?' || key === 'h') return dispatchMove('rules');
  if (key === 'r' && ui.match) return dispatchMove('history');
  if (key === ' ' || key === 'enter') {
    if (event.target.closest('button')) return;
    event.preventDefault();
    return dispatchMove('confirm');
  }
  if (!canChoose()) return;
  if (key === 'b') return dispatchMove('knot');
  const arrow = key === 'arrowleft' || key === 'arrowright';
  if (!arrow && !/^[1-5]$/.test(key)) return;
  event.preventDefault();
  wakeInstruments();
  // Explicit hand shortcuts take focus away from menu buttons.
  if (event.target.closest('button')) event.target.blur();
  if (arrow) moveSelection(key === 'arrowright' ? 1 : -1);
  else chooseSlot(Number(key) - 1);
}

stage.addEventListener('pointerdown', pressCard);
stage.addEventListener('pointermove', dragCard);
stage.addEventListener('lostpointercapture', releaseCard);
stage.addEventListener('click', activateButton);
stage.addEventListener('submit', openTypedDeal);
window.addEventListener('keydown', keyboard);
window.addEventListener('pointerup', placeCard);
window.addEventListener('pointercancel', releaseCard);
window.addEventListener('blur', releaseCard);
