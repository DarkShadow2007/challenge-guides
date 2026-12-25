/* The real game icons, for the home menu and the top of each guide. u = picture address (or a function), c = its look, e = emoji shown if it can't load.
   Boundless Black 2: the game's own icon, read from the user's ROM on this device (engine/rom.js); without a ROM, Black Kyurem */
window.GICON = {
  bb2: {u: () => { let x = ''; try { x = localStorage.getItem('home:ic-bb2'); } catch (e) {} return x || 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/10022.png'; }, e: '🖤'},
  ch: {u: 'https://play-lh.googleusercontent.com/CpBUPy9eZPB-lVJzVtVtwE6IPvNbr6hvxwcLDkcw4_LXJd6HYh0nBl37AwjZOWB4IecEM3PcPoYcvd-T6JYldz4=s192', e: '🏆'},
  real: {u: 'https://tcg.pokemon.com/assets/img/global/tcg-card-back-2x.jpg', c: 'cb', e: '🃏'},
  pocket: {u: 'https://play-lh.googleusercontent.com/p_05nasYCOpKzbj4n-j6qFrWRu5mb4oBFiulf9kc-SdLssRKbIqIt8u-XkI2R07vfHh0KE_Vr4L8R0l7c3JTWw=s192', e: '📱'}
};
window.gicon = id => { const g = window.GICON[id]; if (!g) return ''; const u = typeof g.u === 'function' ? g.u() : g.u; return `<img class="gi${/^data:/.test(u) ? ' px' : /PokeAPI/.test(u) ? ' pk' : g.c ? ' ' + g.c : ''}" src="${u.replace(/"/g, '&quot;')}" alt="" referrerpolicy="no-referrer" data-e="${g.e}">`; };
addEventListener('error', e => { const x = e.target; if (x && x.classList && x.classList.contains('gi')) x.replaceWith(x.dataset.e); }, true);
/* every <i data-gi="id"> already on the page gets its icon */
document.querySelectorAll('[data-gi]').forEach(x => { x.innerHTML = window.gicon(x.dataset.gi); });
