// Run with the same unmodified scripts the browser loads, no install.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const src = name => readFileSync(join(__dirname, '..', 'game', 'src', name + '.js'), 'utf8');
const rules = runInNewContext(src('lantern-duel') + '\n' + src('rival') +
  '\n({dealFiveEach, dealRandom, previewPlay, playAndRefill, turnFor, passLantern, losingSuit, matchWinner, knotPartner, lanternPower, pickRivalCard, dealerView})');
const {dealFiveEach, dealRandom, previewPlay, playAndRefill, turnFor, passLantern,
  losingSuit, matchWinner, knotPartner, lanternPower, pickRivalCard, dealerView} = rules;

test('the 36 unique spirits form reproducible, shuffled deals', () => {
  const a = dealFiveEach(0);
  assert.deepStrictEqual(a, dealFiveEach(0));
  assert.notDeepStrictEqual(a.hand.you, dealFiveEach(1).hand.you);
  assert.equal(a.deck.length, 26);
  assert.equal(a.lead, 'rival');
  assert.equal(new Set([...a.hand.you, ...a.hand.rival, ...a.deck].map(c => c.suit + c.rank)).size, 36);
  assert.equal(knotPartner([{suit:'hare',rank:2},{suit:'moth',rank:2}],0), 1);
  assert.equal(knotPartner([{suit:'hare',rank:8},{suit:'hare',rank:4}],0), 1);
  assert.equal(knotPartner([{suit:'hare',rank:8},{suit:'moth',rank:1}],0), -1);
});

test('a Koi 5 beats a Crane 7 in Koi light. Crane follows and the winner leads', () => {
  const m=dealFiveEach(1);
  m.light='koi';
  m.hand.you[0]={suit:'koi',rank:5};
  m.hand.rival[0]={suit:'crane',rank:7};
  assert.throws(()=>playAndRefill(m,'you',0),/turn/);
  playAndRefill(m,'rival',0);
  assert.equal(previewPlay(m,'you',0,false).power,8);
  playAndRefill(m,'you',0);
  assert.equal(m.winner,'you');
  assert.equal(losingSuit(m),'crane');
  assert.equal(turnFor(m),null);
  assert.equal(m.score.you,1);
  assert.throws(()=>playAndRefill(m,'you',1),/turn/);
  passLantern(m);
  assert.equal(m.light,'crane');
  assert.equal(m.lead,'you');
  assert.equal(m.round,2);
  assert.throws(()=>passLantern(m),/round/);
});

test('ties go to the reply and each knot can be used once without burning its partner',()=>{
  const m=dealFiveEach(2);
  m.light='koi';
  m.hand.you[0]={suit:'koi',rank:2}; m.hand.you[1]={suit:'koi',rank:6};
  m.hand.rival[0]={suit:'crane',rank:7};
  const witness=m.hand.you[1];
  playAndRefill(m,'rival',0);
  playAndRefill(m,'you',0,true);
  assert.equal(m.trick.you.power,7);
  assert.equal(m.trick.you.witness,witness);
  assert.equal(m.hand.you[1],witness);
  assert.equal(m.winner,'you');
  assert.equal(m.knot.you,false);
  passLantern(m);
  assert.throws(()=>playAndRefill(m,'you',0,true),/knot/);
  assert.throws(()=>playAndRefill(m,'you',5),/five/);
  playAndRefill(m,'you',0);
  assert.equal(turnFor(m),'rival');
});

test('hidden cards do not affect the dealer decision',()=>{
  for (let seed=1;seed<=100;seed++){
    const m=dealFiveEach(seed);
    const a=pickRivalCard(dealerView(m),dealRandom(seed));
    m.hand.you=m.deck.splice(0,5);
    m.deck.reverse();
    const b=pickRivalCard(dealerView(m),dealRandom(seed));
    assert.deepStrictEqual(a,b);
  }
});

test('2,000 full games conserve cards and scores, stop at four, and reach both endings',()=>{
  const counts={you:0,rival:0};
  for (let seed=0;seed<2000;seed++) {
    const m=dealFiveEach(seed), random=dealRandom(seed^0x6c417076);
    const order=dealRandom(seed^0x14aa32);
    const spentKnots={you:0,rival:0};
    while (!matchWinner(m)) {
      if (m.winner) passLantern(m);
      for(const i of [0,1]){
        const side=turnFor(m);
        const choice=side==='rival'?pickRivalCard(dealerView(m),random):{index:Math.floor(order()*5),link:false};
        if(side==='you' && m.knot.you && knotPartner(m.hand.you,choice.index)!==-1) choice.link=order()>.52;
        if(choice.link) spentKnots[side]++;
        playAndRefill(m,side,choice.index,choice.link);
        assert.equal(m.hand[side].length,5);
        const play=m.trick[side];
        assert.equal(play.power,lanternPower(play.card,m.light,choice.link));
        assert.equal(Boolean(m.winner),i===1);
      }
      const all=[...m.deck,...m.hand.you,...m.hand.rival,
        ...m.history.flatMap(r=>[r.you.card,r.rival.card])];
      assert.equal(all.length,36);
      assert.equal(new Set(all.map(c=>c.suit+c.rank)).size,36);
      assert.equal(m.score.you+m.score.rival,m.round);
      assert.ok(m.round<=7);
      assert.ok(spentKnots.you<=1 && spentKnots.rival<=1);
    }
    const winner=matchWinner(m);
    counts[winner]++;
    assert.equal(m.score[winner],4);
    assert.throws(()=>passLantern(m),/round/);
  }
  assert.ok(counts.you>0 && counts.rival>0);
  console.log('Random play versus dealer',counts);
});

function recordDeal(seed, selections) {
  const match = dealFiveEach(seed);
  const choose = dealRandom(0x6c417076 ^ seed);
  const trace = [];
  for (const token of selections) {
    if (match.winner) passLantern(match);
    for (let turn = 0; turn < 2; turn++) {
      const side = turnFor(match);
      const play = side === 'rival'
        ? pickRivalCard(dealerView(match), choose)
        : { index: Number(token[0]) - 1, link: token.endsWith('B') };
      playAndRefill(match, side, play.index, play.link);
    }
    trace.push(structuredClone(match));
  }
  return trace;
}

test('the table capture is a reachable turn with both complete hands', () => {
  const game = recordDeal(0x20268f5b, ['2', '1B', '4', '3', '2']).at(-1);
  assert.equal(game.round, 5);
  assert.equal(game.light, 'koi');
  assert.equal(game.deck.length, 16);
  assert.equal(game.hand.rival.length, 5);
  assert.equal(game.trick.you.power, 8);
  assert.equal(game.trick.rival.power, 7);
  assert.deepEqual(game.score, { you: 3, rival: 2 });
  const names = game.hand.you.map(card => card.suit + card.rank);
  assert.deepEqual(names, ['hare2', 'crane3', 'koi8', 'crane6', 'moth1']);
  assert.deepEqual(game.trick.rival.card, { suit: 'crane', rank: 7 });
  assert.deepEqual(game.trick.you.card, { suit: 'koi', rank: 5 });
  assert.equal(game.history.at(-1).next, 'crane');
});

test('one choice from 3–3 decides the two recorded endings', () => {
  const firstSix = ['2', '1B', '4', '3', '2', '4'];
  const victory = recordDeal(0x20268f5b, [...firstSix, '3']);
  const defeat = recordDeal(0x20268f5b, [...firstSix, '4']);
  assert.deepEqual(victory.slice(0, 6), defeat.slice(0, 6));
  assert.deepEqual(victory[5].score, { you: 3, rival: 3 });
  const last = victory.at(-1);
  assert.equal(last.lead, 'rival');
  assert.equal(last.trick.you.power, 8);
  assert.equal(last.trick.rival.power, 8);
  assert.equal(last.history.at(-1).tied, true);
  assert.equal(matchWinner(last), 'you');
  assert.deepEqual(last.score, { you: 4, rival: 3 });
  assert.equal(defeat.at(-1).trick.you.power, 6);
  assert.equal(matchWinner(defeat.at(-1)), 'rival');
  assert.deepEqual(defeat.at(-1).score, { you: 3, rival: 4 });
});

test('previewing and cancelling a knot never changes the deal', () => {
  const deal = dealFiveEach(0x20268f5b);
  const before = structuredClone(deal);
  for (let slot = 0; slot < 5; slot++) {
    const move = previewPlay(deal, 'you', slot, false);
    assert.equal(move.witness, null);
    const link = knotPartner(deal.hand.you, slot);
    if (link !== -1) {
      const tied = previewPlay(deal, 'you', slot, true);
      assert.equal(tied.power, move.power + 2);
      assert.equal(tied.witness, deal.hand.you[link]);
    }
  }
  assert.deepEqual(structuredClone(deal), before);
});

test('bad positions and incomplete rounds are rejected atomically', () => {
  for (const badSeed of [-1, NaN, 0x100000000, 4.5, '0']) {
    assert.throws(() => dealFiveEach(badSeed), /32 bits/);
  }
  for (const seed of [0, 0xffffffff]) {
    const deal = dealFiveEach(seed);
    const first = structuredClone(deal);
    for (const invalid of [-1, 5, Infinity, '2', 0.5]) {
      assert.throws(() => playAndRefill(deal, 'rival', invalid), /five/);
    }
    assert.deepEqual(structuredClone(deal), first);
    playAndRefill(deal, 'rival', 1);
    const oneMove = structuredClone(deal);
    assert.throws(() => passLantern(deal), /round/);
    assert.throws(() => playAndRefill(deal, 'rival', 3), /turn/);
    assert.deepEqual(structuredClone(deal), oneMove);
  }
});
