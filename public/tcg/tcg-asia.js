/* "Only in China and Korea": cards with their own art that exist in no other language. No free source has pictures of them, so this is a list with the Pokémon's picture (PokeAPI) and links.
   From collector sites, not official (looked up 2026-12-26; the sites count differently, so the list may miss some). [Pokémon in English, dex number, card number, what it is] */
'use strict';
const ONLY = window.ONLY = (() => {
  const CN = [
    ['Gem Pack Vol. 8', '2027-01', [['Flaaffy', 180, '06 07/07']]],
    ['Gem Pack Vol. 7', '2026-11', [['Psyduck', 54, '03 07/07', "Misty's Psyduck"]]],
    ['Gem Pack Vol. 5', '2026-04', [['Pikachu', 25, '01 07/07', 'Captain Pikachu'], ['Floragato', 907, '22 07/07'], ['Crocalor', 910, '23 07/07'], ['Quaxwell', 913, '24 07/07']]],
    ['Gem Pack Vol. 4', '2026-02', [['Ponyta', 77, '01 07/07']]],
    ['Gem Pack Vol. 3', '2025-09', [['Meowth', 52, '02 07/07'], ['Gengar', 94, '03 07/07'], ['Cubone', 104, '04 07/07'], ['Chandelure', 609, '11 07/07'], ['Ceruledge', 937, '15 07/07']]],
    ['Gem Pack Vol. 2', '2025-05', [['Eevee', 133, '01 15/15'], ['Umbreon', 197, '06 15/15'], ['Leafeon', 470, '07 15/15'], ['Sylveon', 700, '09 15/15']]],
    ['Gem Pack Vol. 1', '2025-01', [['Sprigatito', 906, '01 09/09'], ['Fuecoco', 909, '03 09/09'], ['Quaxly', 912, '05 09/09'], ['Pikachu', 25, '07 09/09', 'Captain Pikachu']]]
  ], KR = [
    ['Pokémon Mega Festa', '2026-07', [['Magikarp', 129, '040/M-P']]],
    ['Metamong Project (Lotte World, Seoul)', '2025-05', [['Ditto', 132, '173/SV-P']]]
  ], LK = {cn: [['Art of Pokémon', 'https://www.artofpkm.com/chinese-exclusives'], ['Ebi Collectibles', 'https://www.ebicollectibles.com/blog/chinese-gem-pack-hit-rates'], ['Darkworld Zero', 'https://darkworldzero-tcg.odoo.com/collector-guides/chinese-pokemon-gem-pack-guide']], kr: [['SNKRDUNK', 'https://snkrdunk.com/en/magazine/2025/04/23/pokemon-tcg-korea-exclusive-metamong-project-event-to-take-place-at-lotte-world'], ['asiae.co.kr', 'https://view.asiae.co.kr/article/2026071818525284842'], ['pokemoncard.co.kr', 'https://pokemoncard.co.kr/']]};
  const mon = ([n, id, no, tt]) => `<div class="onl"><img loading="lazy" decoding="async" src="https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png" alt=""><b>${esc(tt ? tt.replace(n, nm(n)) : nm(n))}</b><small>${esc(no)}</small></div>`;
  const sec = L => L.map(([n, d, C]) => `<div class="c"><h2>${esc(n)} <span class="mu sm">${new Date(d + '-15T12:00').toLocaleDateString(LANG, {month: 'short', year: 'numeric'})}</span></h2><div class="ong">${C.map(mon).join('')}</div></div>`).join(''), lk = k => `<p class="sm">📷 ${t('onL')}: ${LK[k].map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>`;
  const page = () => `<p><a href="#real/packs">← ${t('bxAllP')}</a></p><h1>${t('onT')}</h1><p class="mu">${t('onP')}</p><h2>🇨🇳 ${t('onC')}</h2><p class="mu sm">${t('onCP')}</p>${sec(CN)}${lk('cn')}<h2>🇰🇷 ${t('onK')}</h2><p class="mu sm">${t('onKP')}</p>${sec(KR)}${lk('kr')}`;
  return {page};
})();
