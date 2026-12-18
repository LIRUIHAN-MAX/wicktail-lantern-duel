'use strict';

function ruleLine(title, detail) {
  return '<li><strong>' + title + '</strong><p>' + detail + '</p></li>';
}

function guideContent() {
  const steps = [
    ruleLine(
      say('Win four lanterns', '点亮四盏灯'),
      say('Choose one of five cards. Higher power takes a lantern. The second player wins a tie.',
          '各从五张手牌中出一张。牌力高的一方得一灯。双方平手时，后出牌的一方获胜。')
    ),
    ruleLine(
      say('Read the center seal', '看桌心的灯色'),
      say('Its suit adds 3. In Koi light, a Koi 5 has power 8 and beats a Crane 7.',
          '与灯色相同的牌加 3 点。锦鲤灯下，锦鲤 5 的牌力为 8，能赢仙鹤 7。')
    ),
    ruleLine(
      say('Plan your losses', '可以故意输一轮'),
      say('The losing card sets the next suit. Keep another of that suit for the bonus. The winner leads next.',
          '输掉的牌决定下一轮灯色。记得留一张同花色的牌，下一轮就能加分。胜者下一轮先出。')
    ),
    ruleLine(
      say('Tie one silk knot', '同花色或同点数可结绳'),
      say('Press B to borrow 2 power from a card of the same suit or rank. You keep that partner. Each side can do this once per match.',
          '选牌后按 B，可从同花色或同点数的搭档牌借 2 点。搭档仍留在手中。双方每局各有一次机会。')
    )
  ];
  const shortcuts = [
    '1–5 / ← → ' + say('Pick', '选牌'),
    'B ' + say('Knot', '结绳'),
    'Enter ' + say('Play / Next', '出牌或继续'),
    'R ' + say('Record', '回顾'),
    'Esc ' + say('Pause', '暂停'),
    'M ' + say('Sound', '声音'),
    'L ' + say('Language', '中英文')
  ];
  const example = face(5, 'koi') + face(7, 'crane');
  const tip = say('Click a card twice or drag it to the center. A new card fills its place.',
                  '点击选牌后按出牌，也可双击或拖到桌心。出牌后会自动补牌。');
  return [
    '<div class="guide">',
    '<div class="guide-cards">' + example + '</div>',
    '<ol>' + steps.join('') + '</ol></div>',
    '<div class="keys">' + shortcuts.map(text => '<span>' + text + '</span>').join('') + '</div>',
    '<p class="hint">' + tip + '</p>'
  ].join('');
}

function recordMove(round, side) {
  const play = round[side];
  const borrowed = play.witness ? ' ' + icon('knot') : '';
  const calculation = powerExpression(play, round.light) + play.power;
  const tooltip = play.witness
    ? calculation + say(' with ', ' · 搭档 ') + cardName(play.witness)
    : calculation;
  const value = '<b>' + play.power + '</b>';
  return '<span title="' + tooltip + '">' + cardName(play.card) + borrowed + ' › ' + value + '</span>';
}

function roundLine(round) {
  const tie = round.tied ? say('Reply wins a tie', '平手由后手获胜') : sideName(round.winner);
  const points = round.score.you + '–' + round.score.rival;
  return [
    '<div class="log-row">',
    '<i>' + round.round + '</i>',
    '<span>' + suitName(round.light) + '</span>',
    recordMove(round, 'you'),
    recordMove(round, 'rival'),
    '<span title="' + tie + '">' + sideName(round.winner) + ' · ' + points + '</span>',
    '</div>'
  ].join('');
}

function recordContent(match) {
  const labels = [say('Light', '灯色'), sideName('you'), sideName('rival'), say('Winner', '胜方')];
  const header = labels.map(label => '<span>' + label + '</span>').join('');
  const note = say('The first score will appear here after the opening round.', '首轮结束后，这里会显示双方出牌和比分。');
  const history = match.history.length ? match.history.map(roundLine).join('') : '<p class="hint">' + note + '</p>';
  const retry = menuItem('replay', 'redo', say('Replay this deal', '重玩这副牌'), 'text-button');
  return [
    '<div class="log-row headings"><i>#</i>' + header + '</div>',
    history,
    '<div class="code-line">' + say('Deal code', '牌局编号'),
    ' <b>' + codeFor(match) + '</b> · ' + match.deck.length + say(' cards left', ' 张余牌') + '</div>',
    matchWinner(match) && ui.screen !== 'table' ? retry : ''
  ].join('');
}

function customDealContent() {
  const help = say('Enter the eight characters from a match record to replay that shuffle.',
                   '输入牌局回顾中的八位编号，可以从头重玩同一副牌。');
  return [
    '<p class="hint" id="code-help">' + help + '</p>',
    '<form id="choose-deal">',
    '<input id="seed" pattern="[0-9A-Fa-f]{8}" maxlength="8" required',
    ' autocomplete="off" spellcheck="false" placeholder="A1B2C3D4"',
    ' aria-describedby="code-help" aria-label="' + say('Deal code', '牌局编号') + '">',
    button(say('Deal', '开始'), 'custom', 'cards'),
    '</form>'
  ].join('');
}

function pauseContent() {
  const speed = ui.reduced ? say('Reduced motion', '精简动效') : say('Full motion', '完整动效');
  return [
    '<div class="options">',
    button(say('Resume', '继续'), 'close', 'play'),
    menuItem('rules', 'book', say('How to play', '玩法说明'), 'text-button'),
    menuItem('history', 'history', say('Match record', '本局回顾'), 'text-button'),
    menuItem('exit', 'home', say('Main menu', '回到主菜单'), 'text-button'),
    '<div class="toggles">',
    soundButton(),
    languageButton(),
    '<button data-act="motion" aria-pressed="' + ui.reduced + '">' + speed + '</button>',
    '</div></div>'
  ].join('');
}

function exitContent() {
  const message = say('You will lose your progress in this match.', '当前进度和比分将被清除。');
  return [
    '<p class="hint">' + message + '</p>',
    '<div class="options">',
    button(say('Stay', '继续游戏'), 'close'),
    menuItem('title', 'home', say('Leave for menu', '退出并回到主菜单'), 'text-button'),
    '</div>'
  ].join('');
}

function overlayPanel() {
  if (!ui.modal) return '';
  const titles = {
    rules: say('How to play', '玩法说明'),
    history: say('Match record', '本局回顾'),
    deal: say('Play a deal', '指定牌局'),
    exit: say('Leave the match?', '退出本局？'),
    pause: say('Paused', '已暂停')
  };
  const contents = {
    rules: guideContent,
    history: () => recordContent(ui.match),
    deal: customDealContent,
    pause: pauseContent,
    exit: exitContent
  };
  const needsBack = ['rules', 'history'].includes(ui.modal);
  return [
    '<aside class="veil">',
    '<section class="dialog ' + ui.modal + '" role="dialog" aria-modal="true" aria-labelledby="dialog-title">',
    '<div class="dialog-tools">',
    ui.modal === 'rules' ? languageButton() : '',
    tool('close', 'close', say('Close (Esc)', '关闭 (Esc)')),
    '</div>',
    '<h2 id="dialog-title">' + titles[ui.modal] + '</h2>',
    contents[ui.modal](),
    needsBack ? button(say('Back', '返回'), 'close', 'left') : '',
    '</section></aside>'
  ].join('');
}
