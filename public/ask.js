/* The chat with the engine, shared by every guide: "How do I beat Cynthia?". No AI and nothing sent anywhere: it finds the names in the question (every language, small typos allowed) and a few key words,
   then the guide's own answer file (bb2/engine/ask.js, champions/ask-champ.js, go/go-ask.js, tcg/tcg-ask.js) puts the answer together from the engine. Not understood = it says so and shows what works. Texts: i18n-ask.js
   In a battle (window.ASKB, set by bb2/sim.js, go/go-battle.js and tcg/tcg-play.js) the 💬 there opens it with questions about this very moment, after it (window.ASKE, same files) with questions about the whole battle: "Where did I lose it?". 🎤 = the browser's own speech input, only where it has one; 🔈 = the device's own voice reads the answers (off until the reader switches it on).
   A reviewed Showdown replay (Champions) hands over the same data as a finished battle: window.ASKR */
window.ASK = (() => {
  'use strict';
  const LS12 = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'], CJK = '\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7a3', isC = new RegExp('[' + CJK + ']');
  const E = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let BM = 0, blog = [], C = null, IX = null, IXK = '', AL = null, log = [], last = null, el = null, n0 = 0;
  const t = (k, ...a) => { const s = (window.ASKT[k] || [])[Math.max(0, LS12.indexOf(C ? C.lang() : 'en'))] || k, x = (C && C.lang() === 'fr' ? s.replace(/ (?=[?!:;»])|(?<=«) /g, '\u00a0') : s).replace(/\{(\d)\}/g, (_, i) => a[i] ?? ''); return C && C.lang() === 'ko' && a.length && window.LX && LX.ko ? LX.ko(x) : x; };
  /* small letters, no accents, katakana, no signs */
  const nz = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 96)).replace(/['’`´.]/g, '').replace(/♀/g, ' f').replace(/♂/g, ' m').replace(new RegExp('[^a-z0-9' + CJK + ']', 'g'), ' ').replace(new RegExp('([a-z0-9])(?=[' + CJK + '])|([' + CJK + '])(?=[a-z0-9])', 'g'), '$1$2 ').replace(/\s+/g, ' ').trim(), key = s => nz(s).replace(/ /g, '');
  /* key words of all languages at once: a word that ends in ! only counts as a whole word, others as the start of one */
  const W = {
    beat: ['beat defeat win! against! counter fight! kill besieg schlag schlaeg gewinn konter gegen! battre battr vainc contre! gagn vencer venc venz derrot gana! ganar gano! contra! batt! batto! battere sconfi vince! vincere contro! bater! tatalunin talunin matalo talo! laban! versus vs!', 'カテ|カウンタ|勝|倒|対策|이기|이겨|이길|상대|카운터|击败|打败|打敗|擊敗|克制|赢|贏|对付|對付|怎么打|怎麼打'],
    where: ['where! wo! woher! donde! dove! onde! saan! location fundort ubicacion', 'ドコ|어디|哪里|哪裡|在哪|出現スル'],
    catch: ['catch find! finde! fang! fange! fangen! get! gets! obtain encounter spawn trouv captur attrap obten encontr atrap consig conseg trov cattur catt! apanh mahuli huhuli makukuha makikita hanap', '捕マ|ツカマ|入手|手ニ入|얻|잡을까|잡아|잡지|잡을|抓|捕|获得|獲得|取得'],
    evolve: ['evolv evolu evoluc entwick evolv', '進化|진화|进化'],
    speed: ['fast! faster! fastest! speed outspeed schnell initiativ vitess rapid veloc mabilis bilis', '速|スバヤ|빠르|빨라|빠른|스피드|스핏|快'],
    dmg: ['damage dmg! hit! hits! schaden degat dano! danos! danni! danno! pinsala ohko', 'ダメージ|데미지|대미지|피해|伤害|傷害'],
    set: ['set! sets! moveset move! moves! build! attacks! attack! attacke nature! item! items! ability! abilities! evs! wesen! faehigkeit fahigkeit attaque capacit talent! objet movimient ataque naturaleza habilidad objeto! moss! mosse! mossa! natura! abilita strument golpe', 'ワザ|技|性格|特性|持チ物|型|기술|성격|특성|세팅|招式|配招'],
    weak: ['weak schwach schwaech resist type! types! typ! typen! faibl debil debol fraco fraca fraque kahinaan mahina immun', '弱点|苦手|相性|タイプ|약점|타입|상성|弱點|属性|屬性|怕'],
    best: ['best! beste! bestes! besten! good! gut! gute! gutes! stark! strong top! meilleur bon! bonne! mejor! mejores! bueno! buena! fuerte miglior buon forte! melhor bom! boa! pinaka maganda malakas', 'オススメ|最強|強イ|イチバン|一番|추천|좋은|좋아|최강|제일|最好|最强|强|強|推荐|推薦'],
    team: ['team! teams! equipe equipo squadra time! koponan equipa', 'パーティ|チーム|팀|파티|队伍|隊伍|我的队|我的隊'],
    next: ['next! now! nachst naechst jetzt gerade! prochain ensuite! maintenant moment! siguiente proxim ahora! prossim adesso! agora! susunod ngayon', '次|今|다음|지금|요즘|下一|接下|现在|現在|正在'],
    cap: ['level! limit! cap! niveau! nivel! livello! levelcap', 'レベル|레벨|等级|等級'],
    lead: ['lead! leads! anfang zuerst premier! primer! primo! primeiro! start!', '先発|先頭|선봉|선발|首发|首發'],
    pop: ['popular usage! used! beliebt haufig haeufig gespielt populair popolar frequen kasikat sikat', '人気|使用率|인기|사용률|热门|熱門'],
    part: ['partner parten pair! pairs! together! passt! passen! coequip companer compagn parceir combin bagay! fit! fits! teammate', '組ム|組ン|相方|파트너|搭档|搭檔|搭配'],
    mono: ['mono! monotype monotyp monotipo monotyping one~type! single~type! only~one~type! ein~typ! einem~typ! nur~ein~typ! nur~einem~typ! solo~tipo! seul~type! un~seul~type! un~solo~tipo! um~so~tipo!', 'タイプ統一|統一パ|単タイプ|1タイプ|모노|단일 타입|单属性|單屬性|单系|單系'],
    rise: ['rising! trend rise! kommen! montent! monte! subiendo crescita alta! umaangat falling', '上ガッテ|뜨는|상승|上升|急上昇'],
    what: ['what! was! que! quoi! cosa! che! ano! effect does! macht! hace! faz! fait! fa! ginagawa how! explain', '効果|何|뭐|무엇|효과|什么|什麼|效果'],
    deck: ['deck! decks! baraja mazzo! mazzi! baralho', 'デッキ|덱|卡组|牌組|牌组|卡組'],
    pack: ['pack! packs! booster sobre! sobres! busta! buste! pacote pull! pulls! rate!', 'パック|팩|卡包|补充包'],
    raid: ['raid incursion reide', 'レイド|레이드|团体战|團體戰|团战'],
    power: ['power! stardust starker staerker mach renforc mejoro mejorar potenz fortal invest', '強化|강화|强化|星星沙子|星の砂'],
    surv: ['surviv survecu survivr sopravviv sobreviv uberleb ueberleb safe! danger! dangerous! dangereu schafft! gefahr! gefahrlich gefaehrlich peligr pericol perigo makakaligtas makakalampas delikado ligtas!', '生キ残|突破|危ナ|危険|살아남|버틸|위험|安全|撑过|撐過|活下|危险|危險|能过|能過'],
    mine: ['my! mein mes! mon! ma! mi! mis! mie! mia! mio! meu! meus! minha minhas! ko!', '自分|私ノ|내|我的|用我'],
    rate: ['good! gut! bon! bueno! forte! bom! maganda strong rank', '強イ|좋아|강해|强|強|排名|順位|순위'],
    thx: ['thanks! thank! thx! ty! danke! merci! gracias! grazie! obrigado! obrigada! salamat!', 'アリガト|고마|감사|谢谢|謝謝']
  }, KW = {};
  for (const k in W) KW[k] = new RegExp('(?:^| )(?:' + W[k][0].split(' ').map(x => x.endsWith('!') ? x.slice(0, -1) + '(?= |$)' : x).join('|').replace(/~/g, ' ') + ')|' + W[k][1].split('|').map(x => nz(x)).join('|'));
  /* ordinary words: never a typo of a name, and a name that is also such a word (Rest, Will, Red …) only counts if nothing better is there */
  const STOP = new Set(('a an the is are was were do does did can could should would will i me my you your it its of to in on at for with from by and or not no yes who whom whose what which when where why how much many more most this that these those there here please tell show give want need use using used make makes take first last second third there best good better great strong strongest easy hard way time right left some any all one two three red blue gold rest route routes strecke weg ruta rutas percorso rota rotas caminho camino may protect counter return wish charm present cut fly strength attack attacks defense battle fight trainer gym leader about than then also just only have has had am im ive lets let us we they them he she his her against versus next now soon early late early level place route town city cave game guide pokemon ' +
    'der die das den dem des ein eine einen einem einer eines ist sind war bin bist kann konnte soll sollte muss ich mich mir mein meine meinen meinem du dich dir dein wie wer wen wem was wo woher wann warum welche welcher welches welchen und oder nicht nein ja mit von zu zum zur bei auf in im am an fur fuer gegen gibt es gut gute gutes guten beste bestes besten stark stärkste schnell schneller am meisten bitte zeig sag mal noch auch nur schon jetzt nachstes nachsten nachster grosser kampf team wird hat habe haben fange finde passen passt macht macht viel wenig eher ' +
    'le la les un une des du de et ou est sont suis es a au aux ce cet cette ces mon ma mes ton ta tes son sa ses je tu il elle on nous vous ils elles que qui quoi quel quelle quels quelles comment pourquoi quand combien dois dois puis peut peux avec pour dans sur par pas plus moins tres bon bonne meilleur meilleure moment grand combat point faible faiblesses equipe fait donne moi ' +
    'el los las una unos unas del al y o es son soy eres esta este esto estos estas mi mis tu tus su sus yo me te se le les lo que quien quienes cual cuales como donde cuando porque cuanto cuanta con para por en sobre no si mas menos muy bueno buena mejor mejores ahora proximo gran combate debilidad debilidades tiene tengo puedo pongo hace hacen sale van ' +
    'il lo gli uno dei delle della dello degli nel nella e sono sei questo questa questi quali quale chi che cosa come dove quando perche quanto quanti con per tra fra non piu meno molto buono adesso prossima prossimo grande lotta debolezze punto debole squadra trovo do fa ha ho posso mia mie miei ' +
    'os as um uma uns umas do da dos das no na nos nas ao aos e ou sou esta estao este esse isso meu minha meus minhas seu sua eu voce ele ela que quem qual quais como onde quando porque quanto com para por em nao sim mais menos muito bom boa melhor agora proxima proximo batalha fraquezas ponto fraco equipe encontro dou causa vem combinam faz faco tem tenho posso ' +
    'ang ng mga sa si ni kay ay na at o ako ko mo ka ikaw niya siya sino ano saan paano kailan bakit alin aling anong sinong saang ba po pa rin din lang may meron wala para magandang maganda gaano kalaking kasikat nagagawa makukuha makikita mananalo mabilis mas kahinaan susunod kong malaking laban ngayon bagay gagawin mabubuo').split(/\s+/).map(nz));
  const osa = (a, b, mx) => { const n = a.length, m = b.length; if (Math.abs(n - m) > mx) return 9; let p2 = null, p = Array.from({length: m + 1}, (_, j) => j); for (let i = 1; i <= n; i++) { const c = [i]; let lo = i; for (let j = 1; j <= m; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c.push(v); if (v < lo) lo = v; } if (lo > mx) return 9; p2 = p; p = c; } return p[m]; };
  /* every name the guide knows: {a: latin name -> hits, c: Asian names, longest first}. ents() gives [kind, id, names, name to show, English base name of a Pokémon] */
  async function index() {
    const k = C.lang() + (C.key ? C.key() : ''); if (IX && IXK === k) return IX;
    if (!AL && window.NAMES) AL = await fetch(NAMES.url).then(r => r.json()).catch(() => null);
    const a = new Map(), c = new Map(); for (const [kind, id, names, show, base] of C.ents()) { const h = {k: kind, id, n: show || names[0]}, al = base && AL && AL[base] ? AL[base].split('|') : []; for (const x of new Set([...names, ...al].filter(Boolean).map(key))) { if (!x) continue; const M = isC.test(x) ? c : a; if (M === c && x.length < 2) continue; const L = M.get(x); if (!L) M.set(x, [h]); else if (!L.some(y => y.k === kind)) L.push(h); } }
    IXK = k; return IX = {a, c: [...c].sort((x, y) => y[0].length - x[0].length), l: [...a.keys()].filter(x => x.length > 4)};
  }
  /* ---------- questions about a running battle ---------- */
  const WB = {
    why: ['why wieso warum weshalb pourquoi por~que! porque! perche! bakit what~if was~wenn what~happens~if was~passiert~wenn et~si! y~si! que~se~passe que~pasa~si cosa~succede e~se! acontece~se paano~kung', 'ナゼ|ドウシテ|ナンデ|モシ|왜|만약|如果|为什|為什|为何|為何|怎么不|怎麼不'],
    sw: ['switch swap retreat stay! wechsel tausch auswechs zuruckzieh zuruckziehen drinbleib chang retrait recul cambi retir sostitu ritir troc substit recuar palit magpalit pagpalit lumipat umatras', '交代|交換|入レ替|引ッ込|ニゲル|교체|교대|바꿔|바꿀|바꾸|후퇴|换人|換人|替换|替換|交换|撤退'],
    first: ['first! faster fastest outspeed quicker zuerst schneller erster premier! rapide primero! antes! rapido primo! veloce prima! primeiro! unang mauuna mauna una! mabilis', '先ニ|先手|速|ハヤイ|スバヤ|먼저|선공|빠르|빨라|빠른|更快|速度|先出手|先动|先動'],
    foe: ['they! them! enemy opponent foe! danger! dangerous survive faint die! dead! gegner uberleb besiegt gefahr gefahrlich adversaire ladversaire lennemi danger survi rival! enemigo peligr sobrev debilit avversari lavversari nemico pericol soprav adversari inimigo perig sobreviv kalaban panganib delikado matatalo makakaligtas mabubuhay', '相手|敵|倒サレ|危険|アブナ|瀕死|상대|기절|위험|쓰러|对手|對手|对方|對方|危险|危險|敌|敵|倒下'],
    end: ['end! finish! beenden beende terminer finir acabar terminar finire terminare passare encerrar tapusin', '終ワ|番ヲ終|끝|종료|마치|结束|結束'],
    shield: ['shield schild schutzschild bouclier escudo scudo kalasag', 'シールド|방어막|실드|护盾|護盾|防护'],
    act: ['should~i! best~move! hint! tip! soll~ich was~jetzt dois~je! faire! hago! hacer! debo! devo~fare devo! fazer! faco! dapat gagawin', 'ドウスレバ|ドウスル|オススメ|何ヲ|어떻게|뭘|뭐 해|怎么办|怎麼辦|该做|該做|该怎|該怎|做什么|做什麼|提示'],
    win: ['chance! chances! winning! gewinn gagn ganar! ganando vinc venc mananalo panalo', '勝|이길|이기|승률|赢|贏|胜率|勝率|机会|機會']
  }, KB = {};
  /* ... and about a finished one */
  const WE = {
    lost: ['lose lost losing turning~point go~wrong went~wrong closest close! verlor verlier knackpunkt knapp perd tournant serre! clave! ajustado perso! persa! perdut perder svolta bilico apertado renhido decisiv natalo dikit pinakadikit', '負ケ|危ナカッタ|分カレ目|졌|패배|아슬|승부처|输|輸|什么时候|什麼時候|转折|轉折'],
    err: ['mistake mistakes error wrong! fehler falsch erreur erro! erros! errore errori mali! pagkakamali', 'ミス|間違|실수|잘못|失误|失誤|错|錯'],
    luck: ['luck unluck pech! gluck malchance suerte azar! sfortun fortun sorte! malas! suwerte', '運|운이|운 때문|불운|행운|运气|運氣'],
    nxt: ['next~time better~next improve chang learn nachstes~mal verbesser andern! lernen! prochain amelior proxima~vez mejorar prossima miglior~la migliorar melhorar susunod pagbutihin', '次|改善|다음|고쳐|개선|下次|改进|改進'],
    mvp: ['best~pokemon mvp! bestes~pokemon starkstes~pokemon meilleur~pokemon mejor~pokemon miglior~pokemon melhor~pokemon pinakamagaling', '活躍|잘한|表现|表現'],
    foe: ['opponent opposing enemy foe! they! threat gegner advers ladvers dadvers ennem lennem rival enemig avversari nemico inimigo adversari kalaban', '相手|敵|상대|对手|對手|对方|對方|威胁|威脅'],
    chance: ['chance win~chance siegchance probab hipotese tsansa', '勝率|승률|胜率']
  }, KE = {};
  const KWR = W => new RegExp('(?:^| )(?:' + W[0].split(' ').map(x => { x = x.replace(/~/g, ' '); return x.endsWith('!') ? x.slice(0, -1) + '(?= |$)' : x; }).join('|') + ')|' + W[1].split('|').map(x => nz(x)).join('|'));
  for (const k in WE) KE[k] = KWR(WE[k]);
  for (const k in WB) KB[k] = KWR(WB[k]);
  /* which of these does the question name? L: [[names …], value]; small typos allowed, longest name first. -> {L: [value …], k: key words of the rest} */
  function near(raw, L) {
    const n = nz(raw), T = n.split(' ').filter(Boolean), F = [];
    for (const [N, v] of L) { let b = null; for (const x of new Set(N.filter(Boolean).map(nz))) { if (!x) continue; if (isC.test(x)) { const c = n.replace(/ /g, ''), y = x.replace(/ /g, ''), i = y.length > 1 ? c.indexOf(y) : -1; if (i >= 0 && (!b || y.length > b.len)) b = {v, c: 1, at: i, to: i + y.length, len: y.length, d: 0, w: y}; continue; }
      const W2 = x.split(' ').length, k = x.replace(/ /g, ''), mx = k.length > 7 ? 2 : k.length > 4 ? 1 : 0; for (let m = Math.max(1, W2 - 1); m <= W2 + 1; m++) for (let i = 0; i + m <= T.length; i++) { const P = T.slice(i, i + m), w = P.join(''); if (isC.test(w)) continue; const d = w === k ? 0 : mx && w[0] === k[0] && !P.some(y => STOP.has(y)) ? osa(w, k, mx) : 9; if (d <= mx && (!b || d < b.d)) b = {v, at: i, to: i + m, len: k.length, d}; } }
      if (b) F.push(b); }
    const K = F.filter(x => !F.some(y => y !== x && !!y.c === !!x.c && y.at <= x.at && y.to >= x.to && (y.len > x.len && y.d <= x.d || y.d < x.d))).sort((a, b) => a.at - b.at || a.d - b.d); let rest = T.filter((_, i) => !K.some(x => !x.c && i >= x.at && i < x.to)).join(' '); if (isC.test(rest)) { rest = rest.replace(new RegExp('([' + CJK + ']) | (?=[' + CJK + '])', 'g'), '$1'); for (const x of K) if (x.c) rest = rest.replace(x.w, ' '); }
    rest = ' ' + rest + ' '; return {L: K.map(x => x.v), k: Object.fromEntries(Object.keys(KB).map(k => [k, KB[k].test(rest)])), r: rest};
  }
  const BT = () => { const x = window.ASKB; return x && x.on() ? x : null; };
  /* the choices next to each other: [[name, share, extra text]], me: the one asked about */
  const bars = (L, me) => `<ul class="askr">${L.map(([n, w, x], i) => `<li${i === me ? ' class="on"' : ''}><span>${n}${x ? ` <small>${x}</small>` : ''}</span><i style="--w:${Math.round(w * 100)}%"></i><b>${Math.round(w * 100)}%</b></li>`).join('')}</ul>`;
  /* how the choice o does next to the best one b (win chances 0-1): the first line of the answer */
  const cap1 = s => s.replace(/^\p{Ll}/u, c => c.toUpperCase()), verdict = (o, b, same, wo, wb) => `<p><b>${same ? '✅ ' + E(cap1(t('bYes', o))) : wb < .015 ? '😬 ' + E(t('bLost')) : wo > .985 && wb > .985 ? '👍 ' + E(t('bAll', o, b)) : wb - wo <= .045 ? '👍 ' + E(cap1(t('bSame', o, b))) : wb - wo <= .15 ? '🤏 ' + E(cap1(t('bLess', o, b))) : '❌ ' + E(cap1(t('bBad', o, b)))}</b></p>`;
  /* ---------- questions about a finished battle ----------
     The guide hands over what it knows (ASKE.D()): won (null = draw), T turns (0: no turns in this game), C the win chance after each turn [{t, p}], L the costliest choices [{t, h}], ev(t) what happened, own(t) your choices of that turn
     tested against the best one [{mon, pick, best, pp, bp, same}], what(v, t) "what if", nm names for the question, luck {d, h}, mvp, foe, mon(v), tips, go(t) a button, prep() anything still missing, wait: not ready */
  const E0 = () => { const x = window.ASKE; return x && x.on() ? x : null; }, ET = () => { if (BM !== 3) return E0(); const x = window.ASKR; return x && x.on() ? x : null; }, pc = p => { const v = Math.round(Math.max(0, Math.min(1, p)) * 100); return (C.lang() === 'fr' || C.lang() === 'de' || C.lang() === 'es' ? v + '\u00a0%' : v + '%'); }, P_ = x => x ? `<p>${x}</p>` : '', PB = x => `<p><b>${E(x)}</b></p>`;
  function kindE(raw, L) {
    const N = near(raw, L), k = Object.fromEntries(Object.keys(KE).map(x => [x, KE[x].test(N.r)])), m = N.r.match(/(?:^|\D)(\d{1,3})(?!\d)/), n = m ? +m[1] : null, v = N.L[0];
    const kind = v && (N.k.why || n != null && !k.lost) ? 'if' : n != null ? 'turn' : k.luck ? 'luck' : k.nxt ? 'nxt' : k.err ? 'err' : k.foe && !v ? 'foe' : k.lost || k.chance ? 'lost' : k.mvp ? 'mvp' : v ? 'name' : N.k.why ? 'why' : N.k.win ? 'lost' : N.k.foe ? 'foe' : '';
    return {kind, n, v, k: N.k};
  }
  /* your choice next to the best one of that moment */
  const past = (x, me) => { const w = x.bp - x.pp, a = E(x.pick), b = E(x.best); return (x.mon ? `<p class="mu sm">${E(x.mon)}</p>` : '') + `<p><b>${x.bp < .015 ? '😬 ' + E(t('bLost')) : x.same || w <= 0 ? '✅ ' + cap1(t('eGood', a)) : w <= .045 ? '👍 ' + cap1(t('eNear', a, b)) : w <= .15 ? '🤏 ' + cap1(t('eLess', a, b)) : '❌ ' + cap1(t('eBad', a, b))}</b></p>` + (x.L && x.L.length > 1 ? bars(x.L.map(o => [E(o[0]), o[1]]), x.L.findIndex(o => o[0] === x.pick)) : ''); };
  const evH = (D, n, w) => { const L = D.ev && D.T ? D.ev(n, w) : []; return L.length ? `<p class="mu sm">${E(t('eHap', n))}</p><ul>${L.slice(0, 9).map(x => `<li>${x}</li>`).join('')}</ul>` : ''; }, errH = L => `<p class="mu sm">${E(t('eErr'))}</p><ul>${L.map(x => `<li>${x.h}</li>`).join('')}</ul>`, goH = (D, n) => { const b = [D.go && n ? D.go(n) : '', D.go0 ? D.go0() : ''].filter(Boolean); return b.length ? `<div class="askg">${b.join('')}</div>` : ''; };
  async function lostH(D) {
    if (D.prep) await D.prep(); const A = D.C || [], In = A.slice(0, -1), L = D.L || []; let h = '';
    if (D.won) {
      if (!In.length) return PB('👍 ' + t('eNoEr')) + goH(D); const m = In.reduce((a, x) => x.p < a.p ? x : a); if (m.p >= .6) return PB('👍 ' + t('eNever', pc(m.p))) + (L.length ? errH(L.slice(0, 1)) : '') + goH(D);
      return PB('😅 ' + (D.T && m.t ? t('eLow', m.t, pc(m.p)) : t('eLowG', pc(m.p)))) + P_(m.x ? E(m.x) : '') + (D.T && m.t ? evH(D, m.t) : '') + (L.length ? errH(L.slice(0, 1)) : '') + goH(D);
    }
    let at = 0; const top = In.length ? Math.max(...In.map(x => x.p)) : null;
    if (top != null && top < .35) h = PB('⚖️ ' + t('eBeh', pc(top)));
    else if (A.length > 1) {
      let b = null; for (let i = 1; i < A.length; i++) { const d = A[i - 1].p - A[i].p; if (!b || d > b.d + .001) b = {d, a: A[i - 1], b: A[i]}; } at = b.b.t;
      h = PB('📉 ' + (D.T ? t('eDrop', at, pc(b.a.p), pc(b.b.p)) : t('eTurnP', pc(b.a.p), pc(b.b.p)))) + P_(b.b.x ? E(b.b.x) : '') + (D.T ? evH(D, at, 1) : ''); const O = D.T && D.own ? await D.own(at) : []; h += O.map(x => past(x)).join('');
    }
    const R = L.filter(x => !at || x.t !== at).slice(0, h ? 1 : 3); h += R.length ? errH(R) : h && L.length ? '' : PB((h ? '' : '👍 ') + t('eNoEr')); if (D.luck && D.luck.d < 0) h += P_('🎲 ' + E(t('eLkB'))); return h + goH(D, at || R[0] && R[0].t || 0);
  }
  /* html, or null: not about this battle */
  async function fin(q, Y) {
    let D = Y.D(); const K = kindE(q.raw, D ? D.nm : []), G = q.k, n = K.n; if (!D) return null; if (!K.kind || K.kind === 'why' && q.spans.length) return null;
    if (K.kind === 'name' && (G.beat || G.where || G.catch || G.evolve || G.set || G.weak || G.what && !K.v.mon || G.speed || G.part || G.pop || G.pack) || q.spans.some(s => s.hits.some(h => !['move', 'ab', 'item'].includes(h.k))) && !q.prev && !K.v && n == null && !K.k.why) return null;
    if (K.kind === 'name' && !D.mon) K.kind = 'if';
    /* the review is still running: the answer comes when it is done */
    if (!['turn', 'mvp', 'luck'].includes(K.kind)) for (const T0 = Date.now(); D && D.wait && el && !el.hidden && Date.now() - T0 < 60000;) { await new Promise(r => setTimeout(r, 400)); D = Y.on() ? Y.D() : null; } if (!D) return P_(E(t('none')));
    if (D.wait && !['turn', 'mvp', 'luck'].includes(K.kind)) return P_('⏳ ' + E(t('eWait')));
    if (K.kind === 'if') {
      if (D.T && n != null && (n < 1 || n > D.T)) return PB(t('eTurns', D.T)); const x = D.what ? await D.what(K.v, D.T ? n : null) : null; if (!x) return PB(t('eNotA', K.v.n)); if (x.not) return PB('⛔ ' + t('eNot', K.v.n, x.t)) + (x.own || []).map(y => past(y)).join('') + goH(D);
      if (x.used) return (D.T ? PB(t('eUsed', x.name, x.t)) : '') + past(x.own) + goH(D, x.t); const d = x.pn - x.pm, T = d > .045 ? ['✅ ', 'eIfY'] : d >= -.045 ? ['🤝 ', 'eIfS'] : ['❌ ', 'eIfN'];
      return `<p><b>${T[0]}${cap1(E(t(T[1], x.name, x.me)))}</b></p>` + (D.T && n == null ? P_(E(t('eIfT', x.t))) : '') + P_(x.x ? E(x.x) : '') + `<p class="mu sm">${E(t('bTest'))}</p>` + bars([[E(x.name), x.pn], [E(x.me), x.pm]].sort((a, b) => b[1] - a[1]), d > 0 ? 0 : 1) + goH(D, d > .045 ? x.t : 0);
    }
    if (K.kind === 'turn' && D.T) {
      if (n < 1 || n > D.T) return PB(t('eTurns', D.T)); const a = (D.C || []).find(x => x.t === n - 1), b = (D.C || []).find(x => x.t === n), O = D.own ? await D.own(n) : [];
      return (evH(D, n) || (O.length ? '' : `<p>${E(t('eHap', n))} –</p>`)) + (a && b && pc(a.p) !== pc(b.p) ? P_('📈 ' + E(t('eCh', pc(a.p), pc(b.p)))) : '') + O.map(x => past(x)).join('') + goH(D, n);
    }
    if (K.kind === 'luck') { const x = D.luck; if (!x) return P_(E(t('eNoD'))); return (x.d == null ? '' : PB('🎲 ' + t(x.d < 0 ? 'eLkB' : x.d > 0 ? 'eLkG' : 'eLkE'))) + P_(x.h) + goH(D); }
    if (K.kind === 'mvp') return D.mvp ? `<p><b>🏅 ${D.mvp}</b></p>` : P_(E(t(D.mvp === '' ? 'eNoF' : 'eNoD')));
    if (K.kind === 'foe') return D.foe ? `<p><b>⚠️ ${D.foe}</b></p>` + (D.tips || []).slice(0, 1).map(P_).join('') + goH(D) : P_(E(t('eNoF')));
    if (K.kind === 'name') { const h = D.mon ? D.mon(K.v) : ''; return h || PB(t('eNotA', K.v.n)); }
    if (D.prep && K.kind !== 'err') await D.prep(); const L = D.L || [];
    if (K.kind === 'err') return L.length ? errH(L.slice(0, 3)) + goH(D, L[0].t) : PB('👍 ' + t('eNoEr')) + (D.luck && D.luck.d < 0 && !D.won ? P_('🎲 ' + E(t('eLkB'))) : '') + goH(D);
    if (K.kind === 'nxt') { const T = (D.tips || []).slice(0, 3); return (L.length ? errH(L.slice(0, 2)) : PB('👍 ' + t('eNoEr'))) + (T.length ? `<ul>${T.map(x => `<li>${x}</li>`).join('')}</ul>` : D.foe ? P_('⚠️ ' + D.foe) : '') + goH(D, L[0] ? L[0].t : 0); }
    return lostH(D);
  }
  function chipsE(Y) {
    const D = Y.D(); if (!D) return []; const o = [t(D.won ? 'qTight' : 'qLost'), t('qErr')], f = D.ifq; if (f) o.push(D.T && f[1] ? t('qIf', f[0], f[1]) : t('qIfG', f[0])); const L = (D.L || [])[0]; if (D.T) o.push(t('qTurn', L && L.t || Math.max(1, D.T - 1)));
    if (D.luck) o.push(t('qLuck')); if (D.mvp) o.push(t('qMvp')); if (D.foe) o.push(t('qFoeB')); o.push(t('qNxt')); return o;
  }
  const XE = () => { const Y = ET(); return Y ? {chips: () => chipsE(Y), answer: q => fin(q, Y), end: 1} : null; }, BX = () => BM === 1 ? BT() : BM > 1 ? XE() : null;
  const kwAny = w => Object.values(KW).some(r => r.test(' ' + w + ' '));
  async function parse(raw) {
    const X = await index(); let n = nz(raw); const S = [], q = {raw, n, spans: S, typo: []}; let rest = ' ' + n + ' ';
    if (isC.test(n)) { let s = n.replace(new RegExp('([' + CJK + ']) | (?=[' + CJK + '])', 'g'), '$1'); for (const [name, H] of X.c) { let i; while ((i = s.indexOf(name)) >= 0) { S.push({at: i, len: name.length, hits: H, w: name}); s = s.slice(0, i) + '#'.repeat(name.length) + s.slice(i + name.length); } } let back = ''; const kwM = x => x.hits.every(h => h.k === 'move') && kwAny(x.w); /* "Counter" next to a Pokémon is the question, not the move */ if (S.some(x => !kwM(x))) for (const x of S.filter(kwM)) { S.splice(S.indexOf(x), 1); back += ' ' + x.w; } rest = ' ' + nz(s.replace(/#+/g, ' ') + back) + ' '; }
    const T = rest.trim().split(/\s+/).filter(Boolean).map((w, i) => ({w, i, c: isC.test(w)})), off = 1000 * (isC.test(n) && !S.length ? 1 : 0); const free = (i, m) => { for (let j = i; j < i + m; j++) if (!T[j] || T[j].c || T[j].u) return false; return true; }, use = (i, m, H, x = {}) => { for (let j = i; j < i + m; j++) T[j].u = S.length + 1; S.push({at: off + n.indexOf(T[i].w), len: m, hits: H, w: T.slice(i, i + m).map(y => y.w).join(' '), i, m, ...x}); };
    for (let m = Math.min(6, T.length); m; m--) for (let i = 0; i + m <= T.length; i++) if (free(i, m)) { const w = T.slice(i, i + m).map(y => y.w).join(''); let H = X.a.get(w); if (!H && w.length > 4 && w.endsWith('s') && !(m === 1 && STOP.has(w))) H = X.a.get(w.slice(0, -1)); if (H) use(i, m, H, {soft: m === 1 && (STOP.has(w) || kwAny(w) || w.length < 3)}); }
    for (const m of [2, 1]) for (let i = 0; i + m <= T.length; i++) if (free(i, m)) { const L = T.slice(i, i + m).map(y => y.w), w = L.join(''); if (w.length < 5 || L.some(x => STOP.has(x) || m > 1 && x.length < 3) || L.some(kwAny)) continue; const mx = w.length > 7 ? 2 : 1; let b = null, bd = mx + 1; for (const x of X.l) { if (x[0] !== w[0] && x[1] !== w[1]) continue; const d = osa(w, x, mx); if (d < bd || d === bd && b && X.a.get(x)[0].k === 'mon' && X.a.get(b)[0].k !== 'mon') { bd = d; b = x; } } if (b) use(i, m, X.a.get(b), {typo: 1}); }
    /* key words outside the names (a name that is an ordinary word gives its word back) */
    const txt = X => ' ' + T.filter(y => !y.u || X.has(y.u - 1)).map(y => y.w).join(' ') + ' ', soft = new Set(S.map((s, i) => s.soft ? i : -1)), kw = s => Object.fromEntries(Object.keys(KW).map(k => [k, KW[k].test(s)])), hard = S.some(s => !s.soft); let K = kw(txt(soft)); if (/^\s*(ou|kung saan)\s/.test(rest)) K.where = true;
    const words = T.length; let keep = S; if (hard) keep = S.filter(s => !s.soft); else if (S.length) { const K2 = kw(txt(new Set())), b = S.filter(s => s.hits.some(h => h.k === 'boss')); keep = b.length && (K2.beat || K.beat && b[0].w !== 'counter' || words < 3) ? b : K2.weak || K2.team || K2.catch && !K2.where || K2.next ? [] : words < 3 || K2.what || K2.where || K2.set ? [S.slice().sort((a, b) => b.w.length - a.w.length)[0]] : []; if (keep.length) K = K2; }
    q.k = K; q.spans = keep.sort((a, b) => a.at - b.at); q.all = (...ks) => q.spans.flatMap(s => { const h = s.hits.find(x => ks.includes(x.k)); return h ? [h.id] : []; });
    q.typo = q.spans.filter(s => s.typo).map(s => [s.w, s.hits[0].n]); q.words = words;
    if (!q.spans.length && last && !K.next && !K.mono && !(K.team && K.mine) && !(K.catch && !K.where && K.what) && !K.raid && !K.deck && !K.power && (K.where || K.evolve || K.set || K.weak || K.speed || K.part || K.pop || K.beat || K.pack || K.dmg)) { q.spans = last; q.prev = true; }
    return q;
  }
  const chips = L => L && L.length ? `<div class="askc">${L.map(x => `<button type="button" data-ask="${E(x)}">${E(x)}</button>`).join('')}</div>` : '';
  async function reply(raw, sub) {
    try {
      if (sub) { const r = await C.sub(sub); return r ? r.h + chips(r.q) : `<p>${E(t('none'))}</p>`; }
      if (!BM && window.TUT && TUT.asks(raw)) return TUT.reply();
      if (C.raw && BM !== 1) { const r = await C.raw(raw); if (r) return r.h + chips(r.q); }
      const q = await parse(raw); if (q.k.thx && !q.spans.length) return `<p>${E(t('thx'))}</p>`; const X = BX(); if (X) { const h = await X.answer(q); if (h) { const c = X.chips().filter(x => nz(x) !== q.n); return h + chips(X.end ? c.filter(x => !blog.some(m => nz(m.q) === nz(x))).slice(0, 3) : c.slice(0, 3)); } }
      const r = await C.answer(q); if (q.spans.length && !q.prev) last = q.spans;
      if (!r) return X ? `<p>${E(t(X.end ? 'eNo' : 'bNo'))}</p>` + chips(X.chips()) : `<p>${E(t(C.no || 'no'))}</p>` + chips(C.chips());
      return (q.typo.length ? `<p class="mu sm">${q.typo.map(x => E(t('took', x[0], x[1]))).join(' ')}</p>` : '') + r.h + (X ? '' : chips(r.q));
    } catch (e) { console.warn('ask', e); return `<p>${E(t('none'))}</p>` + chips(C.chips()); }
  }
  /* ---------- the window ---------- */
  const css = '.askx{position:fixed;inset:0;z-index:84;background:#0007;display:flex;justify-content:center}.askx[hidden]{display:none}.askw{position:relative;display:flex;flex-direction:column;width:100%;max-width:640px;height:100%;background:var(--bg);color:var(--tx)}.askh{display:flex;align-items:center;gap:8px;padding:calc(6px + env(safe-area-inset-top,0px)) 8px 6px 16px;border-bottom:1px solid var(--bd)}.askh h2{flex:1;margin:0;font-size:1.1rem}.askh .asky{border-radius:50%;opacity:.65}.askh .asky.on{opacity:1;background:var(--chip)}.askh button{min-width:46px;min-height:46px;border:0;background:none;color:inherit;font-size:1.15rem;cursor:pointer}' +
    '.askl{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:14px 14px 6px;display:flex;flex-direction:column;gap:10px}.askl>*{flex:none}.aska{align-self:flex-start;max-width:100%;box-sizing:border-box;width:100%;background:var(--card);border:1px solid var(--bd);border-radius:6px 18px 18px 18px;padding:10px 14px;overflow-wrap:anywhere}.aska p{margin:0 0 8px}.aska>:last-child{margin-bottom:0}.aska h3{font-size:1rem;margin:10px 0 6px}.aska h3:first-child{margin-top:0}.aska ul{margin:0 0 8px;padding-left:18px}.aska li{margin:3px 0}.askq{align-self:flex-end;max-width:85%;background:var(--ac);color:var(--on);border-radius:18px 6px 18px 18px;padding:9px 14px;overflow-wrap:anywhere}' +
    '.askc{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 0}.askc button{font:inherit;font-size:.92rem;min-height:40px;padding:6px 13px;border-radius:14px;border:1px solid var(--bd);background:var(--chip);color:var(--tx);cursor:pointer;text-align:left}.askf{display:flex;gap:8px;padding:8px 12px calc(10px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--bd);margin:0}.askf input{flex:1;min-width:0;min-height:48px;padding:0 14px;border-radius:24px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit;font-size:16px}.askf button{flex:none;display:inline-flex;align-items:center;justify-content:center;width:48px;height:48px;min-height:48px;padding:0;border:0;border-radius:50%;background:var(--ac);color:var(--on);font-size:1.15rem;cursor:pointer}' +
    '.askb{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;min-height:48px;padding:0 16px;margin:0 0 11px;border:1px solid var(--bd);border-radius:24px;background:var(--card);color:var(--mu);font:inherit;text-align:left;cursor:pointer}.askb span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.askm{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.askm>*{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:2px 11px 2px 5px;border-radius:14px;border:1px solid var(--bd);background:var(--bg);color:var(--tx);font:inherit;font-size:.92rem;text-decoration:none;line-height:1.2;text-align:left}.askm button,.askm a{cursor:pointer}.askm img{width:34px;height:34px;object-fit:contain;flex:none;margin:0}.askm small{color:var(--mu)}.askg{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}.askg>*{font:inherit;font-weight:600;min-height:44px;padding:8px 14px;border-radius:14px;border:0;background:var(--ac);color:var(--on);text-decoration:none;cursor:pointer;display:inline-flex;align-items:center}.askg>.two{background:var(--chip);color:var(--tx)}.askt{display:flex;align-items:center;gap:10px;margin:0 0 8px}.askt h3{margin:0}.askt img{flex:none;max-height:64px;max-width:64px}.askt p{margin:0}' +
    '.askr{list-style:none;margin:0 0 8px;padding:0!important;display:grid;gap:5px}.askr li{position:relative;display:flex;align-items:center;gap:8px;margin:0;padding:7px 11px;border-radius:12px;background:var(--chip);overflow:hidden}.askr li>*{position:relative}.askr li i{position:absolute;left:0;bottom:0;height:3px;width:var(--w);background:var(--ac)}.askr li span{flex:1;min-width:0}.askr li small{color:var(--mu)}.askr li.on{outline:2px solid var(--ac);outline-offset:-2px}.askx.inb .askg{display:none}.askx.inb .askl .askm>*{pointer-events:none}.askf .askv{background:var(--chip);color:var(--tx)}.askf .askv.on{background:#d3352b;color:#fff}.askz{padding:10px 16px 12px;border-bottom:1px solid var(--bd);font-size:.95rem}.askz[hidden]{display:none}.askz p{margin:9px 0 0}.askzr{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}.askzr:first-child{margin-top:0}.askz .askzo{align-items:center}.askzo span{min-width:64px;color:var(--mu)}.askz .askzo button{min-width:44px;padding:6px 9px}.askz button{min-height:40px;padding:6px 13px;border:1px solid var(--bd);border-radius:20px;background:var(--chip);color:var(--tx);font:inherit;cursor:pointer}.askz button[aria-pressed=true]{outline:2px solid var(--ac);outline-offset:-1px;font-weight:700}.askz .askzl{border:0;background:none;text-decoration:underline;padding:6px;min-height:32px;color:var(--mu)}.askz progress{width:100%;height:10px;margin-top:8px;accent-color:var(--ac)}.askn{margin:0;padding:8px 16px 0;font-size:.9rem;color:var(--mu)}.askn:empty{display:none}.askn b{color:var(--tx)}@media(prefers-reduced-motion:no-preference){.askv.on{animation:askp 1s infinite alternate}@keyframes askp{to{box-shadow:0 0 0 7px #d3352b44}}}' +
    '@media(min-width:1000px){.askw{height:min(760px,92vh);margin:auto;border-radius:22px;overflow:hidden}}';
  const LG = () => BM ? blog : log, draw = () => { const L = el.querySelector('.askl'), X = BX(); L.innerHTML = `<div class="aska"><p><b>${E(t(X ? X.end ? 'eHi' : 'bHi' : 'hi'))}</b></p>${chips((X || C).chips())}<p class="mu sm" style="margin-top:10px">${E(t('hiP'))}</p></div>` + LG().map(x => `<div class="askq">${E(x.q)}</div><div class="aska" id="${x.id}">${x.h || `<p class="mu">⏳ ${E(t('think'))}</p>`}</div>`).join(''); if (C.after) C.after(L); };
  const down = id => { const L = el.querySelector('.askl'), a = id && document.getElementById(id); if (a && a.previousElementSibling) L.scrollTop = a.previousElementSibling.offsetTop - L.offsetTop - 8; else L.scrollTop = 0; };
  /* progress of an answer that takes a while: shown where the waiting line stands */
  const wait = s => { const L = LG(), m = L[L.length - 1], b = m && !m.h && document.getElementById(m.id), e = b && b.querySelector('.mu'); if (e) e.textContent = '⏳ ' + s; };
  async function ask(raw, sub) {
    raw = String(raw || '').trim().slice(0, 200); if (!raw) return; quiet(); if (SAY) wake(); const m = {q: raw, h: '', id: 'ask' + ++n0}; if (!el || el.hidden) open(); LG().push(m); if (LG().length > 30) LG().shift(); draw(); down(m.id);
    await new Promise(r => setTimeout(r, 30)); m.h = await reply(raw, sub); if (NB) { BM = NB; NB = 0; blog = [m]; const h = el.querySelector('.askh h2'); if (h) { h.textContent = '💬 ' + t('bT'); draw(); down(m.id); } } if (!el.hidden) say(m.h); if (!el.hidden) { const b = document.getElementById(m.id); if (b) { b.innerHTML = m.h; if (C.after) C.after(b); down(m.id); } }
  }
  const fitV = () => { if (el && !el.hidden && window.visualViewport) { el.style.height = visualViewport.height + 'px'; el.style.top = visualViewport.offsetTop + 'px'; el.style.bottom = 'auto'; } };
  let foc = null, NB = 0;
  /* reading the answers out loud, off by default ('askSay' on this device, for every guide). Two kinds of voices: the ones the device has (often only one per language), and the natural voice
     (voice/worker.js): a real voice model the reader can load once; it then runs on the device, without internet, service or limit. 'askVoice' = {g: 'f' | 'm', i: which of the five, n: natural voice is there, s: how fast it talks (1 = normal)} */
  const SY = window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null, HERE = document.currentScript ? document.currentScript.src : location.href;
  const NATL = {en: 'en', de: 'de', fr: 'fr', es: 'es', it: 'it', pt: 'pt', 'pt-PT': 'pt', ja: 'ja', ko: 'ko'}, NATOK = !!(window.Worker && window.caches && window.isSecureContext && window.WebAssembly && window.AudioContext && !(navigator.deviceMemory < 3));
  const SPDS = [.8, 1, 1.25, 1.5];
  let SAY = 0, VO = {g: 'f', i: 0, n: 0, s: 1}, SA = null; try { SAY = (SY || NATOK) && localStorage.getItem('askSay') === '1' ? 1 : 0; Object.assign(VO, JSON.parse(localStorage.getItem('askVoice') || '{}')); delete VO.r; if (!SPDS.includes(VO.s)) VO.s = 1; /* the page went down while the voice was starting: too much for this device */ if (localStorage.getItem('askVoice0')) { VO.n = 0; localStorage.removeItem('askVoice0'); } /* or while its helper was starting: from now on without */ if (localStorage.getItem('askVoice2')) { VO.h = 1; localStorage.removeItem('askVoice2'); localStorage.setItem('askVoice', JSON.stringify(VO)); } } catch (e) {}
  const voSave = () => { try { localStorage.setItem('askVoice', JSON.stringify(VO)); } catch (e) {} }, /* language of the voice: the reader's, or the one the tutorial asks for */ vl = () => FL || (C ? C.lang() : 'en'), nat = () => VO.n && NATOK && NATL[vl()]; let FL = '', FIN = null; const said = id => { if (FIN && FIN.id === id) { const f = FIN.f; FIN = null; f(); } };
  const VN = {w: null, up: null, id: 0, cb: null, got: null, p: -1, err: 0, idle: 0}; let AC = null, PL = [], sayId = 0;
  const quiet = () => { sayId++; if (SA) try { SA.pause(); } catch (e) {} if (SY) try { SY.cancel(); } catch (e) {} if (VN.w) VN.w.postMessage({do: 'stop'}); for (const x of PL) try { x.stop(); } catch (e) {} PL = []; if (VN.cb) { VN.cb(null); VN.cb = null; } busyV(0); };
  /* phones only allow sound that starts with a tap: called at every question and every tap in the voice panel */
  const wake = () => { if (!nat()) return; try { if (!AC) AC = new AudioContext(); if (AC.state !== 'running') AC.resume(); } catch (e) {} };
  const busyV = v => { const b = el && el.querySelector('.asky'); if (b) b.textContent = v ? '⏳' : SAY ? '🔊' : '🔈'; };
  function vWork() {
    if (VN.w) return VN.w; const w = VN.w = new Worker(new URL('voice/worker.js', HERE), {type: 'module'});
    w.onmessage = e => { const d = e.data; if ('p' in d) { VN.p = d.p; const b = el && el.querySelector('.askz progress'), o = el && el.querySelector('.askz output'); if (b) { b.value = d.p; o.textContent = Math.floor(d.p * 100) + ' %'; } } else if (d.w || d.at === 'say') { if (VN.cb && (!d.w || d.id === VN.id)) VN.cb(d.w ? d : null); } else if (VN.got) { const f = VN.got; VN.got = null; f(d); } };
    w.onerror = () => { vEnd(); }; return w;
  }
  const vEnd = () => { clearTimeout(VN.idle); if (VN.w) VN.w.terminate(); if (VN.h) VN.h.terminate(); VN.w = VN.h = VN.up = null; VN.two = 0; const f = VN.got, g = VN.cb; VN.got = VN.cb = null; if (f) f({err: 'x'}); if (g) g(null); }, vAsk = d => new Promise(r => { VN.got = r; vWork().postMessage(d); });
  /* gives the memory back when nobody listens any more */
  const vIdle = () => { clearTimeout(VN.idle); VN.idle = setTimeout(() => { if (VN.p < 0 && !VN.cb && !(AC && PL.length && PL.at > AC.currentTime)) vEnd(); else vIdle(); }, 240000); };
  /* a second worker with half of the model: it does half of every step at the same time (see worker.js), so the voice starts sooner. Only where there is room; if it fails, the voice goes on without it */
  function helper() {
    if (VN.h || VO.h || !(navigator.hardwareConcurrency >= 4) || navigator.deviceMemory < 4) return; const flag = v => { try { if (v) localStorage.setItem('askVoice2', '1'); else localStorage.removeItem('askVoice2'); } catch (e) {} }; flag(1); const a = VN.w, h = VN.h = new Worker(new URL('voice/worker.js', HERE), {type: 'module'}), bad = () => { flag(0); if (VN.h !== h) return; VO.h = 1; voSave(); vEnd(); };
    h.onerror = bad; h.onmessage = e => { flag(0); if (!e.data.ready) return bad(); if (VN.w !== a) return; const c = new MessageChannel(); h.postMessage({do: 'link', port: c.port1, help: 1}, [c.port1]); a.postMessage({do: 'link', port: c.port2}, [c.port2]); VN.two = 1; opGet(); }; h.postMessage({do: 'load', help: 1});
  }
  const vUp = () => VN.up || (VN.up = (async () => { try { localStorage.setItem('askVoice0', '1'); } catch (e) {} const d = await vAsk({do: 'load'}); try { localStorage.removeItem('askVoice0'); } catch (e) {} if (d.ready) { helper(); setTimeout(() => { if (!VN.h) opGet(); }, 50); return 1; } if (d.none) { VO.n = 0; voSave(); } VN.up = null; return 0; })());
  /* the answer the way a person would say it: no buttons to tap, no small print, nothing folded away, no signs; lists with commas, whole percent, "50 to 60" instead of "50–60". sW = the few words that needs, per language: to, and, times, about, "#3", "Lv 8" */
  const spoken = h => {
    const [to, and, x, ab, no, lv] = t('sW').split('|'), asia = /^(ja|zh)/.test(C ? C.lang() : ''), d = document.createElement('div'); d.innerHTML = h; d.querySelectorAll('.askg,.askc,details,.mu.sm,p.mu,svg,style').forEach(e => e.remove());
    d.querySelectorAll('i.en[title]').forEach(e => { let q = e.previousSibling, w = 0; for (; q; q = q.previousSibling) if (q.textContent.trim()) w = 1; e.textContent = w ? ' ' + e.title : ''; });
    d.querySelectorAll('.askm').forEach(m => { const K = [...m.children].map(e => { e.querySelectorAll('small').forEach(q => { q.textContent = q.textContent.replace(/\b[A-Z][A-Z\d-]{0,6}-\d{1,3}\b/, '').trim(); if (q.textContent) q.prepend(', '); }); return [e.textContent.replace(/\s+/g, ' ').trim(), !!e.querySelector('small')]; }).filter(e => /[\p{L}\p{N}]/u.test(e[0])); m.textContent = K.map(e => e[0]).join(K.some(e => e[1]) ? '. ' : ', ') + '. '; });
    d.querySelectorAll('.askt h3').forEach(e => { if (e.nextElementSibling && e.nextElementSibling.matches('.ty')) e.append(', '); }); d.querySelectorAll('.ty,.mvl').forEach(e => { let q = e.nextSibling; while (q && q.nodeType === 3 && !q.textContent.trim()) q = q.nextSibling; if (q && q.nodeType === 1 && q.matches('.ty,.mvl')) e.append(', '); });
    d.querySelectorAll('small,span.mu').forEach(e => { let q = e.previousSibling; while (q && !q.textContent.trim()) q = q.previousSibling; if (q && /[\p{L}\p{N}]\s*$/u.test(q.textContent)) e.prepend(', '); });
    d.querySelectorAll('br').forEach(e => e.replaceWith('. ')); d.querySelectorAll('p,li,h3,h4,.askt').forEach(e => e.append('. '));
    let s = d.textContent.replace(/[\p{Extended_Pictographic}\uFE0F\u200D★☆•→←▶]/gu, ' ').replace(/["“”„«»]/g, '').replace(/(\d+)[.,](\d)(?=\s?%|[–〜-]\d)/g, (m, i, f) => f > 4 ? +i + 1 : i).replace(/(\d)\s?[–〜]\s?(?=\d)/g, asia ? `$1${to}` : `$1 ${to} `).replace(/\s*≈\s*/g, ` ${ab} `).replace(/\s*×\s*(\d)/g, ` ${x} $1`).replace(/(\d)\s*×/g, `$1 ${x} `).replace(/ \+ /g, ` ${and} `).replace(/#(\d+)/g, (m, n) => no.replace('0', n)).replace(/\b(?:Lv|Nv|Niv|Liv|N)\.? ?(\d+)/g, (m, n) => lv.replace('0', n)).replace(/\s*[·\/] /g, ', ').replace(/\s*\([^()]*\dHKO[^()]*\)/g, '');
    if (C && C.lang() === 'en') s = s.replace(/\bAtk\b/g, 'Attack').replace(/\bDef\b/g, 'Defense').replace(/\bSp\.? ?A(tk)?\b/g, 'Special Attack').replace(/\bSp\.? ?D(ef)?\b/g, 'Special Defense').replace(/\bSpe\b/g, 'Speed').replace(/\bvs\b/g, 'against');
    s = s.replace(/\s+/g, ' ').replace(/ ,/g, ',').replace(/,(?: ?,)+/g, ',').replace(/, ?(?=[.;:])/g, '').replace(/([.!?…:。！？：;])(?: ?\.)+/g, '$1').replace(/(?: ?\.){2,}/g, '.').replace(/ \./g, '.').replace(/[^.!?。！？]*: ?[–-]\./g, '').trim().replace(/^[.,\s]+/, '');
    s = s.split(/(?<=[.!?。！？:]) (?=\S)/).filter((e, i, A) => !i || e.replace(/[.,:]+$/, '') !== A[i - 1].replace(/[.,:]+$/, '')).join(' '); if (asia) s = s.replace(/\. ?(?!\d)/g, '。').replace(/, /g, '、').replace(/([。、！？]) /g, '$1');
    return s.length > 620 ? s.slice(0, 620).replace(/[^.!?。！？]*$/, '') : s;
  };
  /* a woman's or a man's voice, as far as its name says; natural sounding ones first */
  const VF = /female|woman|frau|femme|mujer|donna|mulher|\b(samantha|ava|allison|susan|zoe|karen|moira|tessa|serena|kate|fiona|victoria|joelle|noelle|nicky|catherine|martha|aria|jenny|michelle|emma|ana|sonia|libby|natasha|clara|zira|hazel|anna|petra|helena|katja|amala|seraphina|hedda|louisa|audrey|aurelie|am[ée]lie|marie|denise|eloise|vivienne|hortense|julie|m[óo]nica|marisol|paulina|elvira|ximena|helena|laura|sabina|alice|federica|emma|paola|elsa|isabella|luciana|fernanda|francisca|thalita|maria|joana|catarina|raquel|ines|kyoko|o-ren|hattori female|nanami|haruka|ayumi|sayaka|yuna|sora|sunhi|heami|suhyun|tingting|ting-ting|lili|xiaoxiao|xiaoyi|huihui|yaoyao|meijia|mei-jia|hsiaochen|hsiaoyu|hanhan|yating|blessica|rosa|angela)\b/i, VM = /\bmale|\bman\b|mann|homme|hombre|uomo|homem|\b(alex|daniel|tom|aaron|arthur|oliver|gordon|lee|rishi|evan|nathan|guy|davis|ryan|christopher|eric|roger|steffan|andrew|brian|thomas|david|mark|george|james|william|martin|markus|viktor|yannick|conrad|killian|florian|stefan|nicolas|henri|remy|paul|claude|jorge|juan|diego|carlos|alvaro|alonso|pablo|raul|luca|cosimo|giuseppe|diego|cosimo|felipe|antonio|daniel|joaquim|duarte|cristiano|helder|otoya|hattori|keita|ichiro|naoki|injoon|hyunsu|minsu|yunxi|yunjian|yunyang|kangkang|limu|li-mu|yunjhe|zhiwei|angelo|james)\b/i;
  const sexOf = v => VF.test(v.name) ? 'f' : VM.test(v.name) ? 'm' : '', good = v => (/natural|neural/i.test(v.name) ? 8 : 0) + (/premium/i.test(v.name + v.voiceURI) ? 7 : 0) + (/enhanced|erweitert|optimis|mejorad|siri/i.test(v.name + v.voiceURI) ? 6 : 0) + (/^google/i.test(v.name) ? 3 : 0) + (/online/i.test(v.name) || !v.localService ? 1 : 0) - (/espeak|compact|eloquence|desktop|\b(fred|albert|ralph|junior|kathy|grandma|grandpa|rocko|shelley|flo|reed|sandy|eddy)\b/i.test(v.name + v.voiceURI) ? 9 : 0) - (!v.localService && navigator.onLine === false ? 99 : 0);
  /* n = how many voices the device has at all, v = the best one for this language, two = both kinds are there, hit = v is the wanted kind */
  const voiceOf = l => {
    const A = SY ? SY.getVoices() : [], n = s => s.replace('_', '-').toLowerCase(), w = n(SL[l] || 'en-US'), p = l === 'fil' ? ['fil', 'tl'] : [w.slice(0, 2)]; let B = A.filter(v => n(v.lang) === w); const W = A.filter(v => p.some(x => n(v.lang).startsWith(x + '-') || n(v.lang) === x)), rank = L => L.slice().sort((a, b) => (sexOf(b) === VO.g) - (sexOf(a) === VO.g) || good(b) - good(a) || b.default - a.default);
    if (!B.length || (!/^(pt|zh)/.test(l) && !B.some(v => sexOf(v) === VO.g) && W.some(v => sexOf(v) === VO.g))) B = W; const v = rank(B)[0];
    return {n: A.length, v, hit: !!v && sexOf(v) === VO.g, two: W.some(x => sexOf(x) === 'f') && W.some(x => sexOf(x) === 'm')};
  };
  /* pieces of whole sentences, at most m characters */
  const cut = (x, m, m1) => { const L = []; for (const s of x.match(/[^.!?。！？]+[.!?。！？]*(?:\d+[.!?]*)*/g) || []) { const l = L[L.length - 1]; if (l && (l + s).length < (L.length === 1 && m1 || m)) L[L.length - 1] = l + s; else L.push(s.trim()); } return L.filter(s => /[\p{L}\p{N}]/u.test(s)); };
  /* a short word to start with, made in advance: it plays the moment the answer is there, and while it is heard the first sentence gets ready */
  const OPN = {en: ['Okay.', 'So,', 'Alright.'], de: ['Okay.', 'Also,', 'Alles klar.'], fr: ['Alors,', 'Bon,', 'D’accord.'], es: ['Vale,', 'A ver,', 'Bueno,'], it: ['Allora,', 'Ok,', 'Va bene.'], pt: ['Então,', 'Certo,', 'Olha,'], 'pt-PT': ['Ora bem,', 'Então,', 'Certo,'], ja: ['はい。', 'そうですね。', 'では、'], ko: ['네.', '그럼,', '음,']}, OP = {k: '', w: [], n: 0};
  const opK = () => vl() + VO.g + VO.i % 5 + VO.s, vNo = () => (VO.g === 'm' ? 5 : 0) + VO.i % 5, opGet = () => { const k = opK(), L = OPN[vl()]; if (!VN.up || !VN.w || VN.cb || !L || OP.k === k) return; const W = [], f = VN.cb = d => { if (VN.cb !== f) return; if (!d) { VN.cb = null; return; } W[d.i] = d.w; if (L.every((x, i) => W[i])) { VN.cb = null; OP.k = k; OP.w = W; vIdle(); } }; VN.w.postMessage({do: 'say', id: ++VN.id, L, lang: NATL[vl()], v: vNo(), sp: VO.s, steps: 5, first: 5}); };
  /* the first two pieces are short, up to a comma if need be: the voice can start as soon as it is ready */
  const early = (L, m) => { for (const [n, x] of [[0, m], [1, m * 1.4]]) if (L[n] && L[n].length > x) { const k = [...L[n].matchAll(/[,;:、](?=\s|[^\d\s])/g)].map(y => y.index + 1).filter(i => i >= x / 3 && i <= x * 1.3 && i < L[n].length - 4).pop(); if (k) L.splice(n, 1, L[n].slice(0, k), L[n].slice(k).trim()); } return L; };
  async function sayNat(x, bare) {
    const id = sayId, l = NATL[vl()], asia = /ja|ko/.test(l), L = early(cut(x.replace(/\s*[|\/~]\s*/g, ' ').replace(/\s+/g, ' '), asia ? 38 : 72, asia ? 16 : 32), asia ? 16 : 34); if (!L.length) return; busyV(1); wake();
    if (!await vUp()) { if (id === sayId) { busyV(0); zDraw(); sayDev(x); } return; } if (id !== sayId) return; let at = 0, len = 0, chars = 0, n = 0; const W = [], all = L.join('').length, q = VO.q || (VN.two ? .75 : 1); let t1 = 0, s1 = 0;
    const out = (w, i, late) => { const b = AC.createBuffer(1, w.length, 44100); b.copyToChannel(w, 0); const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); at = Math.max(AC.currentTime + .05 + late, at); s.start(at); at += w.length / 44100 + (/[,;:、]$/.test(L[i]) ? .1 : .3); PL.push(s); PL.at = at; };
    const end = () => { VN.cb = null; vIdle(); opGet(); setTimeout(said, Math.max(0, at - AC.currentTime) * 1e3, id); };
    if (!bare && OP.k === opK()) { OP.n = (OP.n + 1 + Math.floor(Math.random() * 2)) % 3; out(OP.w[OP.n], -1, 0); at -= .12; }
    VN.cb = d => {
      if (id !== sayId) return; if (!d) { busyV(0); if (!n) { VN.cb = null; return sayDev(x); } return end(); } W[d.i] = d.w;
      while (W[n]) { const w = W[n], sec = w.length / 44100; len += sec; chars += L[n].length; W[n] = 0; let late = 0; n++;
        /* a device that is slower than the voice starts a little later, so that there are no holes between the sentences */
        if (n === 1) { t1 = performance.now(); s1 = sec; const per = Math.min(len / chars, (asia ? .2 : .08) / VO.s), next = (L[n] || '').length * per; late = Math.max(0, Math.max(q - 1, 0) * (all - chars) * per + (VN.two ? .7 : 1) * q * next - sec - .25); busyV(0); } out(w, n - 1, late); }
      if (n === L.length) { /* how long this device works on a second of sound, once it is running */ if (len - s1 > 2) { const r = Math.min(4, (performance.now() - t1) / 1000 / (len - s1)); VO.q = Math.round((VO.q ? VO.q * .5 + r * .5 : r) * 100) / 100; voSave(); } end(); }
    };
    VN.w.postMessage({do: 'say', id: ++VN.id, L, lang: l, v: vNo(), sp: VO.s, steps: q > .55 ? 4 : 5, first: 4});
  }
  function sayDev(x) {
    if (!SY) return; const V = voiceOf(vl()), id = sayId, P = cut(x, 160); if (V.n && !V.v) { if (C) noteV(E(t('sayN'))); return; } /* short pieces: long ones break off in some browsers */
    for (const s of P) { const u = new SpeechSynthesisUtterance(s); u.lang = V.v ? V.v.lang.replace('_', '-') : SL[vl()] || 'en-US'; u.rate = VO.s; if (V.v) u.voice = V.v; /* its real sound: a woman's voice made deeper sounds like a broken computer, not like a man */ if (s === P[P.length - 1]) u.onend = u.onerror = () => said(id); try { SY.speak(u); } catch (e) {} }
  }
  /* names spelled the way the voices read them right (tested with speech recognition): "GO" became "Geo", "Pokémon" "Pokimon" */
  const SND = [[/Pok[ée]mon/g, 'Pokay-mon'], [/Pok[ée]dex/g, 'Pokay dex'], [/\bTCG\b/g, 'tee see gee'], [/Nuzlocke/g, 'Nuzlock'], [/\bZ-A\b/g, 'Z A'], [/\bROM\b/g, 'rom']], snd = x => { x = x.replace(/\bGO\b/g, 'Go'); return nat() && vl() === 'en' ? SND.reduce((s, [a, b]) => s.replace(a, b), x) : x; };
  function say(h, raw) { if (!SAY) return; FL = ''; quiet(); const x = snd(raw ? h : spoken(h)); if (nat()) sayNat(x); else sayDev(x); }
  /* the voice panel under the title: 🔈 opens it */
  function zDraw() {
    const z = el && el.querySelector('.askz'); if (!z || z.hidden) return; const l = C.lang(), V = voiceOf(l), N = nat(), can = NATOK && NATL[l], b = (k, x, on) => `<button type="button" data-z="${k}"${on === undefined ? '' : ` aria-pressed="${!!on}"`}>${x}</button>`;
    z.innerHTML = `<div class="askzr">${b('f', '👩 ' + E(t('zF')), VO.g === 'f')}${b('m', '👨 ' + E(t('zM')), VO.g === 'm')}${b('x', '🔇 ' + E(t('zX')))}</div>${/* five voices each, with a sample to hear before anything is loaded */ can ? `<div class="askzr askzo" role="group" aria-label="${E(t('zI'))}"><span>${E(t('zI'))}</span>${[0, 1, 2, 3, 4].map(i => `<button type="button" data-z="v${i}" aria-label="${E(t('zI'))} ${i + 1}" aria-pressed="${VO.i % 5 === i}">${i + 1}</button>`).join('')}</div>` : ''}<div class="askzr askzo" role="group" aria-label="${E(t('zT'))}"><span>${E(t('zT'))}</span>${SPDS.map(s => b('s' + s, `${s.toLocaleString(l)}×`, VO.s === s)).join('')}</div>` + (N ? `<p>✨ ${E(t('zN'))} <button type="button" class="askzl" data-z="del">${E(t('zD'))}</button></p>` : VN.p >= 0 ? `<p>${E(t('zL'))} <output>${Math.floor(VN.p * 100)} %</output></p><progress max="1" value="${VN.p}"></progress><div class="askzr">${b('stop', '✕ ' + E(t('zC')))}</div>` : (V.n && !V.v ? `<p>${E(t('sayN'))}</p>` : V.v && !V.hit && (VO.g === 'm' || sexOf(V.v) === 'm') ? `<p>${E(t('z1'))}</p>` : '') + (can ? `${VN.err ? `<p><b>${E(t('zE'))}</b></p>` : ''}<p>${E(t('zP'))}</p><div class="askzr">${b('get', '⬇️ ' + E(t('zG')))}</div>` : NATL[l] ? '' : `<p>${E(t('z0'))}</p>`)) + (can && (N || VN.p >= 0) ? `<p class="mu"><small>Supertonic 3 · © Supertone · <a href="https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE" target="_blank" rel="noopener">OpenRAIL-M</a> · ${E(t('zK'))}</small></p>` : '');
  }
  async function vGet() {
    VN.err = 0; VN.p = 0; zDraw(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); const d = await vAsk({do: 'get'}); if (VN.p < 0) return; VN.p = -1; if (d.got) { VO.n = 1; voSave(); /* its three small files for the next visit without internet (sw.js) */ if (navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage({keep: ['worker.js', 'ort.mjs', 'files.json'].map(f => new URL('voice/' + f, HERE).href)})).catch(() => {}); zDraw(); if (el && !el.hidden && SAY) say(t('zS'), 1); vIdle(); } else { VN.err = 1; vEnd(); zDraw(); }
  }
  async function zDo(k) {
    if (/^([fm]|v\d|s[\d.]+)$/.test(k)) { if (k[0] === 'v') VO.i = +k[1]; else if (k[0] === 's') VO.s = +k.slice(1); else VO.g = k; voSave(); wake(); const z = el && el.querySelector('.askz'), foc = z && z.contains(document.activeElement); zDraw(); if (foc) { const n = z.querySelector(`[data-z="${k}"]`); if (n) n.focus({preventScroll: true}); }
      /* a voice that isn't loaded yet: its recorded sample (voice/tour/s/, tools/voice/tour.py) */
      if (k[0] !== 's' && NATOK && NATL[vl()] && !nat()) { quiet(); const id = sayId, a = SA || (SA = new Audio()); a.src = new URL(`voice/tour/s/${vNo()}-${vl()}.webm`, HERE).href; a.defaultPlaybackRate = a.playbackRate = VO.s; a.play().catch(() => { if (id === sayId) say(t('zS'), 1); }); return; }
      return say(t('zS'), 1); }
    if (k === 'x') { SAY = 0; try { localStorage.setItem('askSay', 0); } catch (e) {} quiet(); return sayB(0); }
    if (k === 'get') { VO.n = 1; wake(); VO.n = 0; return vGet(); } if (k === 'stop') { VN.p = -1; vEnd(); return zDraw(); }
    if (k === 'del') { quiet(); vEnd(); VO.n = 0; voSave(); try { await caches.delete('voice-1'); } catch (e) {} zDraw(); }
  }
  const sayB = open => { const b = el.querySelector('.asky'), z = el.querySelector('.askz'); b.classList.toggle('on', !!SAY); b.setAttribute('aria-expanded', !!open); z.hidden = !open; if (!open) z.innerHTML = ''; busyV(0); zDraw(); };
  /* off: on, with the panel; on: stops the reading and opens or closes the panel */
  function sayT() { const z = el.querySelector('.askz'); if (SAY) { quiet(); return sayB(z.hidden); } SAY = 1; try { localStorage.setItem('askSay', 1); } catch (e) {} sayB(1); wake(); const m = LG()[LG().length - 1]; if (m && m.h) say(m.h); else say(t('zS'), 1); }
  if (SY && SY.addEventListener) SY.addEventListener('voiceschanged', () => zDraw());
  addEventListener('pagehide', () => { quiet(); try { localStorage.removeItem('askVoice0'); localStorage.removeItem('askVoice2'); } catch (e) {} });
  /* asked something with the voice on a moment ago, in another guide: have it ready here too */
  try { if (SAY && VO.n && NATOK && sessionStorage.askUse) setTimeout(() => { if (!VN.w && nat()) vUp().then(vIdle); }, 2500); } catch (e) {}
  /* the browser's own speech input: no service of this site, nothing kept. Hidden where there is none */
  const SR = /* the Android app has the name of it, but it never answers there */ !window.CGA && (window.SpeechRecognition || window.webkitSpeechRecognition), SL = {en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', 'pt-PT': 'pt-PT', fil: 'fil-PH', ja: 'ja-JP', ko: 'ko-KR', zh: 'zh-CN', 'zh-TW': 'zh-TW'}; let rec = null;
  const noteV = h => { const n = el && el.querySelector('.askn'), b = el && el.querySelector('.askv'); if (n) n.innerHTML = h; if (b) { b.classList.toggle('on', !!rec); b.setAttribute('aria-pressed', !!rec); } };
  const hush = () => { const r = rec; rec = null; if (r) { try { r.abort(); } catch (e) {} noteV(''); } };
  function voice() {
    quiet();
    if (rec) { try { rec.stop(); } catch (e) { hush(); } return; } const i = el.querySelector('input'); let r, txt = '', err = '';
    try { r = new SR(); r.lang = SL[C.lang()] || 'en-US'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false; } catch (e) { return noteV(E(t('micE'))); }
    r.onresult = e => { if (rec !== r) return; txt = [...e.results].map(x => x[0].transcript).join(' ').trim(); i.value = txt; };
    r.onerror = e => { err = e.error || 'x'; };
    r.onend = () => { if (rec !== r) return; rec = null; if (txt) { noteV(''); i.value = ''; return ask(txt); } noteV(E(t(/not-allowed|service|audio-capture/.test(err) ? 'micB' : err === 'network' || err === 'language-not-supported' ? 'micE' : 'micN'))); };
    rec = r; noteV(`<b>🎤 ${E(t('micO'))}</b><br><small>${E(t('micP'))}</small>`); try { r.start(); } catch (e) { rec = null; noteV(E(t('micE'))); }
  }
  function open(m) {
    if (!C) return; if (!(el && !el.hidden)) BM = m === 'rp' ? 3 : 0; const X1 = m === 'bt' ? BT() : null, X0 = X1 || (m === 'bt' || m === 'rp' ? XE() : null); if (!(el && !el.hidden)) { BM = X1 ? 1 : X0 ? m === 'rp' ? 3 : 2 : 0; if (X0) { blog = []; if (X0.enter) X0.enter(); } } if (!el) {
      el = document.createElement('div'); el.className = 'askx'; el.hidden = true; document.body.append(el);
      el.addEventListener('click', e => { if (e.target.closest('.askv')) return voice(); if (e.target.closest('.asky')) return sayT(); const zb = e.target.closest('[data-z]'); if (zb) return zDo(zb.dataset.z); if (e.target === el || e.target.closest('[data-askx]')) return shut(); if (e.target.closest('.askl button:not([data-ask]):not([data-asks]),.askl a[href]')) setTimeout(() => shut(1), 0); });
      el.addEventListener('submit', e => { e.preventDefault(); hush(); const i = el.querySelector('input'), v = i.value; i.value = ''; ask(v); if (matchMedia('(hover:none)').matches) i.blur(); });
      el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'Tab') { const F = [...el.querySelectorAll('button,input,a[href],summary')].filter(x => x.offsetParent), a = F[0], z = F[F.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
      if (window.visualViewport) visualViewport.addEventListener('resize', fitV);
    }
    if (!el.hidden) return; el.classList.toggle('inb', BM === 1); const ti = t(BM ? 'bT' : 'ttl'); foc = document.activeElement; el.innerHTML = `<div class="askw" role="dialog" aria-modal="true" aria-label="${E(ti)}"><div class="askh"><h2>💬 ${E(ti)}</h2>${SY || NATOK ? `<button type="button" class="asky${SAY ? ' on' : ''}" aria-expanded="false" aria-label="${E(t('say'))}" title="${E(t('say'))}">${SAY ? '🔊' : '🔈'}</button>` : ''}<button type="button" data-askx aria-label="${E(t('close'))}">✕</button></div><div class="askz" hidden></div><div class="askl" aria-live="polite"></div><p class="askn" role="status"></p><form class="askf"><input type="text" enterkeyhint="send" autocomplete="off" maxlength="200" aria-label="${E(ti)}" placeholder="${E((X0 || C).chips()[0] || ti)}">${SR ? `<button type="button" class="askv" aria-pressed="false" aria-label="${E(t('mic'))}">🎤</button>` : ''}<button aria-label="${E(t('send'))}">➤</button></form></div>`;
    el.hidden = false; document.documentElement.style.overflow = 'hidden'; draw(); fitV(); if (SAY && nat()) { vUp().then(vIdle); try { sessionStorage.askUse = 1; } catch (e) {} } if (LG().length) down(LG()[LG().length - 1].id); index(); if (!matchMedia('(hover:none)').matches) el.querySelector('input').focus();
    try { history.pushState({...(history.state || {}), ask: 1}, ''); } catch (e) {}
  }
  function shut(nav) { if (!el || el.hidden) return; hush(); quiet(); if (BM === 1 && window.ASKB && ASKB.leave) ASKB.leave(); el.hidden = true; el.innerHTML = ''; document.documentElement.style.overflow = ''; if (!nav && history.state && history.state.ask) history.back(); if (!nav && foc && foc.isConnected) foc.focus(); }
  addEventListener('popstate', () => { if (el && !el.hidden && !(history.state && history.state.ask)) shut(1); });
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-ask],[data-asks]'); if (!b) return; if (b.dataset.asks) return ask(b.textContent, b.dataset.asks); if (['1', 'bt', 'rp'].includes(b.dataset.ask)) return open(b.dataset.ask); ask(b.dataset.ask); });
  return {set(c) { C = c; const s = document.createElement('style'); s.textContent = css; document.head.append(s); }, get on() { return !!C; }, /* is the chat open? */ get up() { return !!(el && !el.hidden); }, /* is a voice talking right now? (bsnd.js gets quieter) */ get talk() { return !!(SY && SY.speaking || SA && !SA.paused || AC && PL.length && PL.at > AC.currentTime); }, t, E, nz, key, parse, reply, ask, open, shut, KW, chips, near, bars, verdict, cap1,
    /* the button for a battle's header ('' where there is no chat) */ btn: c => C && window.ASKB && ASKB.on() ? `<button type="button" class="${c || ''}" data-ask="bt" aria-label="${E(t('bT'))}">💬</button>` : '', /* the same after it: a button with text */ btnE: c => C && E0() ? `<button type="button" class="${c || ''}" data-ask="bt">💬 ${E(t('bT'))}</button>` : '', kindE, get inB() { return !!(BM && el && !el.hidden); }, _bt(v) { BM = v; blog = []; },
    /* the start page's search field, with the tutorial (tour.js) next to it */ bar: () => C ? `${window.TUT ? '<div class="tutw">' : ''}<button type="button" class="askb" data-ask="1"><i aria-hidden="true" style="font-style:normal">💬</i><span>${E(t('ttl'))}…</span></button>${window.TUT ? TUT.btn() + '</div>' : ''}` : '', go: L => `<div class="askg">${L.filter(Boolean).join('')}</div>`, wait, /* the next questions are about the reviewed replay */ toReplay() { NB = 3; }, btnR: c => C && window.ASKR && ASKR.on() ? `<button type="button" class="${c || ''}" data-ask="rp">💬 ${E(t('bT'))}</button>` : '', spoken, /* the same voice for the tutorial (tour.js): can it speak this language, say it (end = called when it is done), stop */ voice: {can: l => { FL = l; const V = SY && voiceOf(l), ok = !!nat() || !!(V && (V.v || !V.n)); FL = ''; return ok; }, wake() { wake(); if (nat()) vUp().then(vIdle); }, /* bare = without the opening word (cast.js) */ say(x, l, f, bare) { FL = l; quiet(); FIN = {id: sayId, f}; x = snd(x); if (nat()) sayNat(x, bare); else sayDev(x); }, get rate() { return VO.s; }, stop() { FIN = null; quiet(); }, /* choosing it there: female or male, and the natural voice (get = it could be loaded, p = how much of it is there) */ get g() { return VO.g; }, set(g) { VO.g = g; voSave(); }, info: l => ({/* i = which of the five voices */ nat: !!(VO.n && NATOK && NATL[l]), get: !!(NATOK && NATL[l] && !VO.n), p: VN.p, err: VN.err, i: VO.i % 5}), load() { zDo('get'); }}, _forget() { last = null; }, _ents:async () => (await index(), C.ents()), _chips:() => C.chips()};
})();
