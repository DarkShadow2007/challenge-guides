// Stadium cards without a place for the play mat (SD in public/tcg/tcg-look.js): node tools/tcg/stadiums.js
const fs = require('fs'), R = __dirname + '/../../public/tcg/', src = fs.readFileSync(R + 'tcg-look.js', 'utf8').match(/const SD = \{\};[^\n]*\n([\s\S]*?)\n  \}\)\)/)[1];
const have = new Set([...src.matchAll(/'([^']*)'|"([^"]*)"/g)].flatMap(m => (m[1] || m[2]).split('|')).map(x => x.replace(/#.*|[*!]/g, ''))), miss = new Set();
for (const g of ['pocket', 'real']) for (const f of JSON.parse(fs.readFileSync(R + g + '.json')).f) if (f[9] === 'Stadium' && !have.has(f[0])) miss.add(f[0]);
miss.delete('Celebratory Fanfare'); // no picture of it in our source
console.log(miss.size ? 'MISSING: ' + [...miss].join(', ') : 'OK');
