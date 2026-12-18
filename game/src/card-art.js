'use strict';

const suitColors = { koi:'#c1371b', crane:'#006d68', moth:'#70378c', hare:'#9b5005' };
const silhouette = {
  koi: 'M3 21C8 4 19 3 26 4C29 11 24 22 12 23L9 24L8 30L5 25L0 23ZM18 9a2.25 2.25 0 1 0 4.5 0a2.25 2.25 0 0 0-4.5 0M10 20Q16 18 17 13Q12 13 10 20',
  crane:'M1 3Q14 4 17 17Q19 11 25 10L32 13L25 14Q21 14 21 20Q19 26 11 25L4 30L8 23L0 19L12 20L4 13L10 15L3 9L8 11Z',
  moth:'M16 11Q5-1 1 5Q-1 11 8 17Q0 24 8 27Q13 28 16 21Q19 28 24 27Q32 24 24 17Q33 11 31 5Q27-1 16 11M10 10a2 2 0 1 0 0.1 0M22 10a2 2 0 1 0 0.1 0',
  hare:'M18 10C3 -4 1 4 12 11C-7 3 1 14 12 15Q3 25 9 28Q15 31 21 26C32 24 32 17 27 15Q25 9 18 10M20 16a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 0 0-3.6 0'
};
const icons = {
  sound:'<path d="M4 12H10L17 6V26L10 20H4ZM22 11Q27 16 22 21M25 7Q34 16 25 25"/>',
  mute:'<path d="M3 12H9L16 6V26L9 20H3ZM21 12L29 20M21 20L29 12"/>',
  pause:'<path d="M11 7V25M21 7V25" stroke-width="5"/>',
  close:'<path d="M7 7L25 25M7 25L25 7"/>',
  play:'<path d="M9 5L26 16L9 27Z" fill="currentColor"/>',
  knot:'<path d="M16 3L29 16L16 29L3 16ZM10 10C-1 17 16 32 16 16S32 15 22 22M22 10C15-1 0 16 16 16S17 32 10 22"/>',
  history:'<path d="M6 8V16H14M6 16A11 11 0 1 1 10 24M17 10V17L22 20"/>',
  book:'<path d="M3 6Q8 4 16 8Q24 4 29 6V26Q23 24 16 28Q9 24 3 26ZM16 8V27M7 11L12 12M20 12L25 11M7 16L12 17M20 17L25 16"/>',
  home:'<path d="M3 15L16 4L29 15M7 13V27H13V19H19V27H25V13"/>',
  cards:'<path d="M10 6L25 9L21 29L6 26ZM25 9L27 7L13 3L10 6M8 9L4 9L4 26L6 26M16 13L19 18L15 21L12 17Z"/>',
  redo:'<path d="M5 15A11 11 0 1 1 9 25M4 6L5 15L13 13"/>',
  key:'<path d="M27 8V20H6M12 14L6 20L12 26"/>',
  left:'<path d="M21 5L10 16L21 27"/>',
  right:'<path d="M11 5L22 16L11 27"/>'
};
const svg = (content,box='0 0 32 32',css='') => `<svg class="${css}" viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
const icon = name => svg(`<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.4" stroke-linecap="round">${icons[name]}</g>`);
const pip = suit => svg(`<path fill="currentColor" fill-rule="evenodd" d="${silhouette[suit]}"/>`);
const glint = '<path d="M12 0Q12.7 11.3 24 12Q12.7 12.7 12 24Q11.3 12.7 0 12Q11.3 11.3 12 0" fill="currentColor"/>';
const diamond = svg(glint,'0 0 24 24','glint');
const branch = svg('<path d="M0 15Q28 15 42 11Q50 4 55 10Q49 8 50 12Q52 16 58 12Q60 2 67 2Q77 1 78 10Q86 4 93 13Q88 10 84 14Q77 20 68 16Q56 13 51 18Q58 19 64 24Q58 22 51 22Q43 23 40 19L46 16Q32 19 0 15M62 10Q66 4 70 10Q70 6 66 6Q62 6 62 10" fill="currentColor" fill-rule="evenodd"/>','0 0 96 25','branch');
function lantern(lit=true) {
  return svg(`<g stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
  <rect x="11" y="2" width="14" height="3" rx="1" fill="currentColor"/>
  <ellipse cx="18" cy="18" rx="15" ry="13" fill="${lit?'url(#silkGlow)':'#052527'}"/>
  <ellipse cx="18" cy="18" rx="9.5" ry="13" stroke-opacity=".68" fill="none"/>
  <path d="M18 5V31M18 34V42M15 38L14 43M21 38L22 43" fill="none"/>
  <rect x="11" y="31" width="14" height="3" rx="1" fill="currentColor"/></g>`,'0 0 36 45',lit?'lamp bright':'lamp');
}
function fillDefs() {
  return svg(`<defs>
    <radialGradient id="silkGlow"><stop stop-color="#fffee8"/><stop offset=".46" stop-color="#ffcf49"/><stop offset="1" stop-color="#ea4712"/></radialGradient>
    <linearGradient id="honey" x1=".5" y1="0" x2=".5" y2="1">
      <stop stop-color="#ffeda7"/><stop offset=".44" stop-color="#ffcc62"/><stop offset=".91" stop-color="#ed9b31"/><stop offset="1" stop-color="#cf701d"/>
    </linearGradient>
  </defs>`,'0 0 1 1','defs');
}
function accent(text) {
  return `<div class="accent">${branch}<span>${text}</span>${branch}</div>`;
}
function crest() {
  const leaf = angle => `<g transform="rotate(${angle} 54 85)"><rect x="32" y="10" width="44" height="66" rx="5" stroke="#ffda8e" stroke-width="2.3" fill="#092833"/><rect x="35" y="13" width="38" height="60" rx="4" stroke="#e9953d" fill="none"/><g transform="translate(41 27)" color="#ffd786">${glint}</g></g>`;
  return `<div class="crest"><i></i>${diamond}${svg(leaf(-25)+leaf(25)+leaf(0),'0 0 108 88','fan')}${diamond}<i></i></div>`;
}
function button(text,action,mark='') {
  const outline='M33 5H277Q279 18 291 18Q291 29 307 42Q291 55 291 66Q279 66 277 79H33Q31 66 19 66Q19 55 3 42Q19 29 19 18Q31 18 33 5Z';
  const shape=svg(`<path d="${outline}" fill="#6c270f" stroke="#ffda7b" stroke-width="2"/>
  <path d="${outline}" transform="translate(7,3) scale(.955,.92)" fill="url(#honey)" stroke="#451e0c" stroke-width="2"/>
  <path d="${outline}" transform="translate(14,7) scale(.91,.83)" fill="none" stroke="#fff0ae" stroke-width="1.2"/>
  <path d="M27 42L35 34L43 42L35 50ZM267 42L275 34L283 42L275 50Z" fill="#8d411b"/>`,'0 0 310 84','buttonplate');
  return `<button class="action" data-act="${action}">${shape}<span>${mark?icon(mark):''}${text}</span></button>`;
}
function placard(big,label,minor) {
  return `<div class="wordmark">${crest()}<h1 class="lettering" >${big}</h1>${accent(label)}${minor?`<p class="slogan">${minor}</p>`:''}</div>`;
}
function finalScore(n, who) {
  return `<div class="tally"><span>${who}</span><strong>${n}</strong><div class="lights">${Array.from({length:4},(_,i)=>lantern(n>i)).join('')}</div></div>`;
}
function face(value,suit,extra='') {
  const corner=`<span class="rank">${value}</span>`;
  const line = '<path d="M1 2H33Q18 2 18 10Q18 17 24 17Q31 17 31 11Q31 6 26 8Q23 9 26 12 M3 2V33Q3 18 11 18Q18 18 18 24Q18 31 12 31Q7 31 9 26Q10 23 13 26 M4 3L12 11 M10 4L14 6L14 12L7 11Z" stroke="currentColor" stroke-width="1.45" fill="none"/>';
  const lace=svg(line,'0 0 34 34','lace');
  return `<div class="face ${suit} ${extra}" style="--ink:${suitColors[suit]}">
    <div class="linework"></div>${lace}${lace}
    <div class="ink">${corner}${pip(suit)}</div>
    <canvas class="drawing" aria-hidden="true" data-suit="${suit}" width="150" height="150"></canvas><div class="suit-name">${suitName(suit)}</div>
    <div class="ink reverse">${corner}${pip(suit)}</div>
  </div>`;
}
function badge(side,score) {
  const name = side==='left'?say('You','月兔'):say('Rival','灯商');
  return `<section class="badge ${side}"><div class="portrait"><div></div></div>
    <span class="ribbon">${name}</span><div class="points">${score}<small> / 4</small></div>
    <div class="lights">${Array.from({length:4},(_,i)=>lantern(score>i)).join('')}</div></section>`;
}
function heat() {
  let sparks='',seed = 417;
  function rand(){seed = seed * 16807 % 2147483647;return seed / 2147483647}
  for(let i=0;i<76;i++) {
    const a=rand()*6.28,r=1+rand()*.33, left=50+Math.cos(a)*r*36,top=50+Math.sin(a)*r*34;
    const size=rand()*5+2;
    sparks+=`<i style="left:${left}%;top:${top}%;width:${size}px;opacity:${.45+rand()*.55};transform:rotate(${a}rad)">${i%4===0?diamond:''}</i>`;
  }
  return `<div class="heat">${sparks}</div>`;
}

// Use the browser's high-quality sampler to preserve small feather and scale details.
// Cache by size so a keyboard selection never resamples the whole painting.
const spirits = new Image();
const painted = new Map();
spirits.onload = () => { if (document.querySelector('canvas.drawing')) paintSpirits(document); };
spirits.src = 'art/spirits.png';

function paintSpirits(parent) {
  if (!spirits.naturalWidth || !spirits.complete) return;
  const scale = Math.max(1.75, stageScale() * devicePixelRatio * 1.45);
  for (const canvas of parent.querySelectorAll('canvas.drawing')) {
    const suit = SUITS.indexOf(canvas.dataset.suit);
    const size = Math.min(627, Math.round((canvas.clientWidth || 150) * scale));
    const id = suit + '-' + size;
    if (!painted.has(id)) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = size;
      const ink = tile.getContext('2d');
      ink.imageSmoothingEnabled = true;
      ink.imageSmoothingQuality = 'high';
      const side = spirits.naturalWidth / 2;
      ink.drawImage(spirits,(suit % 2)*side,Math.floor(suit/2)*side,side,side,0,0,size,size);
      if (painted.size >= 50) painted.delete(painted.keys().next().value);
      painted.set(id,tile);
    }
    canvas.width = canvas.height = size;
    canvas.getContext('2d').drawImage(painted.get(id),0,0);
    canvas.classList.add('painted');
  }
}
