'use strict';

const suitLabels = {
  koi: ['Koi', '锦鲤'],
  crane: ['Crane', '仙鹤'],
  hare: ['Hare', '玉兔'],
  moth: ['Moth', '月蛾']
};

function say(english, chinese) {
  return ui.language === 'zh' ? chinese : english;
}

function suitName(name) {
  return say(...suitLabels[name]);
}

function cardName(card) {
  return suitName(card.suit) + ' ' + card.rank;
}

function sideName(side) {
  return side === 'you' ? say('You', '月兔') : say('Rival', '灯商');
}

function codeFor(match) {
  return match.seed.toString(16).padStart(8, '0').toUpperCase();
}

function tool(action, figure, label) {
  return '<button type="button" data-act="' + action + '" aria-label="' + label +
    '" title="' + label + '">' + icon(figure) + '</button>';
}

function soundButton() {
  const enable = say('Sound on (M)', '开启声音 (M)');
  const disable = say('Mute (M)', '静音 (M)');
  return tool('mute', audio.on ? 'sound' : 'mute', audio.on ? disable : enable);
}

function languageButton() {
  const name = say('切换至简体中文 (L)', 'Switch to English (L)');
  return '<button class="language" data-act="language" title="' + name +
    '" aria-label="' + name + '">' + say('中', 'EN') + '</button>';
}

function posterTools() {
  return '<div class="controls poster-tools">' + languageButton() + soundButton() + '</div>';
}

function menuItem(command, mark, label, style = 'sub') {
  return '<button class="' + style + '" data-act="' + command + '">' +
    icon(mark) + label + '</button>';
}

function titleScreen() {
  const tagline = say('A Lantern Card Duel', '一盏灯，一场牌局');
  return [
    '<section class="panel poster">',
    posterTools(),
    placard('Wicktail', '灯尾夜局', tagline),
    '<div class="options">',
    button(say('Play', '开局'), 'start'),
    menuItem('rules', 'book', say('How to play', '玩法说明')),
    '</div>',
    menuItem('deal', 'cards', say('Deal code', '指定牌局'), 'deal-link'),
    '</section>'
  ].join('');
}

function resultScreen(match) {
  const won = matchWinner(match) === 'you';
  const word = won ? 'Victory' : 'Defeat';
  const caption = won ? say('灯火满城', '胜利 · 灯火满城') : say('灯尽夜深', '惜败 · 灯尽夜深');
  const record = say('Match record', '本局回顾') + ' · ' + codeFor(match);
  const totals = finalScore(match.score.you, sideName('you')) +
    '<i></i>' + finalScore(match.score.rival, sideName('rival'));
  return [
    '<section class="panel outcome ' + word.toLowerCase() + '">',
    posterTools(),
    '<div class="outcontent">',
    placard(word, caption),
    '<div class="result">' + totals + '</div>',
    '<div class="options">',
    button(say('Rematch', '再来一局'), 'start', 'redo'),
    menuItem('title', 'home', say('Main menu', '回到主菜单')),
    '</div></div>',
    menuItem('history', 'history', record, 'deal-link'),
    '</section>'
  ].join('');
}

function powerExpression(play, light) {
  const factors = [play.card.rank];
  if (play.card.suit === light) factors.push(LIGHT_BONUS);
  if (play.witness) factors.push(KNOT_BONUS);
  return factors.length > 1 ? factors.join(' + ') + ' = ' : '';
}

function printPower(move, match) {
  return '<span class="power">' + powerExpression(move, match.light) +
    '<b>' + move.power + '</b></span>';
}

function openSpot(isPlayer) {
  if (isPlayer) {
    return '<div class="empty">' + icon('cards') +
      '<b>' + say('Pick a card', '请选择牌') + '</b><small>1 – 5</small></div>';
  }
  return '<div class="back unknown"></div><span class="waiting">' +
    say('Plays second', '后手出牌') + '</span>';
}

function clashCard(side, match) {
  const player = side === 'you';
  const won = match.winner === side;
  const chosen = player && ui.selection >= 0 && !match.trick.you;
  const move = chosen ? previewPlay(match, side, ui.selection, ui.knot) : match.trick[side];
  const classes = [player ? 'lead' : 'counter'];
  if (won) classes.push('won');
  if (chosen) classes.push('ghost');
  const markup = ['<div class="' + classes.join(' ') + '">'];
  if (move) {
    if (won) markup.push(heat());
    markup.push(face(move.card.rank, move.card.suit), printPower(move, match));
  } else {
    markup.push(openSpot(player));
  }
  return markup.join('') + '</div>';
}

function lightSeal(suit) {
  const modifier = suitName(suit) + ' +' + LIGHT_BONUS;
  return '<div class="clash"><div class="favor"><span class="' + suit + '">' +
    pip(suit) + '</span><b>' + modifier + '</b></div><strong>VS</strong>' + diamond + '</div>';
}

function turnNote(match) {
  if (match.winner === 'you') return say('Your lantern!', '你夺得一灯');
  if (match.winner === 'rival') return say('Rival scores', '灯商夺得一灯');
  if (match.lead === 'you') return say('You lead', '你先手出牌');
  return say('Your reply', '轮到你应牌');
}

function followNote(match) {
  if (matchWinner(match)) return say('Match complete', '牌局结束');
  if (match.winner) return say('Next · ', '下轮 · ') + suitName(losingSuit(match)) + ' +3';
  if (match.lead === 'you') return say('Ties go to the rival', '平手时灯商获胜');
  const target = match.trick.rival.power;
  return say('Tie or beat ' + target, '牌力达到 ' + target + ' 即可获胜');
}

function availableKnot(match) {
  if (!match.knot.you) return { label: say('Knot spent', '绳结已用'), note: '', ready: false };
  const partner = knotPartner(match.hand.you, ui.selection);
  const label = ui.knot ? say('Untie', '解开') : say('Knot +2', '结绳 +2');
  let note = say('B · Once per game', 'B · 每局限一次');
  if (partner >= 0) note = say('B · With #', 'B · 搭档牌 #') + (partner + 1);
  else if (ui.selection >= 0) note = say('No matching card', '没有搭档牌');
  return { label, note, ready: partner >= 0 };
}

function tieKnot(match) {
  if (match.winner) return '';
  const option = availableKnot(match);
  const title = say('Link cards of equal rank or suit', '同点数或同花色的手牌可结绳');
  return '<div class="knot-box" title="' + title + '">' +
    '<button data-act="knot" aria-pressed="' + ui.knot + '"' + (option.ready ? '' : ' disabled') + '>' +
    icon('knot') + option.label + '</button><small>' + option.note + '</small></div>';
}

function handCard(match, card, index) {
  const label = cardName(card) + say(' · Power ', ' · 牌力 ') + lanternPower(card, match.light);
  const picked = ui.selection === index && !match.winner;
  const linked = ui.knot && index === knotPartner(match.hand.you, ui.selection);
  const styles = ['pocket'];
  if (picked) styles.push('picked');
  if (linked) styles.push('paired');
  return [
    '<button class="' + styles.join(' ') + '" style="--d:' + (index - 2) + '"',
    ' data-slot="' + index + '" aria-label="' + label + '" aria-pressed="' + picked + '"',
    match.winner ? ' disabled>' : '>',
    face(card.rank, card.suit),
    '<kbd>' + (index + 1) + '</kbd>',
    linked ? '<span class="bound">' + icon('knot') + '</span>' : '',
    '</button>'
  ].join('');
}

function rivalHand(match) {
  const partner = match.trick.rival?.partner;
  const cards = match.hand.rival.map((card, index) => {
    const shown = partner === index;
    const body = shown
      ? face(card.rank, card.suit, 'shown-bond') + '<span class="bound">' + icon('knot') + '</span>'
      : '<div class="back"></div>';
    return '<div class="rival-slot" style="--d:' + (index - 2) + '">' + body + '</div>';
  });
  return '<div class="hidden-hand" role="group" aria-label="' +
    say('Rival hand', '灯商手牌') + '">' + cards.join('') + '</div>';
}

function mainAction(match) {
  let caption = say('Play', '出牌');
  if (match.winner) caption = say('Next', '下一轮');
  if (matchWinner(match)) caption = say('Result', '结局');
  const canAct = match.winner || ui.selection !== -1;
  const action = button(caption, 'confirm');
  const html = canAct ? action : action.replace('<button ', '<button disabled ');
  return '<div class="next">' + html + '<small>' + icon('key') + 'Enter</small></div>';
}

function tableScreen(match) {
  const status = match.winner ? 'resolved' : 'choosing';
  const history = say('Match record (R)', '本局回顾 (R)');
  const mine = match.hand.you.map((card, i) => handCard(match, card, i));
  return [
    '<section class="panel silk ' + status + '">',
    '<div class="round"><div>' + say('Round', '回合') + ' &nbsp;<b>' + match.round + '</b></div>',
    '<small>' + say('First to 4 lanterns', '先得四盏灯者胜') + '</small></div>',
    '<div class="controls">',
    soundButton(),
    tool('rules', 'book', say('Rules (H)', '规则 (H)')),
    tool('pause', 'pause', say('Pause (Esc)', '暂停 (Esc)')),
    '</div>',
    rivalHand(match),
    badge('left', match.score.you),
    badge('right', match.score.rival),
    '<div class="arena">',
    clashCard('you', match),
    lightSeal(match.light),
    clashCard('rival', match),
    '</div>',
    '<div class="callout"><b>' + turnNote(match) + '</b><small>' + followNote(match) + '</small></div>',
    '<button data-act="history" class="deck" title="' + history + '" aria-label="' + history + '">',
    '<span class="back"></span><span>' + match.deck.length + '</span></button>',
    '<div class="hand" role="group" aria-label="' + say('Your hand', '你的手牌') + '">',
    mine.join(''),
    '</div>',
    tieKnot(match),
    mainAction(match),
    '</section>'
  ].join('');
}
