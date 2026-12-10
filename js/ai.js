import { state, loadAll, loadSettings, STATUS } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast, openMenu } from './ui.js';
await mountShell('ai.html');
const $ = id => document.getElementById(id);
const S = await loadSettings(); await loadAll().catch(() => {});
const all = state.entries; let deep = false, busy = false; const hist = [];
const SYS = "You are a concise assistant for the user's personal media library (anime, manga, movies, novels). Use ONLY the library data given; if something is not in it, say so. When recommending, suggest titles that are not already in the library unless asked about the planned list. Reply in the user's language, short and specific.";
const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const avg = a => a.length ? (a.reduce((s, x) => s + x, 0) / a.length).toFixed(1) : '-';
const line = e => `${e.title}|${e.category}|${e.status}|${e.rating ?? '-'}|${e.genres.slice(0, 3).join('/')}`;
const count = f => { const m = {}; all.forEach(e => { const k = f(e); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
const genres = () => { const m = new Map(); all.forEach(e => e.genres.forEach(g => { const x = m.get(g) || { n: 0, r: [] }; x.n++; if (e.rating) x.r.push(e.rating); m.set(g, x); })); return [...m].map(([k, v]) => ({ k, n: v.n, a: avg(v.r) })).sort((a, b) => b.n - a.n); };
const rated = () => all.filter(e => e.rating).sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title));

const summary = () => `Library: ${all.length} titles. Status: ${count(e => e.status).map(([k, v]) => `${k} ${v}`).join(', ')}. Formats: ${count(e => e.category).map(([k, v]) => `${k} ${v}`).join(', ')}. Average rating ${avg(all.filter(e => e.rating).map(e => e.rating))}. Top genres: ${genres().slice(0, 8).map(g => `${g.k} (${g.n}, avg ${g.a})`).join(', ')}. Line format: title|format|status|rating|genres.`;
function context(q) {
  const out = [summary()], words = [...new Set(q.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || [])];
  const hits = all.map(e => ({ e, s: words.filter(w => [e.title, ...e.alt, ...e.genres, ...e.tags].join(' ').toLowerCase().includes(w)).length })).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.e);
  if (hits.length) out.push('Matching entries:\n' + hits.map(line).join('\n'));
  if (/recommend|suggest|rekomen|saran|tonton|nonton|baca|next|selanjutnya|mirip|similar|taste|selera/i.test(q)) {
    out.push('Top rated:\n' + rated().slice(0, 15).map(line).join('\n'));
    out.push('Planned:\n' + all.filter(e => e.status === 'planned').slice(0, 15).map(line).join('\n'));
  }
  return out.join('\n\n');
}

const LOCAL = {
  'Library summary': () => `**${all.length} titles**\n${count(e => e.status).map(([k, v]) => `${STATUS[k]}: ${v}`).join('\n')}\n\nAverage rating: **${avg(all.filter(e => e.rating).map(e => e.rating))}**`,
  'Top genres': () => genres().slice(0, 8).map((g, i) => `${i + 1}. **${g.k}**, ${g.n} titles, avg ${g.a}`).join('\n') || 'No genres yet.',
  'Highest rated': () => rated().slice(0, 10).map((e, i) => `${i + 1}. **${e.title}**, ${e.rating}/10 (${e.category})`).join('\n') || 'No ratings yet.',
  'Planned list': () => all.filter(e => e.status === 'planned').slice(0, 20).map(e => `• ${e.title} (${e.category})`).join('\n') || 'Nothing planned.'
};
const ASK = ['What should I watch next?', 'Describe my taste'];
$('quick').innerHTML = Object.keys(LOCAL).map(k => `<button type="button" class="chip loc" data-l="${esc(k)}">${k}</button>`).join('') + ASK.map(k => `<button type="button" class="chip" data-a="${esc(k)}">${k}</button>`).join('');
$('send').innerHTML = icon('chev', 18).replace('M6 9l6 6 6-6', 'M12 19V5M5 12l7-7 7 7');
const mlabel = () => { $('model').innerHTML = `<span>${deep ? 'Deep' : 'Fast'}</span>${icon('chev', 16)}`; };
mlabel();
$('model').onclick = e => openMenu(e.currentTarget, [{ v: 'fast', l: 'Fast, saves tokens' }, { v: 'deep', l: 'Deep, smarter but uses more' }], deep ? 'deep' : 'fast', v => { deep = v === 'deep'; mlabel(); });

const chat = $('chat');
const add = (cls, html) => { chat.querySelector('.empty-ai')?.remove(); const m = document.createElement('div'); m.className = 'msg ' + cls; m.innerHTML = html; chat.append(m); chat.scrollTop = chat.scrollHeight; return m; };
chat.innerHTML = `<div class="empty-ai"><h3>Ask about your library</h3><p>${S.groq_key ? 'Questions are answered with a small summary of your data, not the whole database, so tokens last longer.' : 'Add your Groq key in <a href="settings.html" style="text-decoration:underline">Settings</a> to ask free-form questions. The dotted chips below already work without it.'}</p></div>`;

async function call(model, q) {
  return fetch('https://api.groq.com/openai/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.groq_key },
    body: JSON.stringify({ model, max_tokens: 500, temperature: 0.6, messages: [{ role: 'system', content: SYS + '\n\n' + context(q) }, ...hist.slice(-6), { role: 'user', content: q }] }) });
}
async function ask(q) {
  if (busy || !q.trim()) return; if (!S.groq_key) return toast('Add your Groq key in Settings first', 'error');
  busy = true; add('u', fmt(q)); const w = add('a', '<span class="dots"><i></i><i></i><i></i></span>'); $('q').value = ''; $('q').style.height = '';
  try {
    let model = deep ? S.model_deep : S.model_fast, note = '', res = await call(model, q);
    if (res.status === 429 && deep) { model = S.model_fast; note = 'The deep model hit its limit, so the fast model answered.'; res = await call(model, q); }
    const meta = res.headers.get('x-ratelimit-remaining-tokens');
    if (!res.ok) { const j = await res.json().catch(() => ({})), m = j.error?.message || ''; throw new Error(res.status === 401 ? 'Groq rejected the key. Check it in Settings.' : res.status === 429 ? 'Token limit reached. ' + (m.match(/try again in [^.]+/i)?.[0] || 'Wait a bit and retry.') : res.status === 404 || /model/i.test(m) ? 'That model name was not accepted. Update it in Settings.' : m || 'Request failed (' + res.status + ')'); }
    const j = await res.json(), text = j.choices?.[0]?.message?.content || '(empty reply)';
    hist.push({ role: 'user', content: q.slice(0, 600) }, { role: 'assistant', content: text.slice(0, 600) });
    w.innerHTML = fmt(text) + `<small>${[j.usage ? `${j.usage.total_tokens} tokens` : '', meta ? `${Number(meta).toLocaleString()} left this window` : '', note].filter(Boolean).join(', ')}</small>`;
  } catch (err) { w.classList.add('err'); w.textContent = err.message === 'Failed to fetch' ? 'No connection to Groq. Check your internet.' : err.message; }
  busy = false; chat.scrollTop = chat.scrollHeight;
}
$('quick').onclick = e => { const l = e.target.closest('[data-l]'), a = e.target.closest('[data-a]'); if (l) { add('u', esc(l.dataset.l)); add('a', fmt(LOCAL[l.dataset.l]())); } else if (a) ask(a.dataset.a); };
$('send').onclick = () => ask($('q').value);
$('q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); ask($('q').value); } });
$('q').addEventListener('input', e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; });
