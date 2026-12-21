// Cloudflare Worker: serves the static site from ./public and one small API, /api/coach, the in-battle AI coach.
// The coach uses Workers AI through the "AI" binding (wrangler.jsonc): no API key exists anywhere, and on the Workers Free plan
// usage past the free daily allocation fails with an error instead of costing money. The page shows "back tomorrow" then.
// It only explains the battle simulator's own numbers (sent by the page); moves and teams are still chosen by the simulator.

// tried in order: a model that fails (or does not exist any more) falls through to the next. Cheaper models stretch the shared free allowance.
// gemma-4 thinks before it answers: it needs room for that (thinking is asked to stay off, and the room covers it if not)
const MODELS = [['@cf/google/gemma-4-26b-a4b-it', {max_tokens:2500, chat_template_kwargs:{enable_thinking:false}}], ['@cf/meta/llama-4-scout-17b-16e-instruct', {max_tokens:450}], ['@cf/meta/llama-3.1-8b-instruct-fast', {max_tokens:450}]];
// the player's own free Gemini key (optional, saved only on their device): used for that request only, never stored or logged
const GEMINI = ['gemini-flash-lite-latest', 'gemini-flash-latest'];
const LANGS = {en:'English', de:'German', fr:'French', es:'Spanish', it:'Italian', pt:'Brazilian Portuguese', 'pt-PT':'European Portuguese', fil:'Filipino', ja:'Japanese'};
const GAMES = {bb2:'Pokémon Boundless Black 2 (a ROM hack of Pokémon Black 2, played in challenge mode)', champions:'Pokémon Champions (official competitive battles)'};
const HITS = new Map(); // rough per-visitor limit inside one Worker instance: 12 questions per 10 minutes

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/coach') return coach(req, env, url);
    return env.ASSETS.fetch(req);
  }
};

const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers:{'content-type':'application/json; charset=utf-8', 'cache-control':'no-store'}});

function system(game, lang) {
  return [
    `You are the battle coach inside a free fan-made guide for ${game}. The player asks about the battle they are playing or just played.`,
    'Use ONLY the facts in the battle data: it comes from the guide\'s battle simulator, which knows the exact stats, damage and type chart of this game. Win rates and hints in it come from simulated test battles: a higher win rate is better.',
    'For damage, type effectiveness and who moves first, use the "Best move damage" lines; never work out types yourself. Do not describe battle events that are not in the battle log.',
    'Never invent damage numbers, win rates, type matchups, abilities, items or moves that the data does not show. If the data does not answer the question, say so and point to the guide\'s own tools: the ⭐ hint, the battle review, the lead test, or "Build a stronger team".',
    'Only suggest Pokémon, moves and items that appear in the battle data. When the ⭐ hint and your own idea differ, trust the hint: it was tested.',
    `Answer in ${lang}, using the Pokémon and move names exactly as written in the data. Be short: at most 120 words, plain text, short sentences, a few bullet points at most. No greeting.`,
    'Actions: you can add buttons for the player. Before a battle, or when the battle is over, if leading with a specific Pokémon of the player\'s team would help, end with [[lead:N]], where N is that Pokémon\'s number in the "Yours" list (it starts a battle with that lead). When the battle is over and the team wins rarely in the test battles, end with [[build]] (it starts the guide\'s team builder). Use each at most once, and only when it helps.'
  ].join('\n');
}

async function coach(req, env, url) {
  if (req.method !== 'POST') return json({e:'method'}, 405);
  if (!env.AI) return json({e:'off'}, 503);
  const origin = req.headers.get('origin');
  if (origin && origin !== url.origin) return json({e:'origin'}, 403);
  const ip = req.headers.get('cf-connecting-ip') || 'x', now = Date.now(), h = (HITS.get(ip) || []).filter(t => now - t < 600000);
  if (h.length >= 12) return json({e:'slow'}, 429);
  h.push(now); HITS.set(ip, h); if (HITS.size > 5000) HITS.clear();
  let b; try { b = await req.json(); } catch (e) { return json({e:'bad'}, 400); }
  const q = String(b && b.q || '').trim().slice(0, 400), ctx = String(b && b.ctx || '').slice(0, 9000);
  if (!q || !ctx) return json({e:'bad'}, 400);
  const messages = [{role:'system', content:system(GAMES[b.g] || GAMES.bb2, LANGS[b.l] || 'English')}, {role:'user', content:`Battle data:\n${ctx}\n\nQuestion: ${q}`}];
  if (b.k) return gemini(String(b.k).slice(0, 200), messages);
  let limit = false; const dbg = [];
  for (const [model, opt] of MODELS) {
    try {
      const r = await env.AI.run(model, {messages, temperature:0.2, ...opt});
      if (b.dbg) dbg.push([model, JSON.stringify(r).slice(0, 400)]);
      const a = r && (typeof r === 'string' ? r : r.response || (r.result && r.result.response) || (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content));
      if (a && String(a).trim()) return json({a:String(a).trim().slice(0, 3000), m:model.split('/').pop(), ...(b.dbg ? {dbg} : {})});
    } catch (e) {
      const m = String(e && e.message || e); if (b.dbg) dbg.push([model, m.slice(0, 300)]);
      if (/4006|neuron|daily|allocation|quota|limit/i.test(m)) { limit = true; break; }
    }
  }
  return json({e:limit ? 'limit' : 'fail', ...(b.dbg ? {dbg} : {})}, limit ? 429 : 502);
}

async function gemini(key, messages) {
  const body = JSON.stringify({systemInstruction:{parts:[{text:messages[0].content}]}, contents:[{role:'user', parts:[{text:messages[1].content}]}], generationConfig:{maxOutputTokens:2048, temperature:0.2}});
  let err = 'fail';
  for (const model of GEMINI) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {method:'POST', headers:{'content-type':'application/json', 'x-goog-api-key':key}, body});
      if (r.status === 400 || r.status === 401 || r.status === 403) { const t = await r.text(); if (/api.key|API_KEY|permission|unauth/i.test(t)) return json({e:'key'}, 400); err = 'fail'; continue; }
      if (r.status === 429) { err = 'klimit'; continue; }
      if (!r.ok) continue;
      const j = await r.json(), parts = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts || [];
      const a = parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
      if (a) return json({a:a.slice(0, 3000), m:model});
    } catch (e) {}
  }
  return json({e:err}, err === 'klimit' ? 429 : 502);
}
