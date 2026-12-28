/* node tools/ask/check.js [guide …] [lang …] : does the chat (public/ask.js) understand every example question in all 12 languages? Each question of i18n-ask.js is asked in English and in the other languages:
   the buttons in the answer (which Pokémon, trainer, deck …) have to be the same. Also some typos and short forms. Last line OK or how many problems. Needs Playwright; about a minute */
const {chromium} = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), P = path.join(__dirname, '../../public');
const LS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], arg = process.argv.slice(2), TY = {html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml'};
/* guide: page, language key, the questions with what to fill in (kind:id or name in English) */
const A = 'mon:Garchomp', B = 'mon:Gengar', J = {
  bb2: ['bb2/', 'b2:lang', [['qBeat', 'boss:Cynthia'], ['qBeat', 'boss:Rival'], ['qBeat', A], ['qWhere', A], ['qSet', A], ['qEvo', 'mon:Gible'], ['qWeak', B], ['qVs', A, B], ['qFast', A, B], ['qHit', A, B], ['qCatch'], ['qTeam'], ['qNext'], ['qWhat', 'move:Earthquake'], ['qWhat', 'ab:Intimidate'], ['qWhere', 'item:Leftovers']]],
  main: ['main/play/?g=platinum', 'mg:lang', [['qBeat', 'boss:Cynthia'], ['qBeat', A], ['qWhere', 'mon:Gible'], ['qSet', A], ['qEvo', 'mon:Gible'], ['qCatch'], ['qNext'], ['qVs', A, B]]],
  champ: ['champions/', 'ch:lang', [['qBeat', A], ['qSet', A], ['qWeak', A], ['qPart', A], ['qPop', A], ['qVs', A, B], ['qFast', A, B], ['qHit', A, B], ['qRise'], ['qBest'], ['qTeam'], ['qWhat', 'move:Protect'], ['qWhat', 'ab:Intimidate'], ['qRank', A]]],
  go: ['go/', 'go:lang', [['qBeat', 'mon:Mewtwo'], ['qRank', 'mon:Azumarill'], ['qSet', A], ['qRaid'], ['qPow'], ['qTeam'], ['qBest'], ['qVs', A, B]]],
  real: ['tcg/#real/start', 'tcg:lang', [['qDeck'], ['qMine'], ['qPack', 'card:Dragapult ex'], ['qRank', 'card:Dragapult ex'], ['qBeat', 'deck:'], ['qWhat', 'card:Iono']]],
  pocket: ['tcg/#pocket/start', 'tcg:lang', [['qDeck'], ['qMine'], ['qPack', 'card:Mewtwo ex'], ['qRank', 'card:Mewtwo ex'], ['qBeat', 'deck:']]]
}, /* questions put in other words: [language, question, which example it has to be answered like, what to fill in] */
EX = {
  bb2: [['en', 'how do i beat cyntia', 'qBeat', 'boss:Cynthia'], ['en', 'cynthia team', 'qBeat', 'boss:Cynthia'], ['en', 'garchmp set', 'qSet', A], ['en', 'what level does gible evolve', 'qEvo', 'mon:Gible'], ['en', 'who is faster gengar or garchomp', 'qFast', B, A], ['en', 'what beats garchomp', 'qBeat', A], ['en', 'how can i get gible', 'qWhere', 'mon:Gible'], ['en', 'my team is weak, why', 'qTeam'],
    ['de', 'Welche Pokémon sind gut gegen Knakrack', 'qBeat', A], ['de', 'knakrack schwäche', 'qWeak', A], ['de', 'Wo fängt man Kaumalat', 'qWhere', 'mon:Gible'], ['de', 'wann entwickelt sich kaumalat', 'qEvo', 'mon:Gible'], ['de', 'cynthia besiegen', 'qBeat', 'boss:Cynthia'], ['de', 'welche attacken für knakrack', 'qSet', A], ['de', 'was kommt als nächstes', 'qNext'],
    ['fr', 'où attraper Griknot', 'qWhere', 'mon:Gible'], ['fr', 'évolution de Griknot', 'qEvo', 'mon:Gible'], ['fr', 'vaincre Cynthia', 'qBeat', 'boss:Cynthia'], ['es', 'cómo derroto a Cintia', 'qBeat', 'boss:Cynthia'], ['es', 'donde atrapar a Gible', 'qWhere', 'mon:Gible'], ['it', 'come sconfiggere Camilla', 'qBeat', 'boss:Cynthia'], ['it', 'dove catturare Gible', 'qWhere', 'mon:Gible'], ['pt', 'como derrotar a Cynthia', 'qBeat', 'boss:Cynthia'], ['pt', 'onde pegar Gible', 'qWhere', 'mon:Gible'], ['fil', 'saan mahuhuli si Gible', 'qWhere', 'mon:Gible'],
    ['ja', 'シロナの倒し方', 'qBeat', 'boss:Cynthia'], ['ja', 'フカマルはどこで捕まえる', 'qWhere', 'mon:Gible'], ['ja', 'ガブリアスのたおしかた', 'qBeat', A], ['ko', '난천 공략', 'qBeat', 'boss:Cynthia'], ['ko', '딥상어동 위치', 'qWhere', 'mon:Gible'], ['ko', '한카리아스 진화 전', 'qEvo', A], ['zh', '竹兰怎么打', 'qBeat', 'boss:Cynthia'], ['zh', '圆陆鲨在哪抓', 'qWhere', 'mon:Gible'], ['zh-TW', '竹蘭怎麼打', 'qBeat', 'boss:Cynthia']],
  champ: [['en', 'garchomp counters', 'qBeat', A], ['en', 'best team', 'qBest'], ['en', 'garchomp vs gengar', 'qVs', A, B], ['de', 'was kontert knakrack', 'qBeat', A], ['de', 'bestes team', 'qBest'], ['de', 'partner für knakrack', 'qPart', A], ['es', 'mejor equipo', 'qBest'], ['fr', 'meilleure équipe', 'qBest'], ['ja', '最強チーム', 'qBest'], ['ja', 'ガブリアス対策', 'qBeat', A], ['ko', '한카리아스 카운터', 'qBeat', A], ['zh', '烈咬陆鲨怎么克制', 'qBeat', A]],
  go: [['en', 'mewtwo raid counters', 'qBeat', 'mon:Mewtwo'], ['en', 'current raids', 'qRaid'], ['en', 'who should i invest stardust in', 'qPow'], ['de', 'mewtu konter', 'qBeat', 'mon:Mewtwo'], ['de', 'aktuelle raids', 'qRaid'], ['de', 'mewtu raid', 'qBeat', 'mon:Mewtwo'], ['ja', 'ミュウツー対策', 'qBeat', 'mon:Mewtwo']],
  real: [['en', 'best deck', 'qDeck'], ['en', 'what deck should i play', 'qDeck'], ['en', 'where do i get iono', 'qPack', 'card:Iono'], ['de', 'bestes deck', 'qDeck'], ['de', 'wo bekomme ich iono', 'qPack', 'card:Iono'], ['ja', '最強デッキ', 'qDeck'], ['ko', '최강 덱', 'qDeck'], ['zh', '最强卡组', 'qDeck']],
  pocket: [['en', 'best deck', 'qDeck'], ['en', 'mewtwo ex pack', 'qPack', 'card:Mewtwo ex'], ['de', 'bestes deck', 'qDeck'], ['es', 'mejor baraja', 'qDeck']]
};
const srv = http.createServer((q, r) => { let f = path.join(P, decodeURIComponent(q.url.split(/[?#]/)[0])); try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); r.writeHead(200, {'content-type': TY[f.split('.').pop()] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); } catch (e) { r.writeHead(404); r.end(); } });
srv.listen(0, async () => {
  const port = srv.address().port, b = await chromium.launch(), gs = Object.keys(J).filter(g => !arg.some(x => J[x]) || arg.includes(g)), ls = LS.filter(l => l === 'en' || !arg.some(x => LS.includes(x)) || arg.includes(l)); let bad = 0, n = 0; const say = (...a) => { bad++; console.log(...a); };
  await Promise.all(gs.map(async g => {
    const [url, key, Q] = J[g], ref = {}; const c = await b.newContext({viewport: {width: 360, height: 740}}), p = await c.newPage(); p.on('pageerror', e => say(g, 'error:', e.message)); await p.route(u => !u.hostname.includes('localhost') && /\.(png|gif|webp|ogg|mp3)$/.test(u.pathname), r => r.abort());
    for (const l of ls) {
      await p.goto(`http://localhost:${port}/lang.js`); await p.evaluate(([k, l]) => { localStorage.clear(); localStorage.setItem(k, JSON.stringify(l)); }, [key, l]); await p.goto(`http://localhost:${port}/` + url); await p.waitForSelector('.askb', {timeout: 90000}); await p.waitForTimeout(500);
      const r = await p.evaluate(async ([Q, X]) => {
        const T = [...document.querySelectorAll('script')].length && window.ASK, o = [], names = await T._ents(); const nm = s => { if (!s) return; const [k, id] = [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)]; return (names.find(e => e[0] === k && (!id || e[2][0] === id)) || [])[3]; };
        const sig = h => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('.askm button,.askm a,.askg>*')].map(x => x.dataset.askdo || x.dataset.c || x.dataset.k || x.dataset.ttload || x.getAttribute('href')).join(' '); };
        for (const [k, a, b] of Q) { T._forget(); const s = T.t(k, nm(a), nm(b)), h = await T.reply(s); o.push([k + ' ' + (a || ''), s, sig(h), !h.includes(T.t('none')) && (h.includes(T.t('no')) || h.includes(T.t('noC'))) ? 1 : 0]); }
        const ch = []; for (const s of T._chips()) { T._forget(); const h = await T.reply(s); if (h.includes(T.t('no')) || h.includes(T.t('noC'))) ch.push(s); }
        const ex = []; for (const [s, k, a, b] of X) { T._forget(); const x = sig(await T.reply(s)); T._forget(); const y = sig(await T.reply(T.t(k, nm(a), nm(b)))); if (x !== y) ex.push(s + ': ' + x + ' / ' + y); }
        return {o, ch, ex};
      }, [Q, (EX[g] || []).filter(x => x[0] === l).map(x => x.slice(1))]);
      for (const [k, s, z, no] of r.o) { n++; if (no) say(g, l, 'not understood:', s); else if (l === 'en') ref[k] = z; else if (ref[k] !== z) say(g, l, s, '\n   ', z.slice(0, 200), '\n   en:', (ref[k] || '').slice(0, 200)); } r.ch.forEach(s => say(g, l, 'example not understood:', s)); r.ex.forEach(s => say(g, l, s));
    } await c.close();
  })); await b.close(); srv.close(); console.log(n + ' questions'); console.log(bad ? bad + ' problems' : 'OK');
});
