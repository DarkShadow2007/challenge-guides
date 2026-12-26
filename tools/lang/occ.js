/* OpenCC (npm opencc-js): Simplified -> Traditional with Taiwan words, and back. Installed next to the temp files, never in the repo. */
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process'), DIR = process.env.OCC || path.join(require('os').tmpdir(), 'opencc');
if (!fs.existsSync(DIR + '/node_modules/opencc-js')) { fs.mkdirSync(DIR, {recursive: true}); execFileSync('npm', ['i', '--silent', '--no-audit', '--no-fund', '--prefix', DIR, 'opencc-js@1']); }
const O = require(DIR + '/node_modules/opencc-js');
/* words that are official in the Taiwanese games or that OpenCC gets wrong */
const FIX = fs.readFileSync(__dirname + '/tw.txt', 'utf8').split('\n').filter(x => x && x[0] !== '#').map(x => x.split('|'));
const s2t = O.Converter({from: 'cn', to: 'twp'}), t2s = O.Converter({from: 'tw', to: 'cn'});
exports.tw = s => { let r = s2t(s); for (const [a, b] of FIX) r = r.split(a).join(b); return r; };
exports.cn = s => t2s(s);
