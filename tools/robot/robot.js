/* node tools/robot/robot.js [minutes=4] [seed=this week] : the test robot for the whole site.
   Starts its own server, checks the texts, then four browsers tap around in every guide (walk.js), each guide in another language every week. Last line OK or PROBLEMS.
   A problem comes with the taps before it, so it can be repeated: same seed = same languages. Needs Playwright with Chromium */
const http = require('http'), fs = require('fs'), path = require('path'), {spawn, execFileSync} = require('child_process'), P = path.join(__dirname, '../../public');
const MIN = +process.argv[2] || 4, WEEK = process.argv[3] ? +process.argv[3] : Math.floor(Date.now() / 6048e5), LS = ['en', 'de', 'fr', 'es', 'it', 'pt', 'pt-PT', 'fil', 'ja', 'ko', 'zh', 'zh-TW'];
const TY = {html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp'};
const srv = http.createServer((q, r) => { let f = path.join(P, decodeURIComponent(q.url.split(/[?#]/)[0])); if (!f.startsWith(P)) { r.writeHead(403); return r.end(); } try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); r.writeHead(200, {'content-type': TY[path.extname(f).slice(1)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(r); } catch (e) { r.writeHead(404); r.end(); } });
const G = [...fs.readFileSync(P + '/main/list.js', 'utf8').matchAll(/"u":"(play\/\?g=[\w-]+)"/g)].map(m => 'main/' + m[1]), g = i => G[(WEEK * 5 + i * 7) % G.length];
/* every guide, the areas deeper in it, and five other main games each week */
const J = [['app/'], ['bb2/'], ['bb2/', 'run'], ['champions/'], ['champions/', 'chb'], ['go/'], ['go/', 'gob'], ['tcg/'], ['tcg/', 'tcb'], ['tcg/', 'tcr'], ['tcg/', 'tcp'], ['tcg/', 'tcq'], ['dex/', 'dex'], ['dex/#hunt'], [g(0)], [g(1)], [g(2), 'run'], [g(3), 'run'], [g(4)], ['main/'], ['']].map(([p, a], i) => [p, LS[(WEEK * 5 + i * 7) % 12], a || '', (i + WEEK) % 3 ? '' : 'pc'].join('|')); // a third of them on a PC screen, others every week
let out = ''; try { out += execFileSync('node', [__dirname + '/texts.js']).toString(); } catch (e) { out += 'texts.js: ' + e.message; } const tx = out.trim().endsWith('OK'); console.log('texts: ' + out.trim().split('\n').slice(-15).join('\n'));
srv.listen(0, async () => {
  const L = [[], [], [], []]; J.forEach((j, i) => L[i % 4].push(j)); let bad = tx ? 0 : 1;
  await Promise.all(L.map((A, k) => new Promise(ok => { const c = spawn('node', [__dirname + '/walk.js', MIN * 60, WEEK * 4 + k, ...A], {env: {...process.env, PORT: srv.address().port}}); let s = ''; c.stdout.on('data', d => { s += d; }); c.stderr.on('data', d => { s += d; }); const stop = setTimeout(() => c.kill(), (MIN * 60 + 90) * 1000); c.on('close', x => { clearTimeout(stop); const done = (s.match(/^## /gm) || []).length; if (x || done < A.length || /^ {2}\d+x /m.test(s)) bad++; if (done < A.length) s += `(only ${done} of ${A.length} finished)\n`; console.log(s.trim()); ok(); }); })));
  srv.close(); console.log(bad ? 'PROBLEMS' : 'OK');
});
