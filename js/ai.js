import { sb, state, loadAll, loadSettings, saveSettings, STATUS, ai } from './db.js';
import { mountShell } from './shell.js';
import { icon, esc, toast, openMenu, openModal } from './ui.js';
await mountShell('ai.html');
const $ = id => document.getElementById(id);
const S = await loadSettings(); await loadAll().catch(() => {});
const all = state.entries; let busy = false;
const SYS = "You are a concise assistant for the user's personal media library (anime, manga, movies, novels). Use ONLY the library data given; if something is not in it, say so. When recommending, suggest titles that are not already in the library unless asked about the planned list. Reply in the user's language, short and specific.";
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

// ---------- markdown ringan (aman: semua teks di-escape dulu) ----------
const inline = p => esc(p).replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
const line1 = l => {
  const h = l.match(/^(#{1,3})\s+(.*)$/); if (h) return `<span class="mh"><b>${inline(h[2])}</b></span>`;
  const n = l.match(/^\s*(\d+)\.\s+(.*)$/); if (n) return `<span class="li" data-n="${n[1]}">${inline(n[2])}</span>`;
  if (/^\s*[-*•]\s+/.test(l)) return `<span class="li">${inline(l.replace(/^\s*[-*•]\s+/, ''))}</span>`;
  return `<span class="ln">${inline(l)}</span>`;
};
function md(t) {
  return String(t).split('```').map((p, i) => {
    if (i % 2 === 0) return p.split('\n').map(line1).join('');
    const nl = p.indexOf('\n'), lang = nl > -1 ? p.slice(0, nl).trim() : '', code = (nl > -1 ? p.slice(nl + 1) : p).replace(/\n$/, '');
    return `<div class="cb"><div class="cbh"><span>${esc(lang || 'code')}</span><button type="button" class="icon-btn sm" data-cc aria-label="Copy code">${icon('copy', 14)}</button></div><pre><code>${esc(code)}</code></pre></div>`;
  }).join('');
}
const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Could not copy', 'error'); } };

// ---------- quick chips ----------
const ASK = ['What should I watch next?', 'Describe my taste'];
$('quick').innerHTML = Object.keys(LOCAL).map(k => `<button type="button" class="chip loc" data-l="${esc(k)}">${k}</button>`).join('') + ASK.map(k => `<button type="button" class="chip" data-a="${esc(k)}">${k}</button>`).join('');
$('send').innerHTML = icon('chev', 18).replace('M6 9l6 6 6-6', 'M12 19V5M5 12l7-7 7 7');
$('hist').innerHTML = icon('history'); $('newchat').innerHTML = icon('plus');

// ---------- model: auto / fast / deep / id spesifik ----------
let mode = S.ai_model || 'auto', live = [], keyOk = null;
const short = id => id.split('/').pop();
const mlabel = () => { $('model').innerHTML = `<span>${mode === 'auto' ? 'Auto' : mode === 'fast' ? 'Fast' : mode === 'deep' ? 'Deep' : esc(short(mode))}</span>${icon('chev', 16)}`; };
mlabel();
const pickTier = q => (q.length > 160 || /recommend|rekomen|analis|analy|bandingkan|compare|jelaskan|explain|kenapa|why|ringkas|summar|taste|selera|mirip|similar/i.test(q)) ? 'deep' : 'fast';
$('model').onclick = e => openMenu(e.currentTarget, [{ v: 'auto', l: 'Auto (recommended)' }, { v: 'fast', l: 'Fast, saves tokens' }, { v: 'deep', l: 'Deep, smarter' }, ...live.map(m => ({ v: m.id, l: m.id }))], mode, async v => {
  mode = v; mlabel(); try { await saveSettings({ ai_model: v }); } catch { /* preferensi gagal disimpan, tetap berlaku sesi ini */ }
});
ai({ action: 'models' }).then(r => { live = r.models || []; }).catch(() => {});
ai({ action: 'status' }).then(r => { keyOk = !!(r.has_key && r.valid); if (!keyOk) showEmpty(); }).catch(() => {});

// ---------- percakapan (disimpan di app_settings, baris 'chats', hanya admin) ----------
let chats = [], cur = { id: crypto.randomUUID(), title: 'New chat', messages: [], updated: Date.now() };
const persist = async () => {
  if (!cur.messages.length) return;
  chats = [cur, ...chats.filter(c => c.id !== cur.id)].slice(0, 30);
  const { error } = await sb.from('app_settings').upsert({ id: 'chats', data: { items: chats }, updated_at: new Date().toISOString() });
  if (error) toast('History could not be saved', 'error');
};
sb.from('app_settings').select('data').eq('id', 'chats').maybeSingle().then(({ data }) => { chats = data?.data?.items || []; });

const chat = $('chat');
function showEmpty() {
  if (cur.messages.length) return;
  chat.innerHTML = `<div class="empty-ai"><h3>Ask about your library</h3><p>${keyOk === false ? 'Groq is not ready yet. Add a valid key in <a href="settings.html" style="text-decoration:underline">Settings</a>. The dotted chips already work without it.' : 'Questions are answered with a small summary of your data, not the whole database, so tokens last longer.'}</p></div>`;
}
const bubble = (m, i) => {
  const d = document.createElement('div'); d.className = 'msg ' + (m.role === 'user' ? 'u' : 'a') + (m.err ? ' err' : '');
  if (m.role === 'user') d.textContent = m.content;
  else d.innerHTML = `<div class="mdb">${m.html ?? md(m.content)}</div>${m.err ? '' : `<div class="acts"><button type="button" class="icon-btn" data-cp="${i}" aria-label="Copy response">${icon('copy', 14)}</button><span>${[m.model && short(m.model), m.tokens && m.tokens + ' tokens'].filter(Boolean).join(', ')}</span></div>`}`;
  return d;
};
function paint() {
  chat.innerHTML = ''; if (!cur.messages.length) return showEmpty();
  cur.messages.forEach((m, i) => chat.append(bubble(m, i))); chat.scrollTop = chat.scrollHeight;
}
chat.addEventListener('click', e => {
  const cp = e.target.closest('[data-cp]'); if (cp) return copy(cur.messages[+cp.dataset.cp].content);
  const cc = e.target.closest('[data-cc]'); if (cc) return copy(cc.closest('.cb').querySelector('code').textContent);
  const rt = e.target.closest('[data-retry]'); if (rt) { const q = rt.dataset.retry; cur.messages.pop(); cur.messages.pop(); paint(); ask(q); }
});

async function ask(q) {
  q = q.trim(); if (busy || !q) return;
  busy = true; $('send').disabled = true; $('q').value = ''; $('q').style.height = '';
  cur.messages.push({ role: 'user', content: q }); if (cur.messages.length === 1) cur.title = q.slice(0, 48);
  paint(); const w = document.createElement('div'); w.className = 'msg a'; w.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; chat.append(w); chat.scrollTop = chat.scrollHeight;
  const past = cur.messages.slice(-5, -1).filter(m => !m.err).map(m => ({ role: m.role, content: m.content.slice(0, 500) }));
  try {
    const r = await ai({ model: mode === 'auto' ? pickTier(q) : mode, max_tokens: 600, messages: [{ role: 'system', content: SYS + '\n\n' + context(q) }, ...past, { role: 'user', content: q }] });
    cur.messages.push({ role: 'assistant', content: r.reply || '(empty reply)', model: r.model, tokens: r.usage?.total_tokens });
    if (r.ratelimit?.remaining_tokens) $('meter').textContent = `${Number(r.ratelimit.remaining_tokens).toLocaleString()} tokens left this minute`;
    cur.updated = Date.now(); paint(); persist();
  } catch (err) {
    cur.messages.push({ role: 'assistant', err: true, content: err.message, html: `${esc(err.message === 'Failed to send a request to the Edge Function' ? 'Could not reach the AI service. Check your connection.' : err.message)}<div class="acts"><button type="button" class="btn ghost sm" data-retry="${esc(q)}">Try again</button></div>` });
    paint();
  }
  busy = false; $('send').disabled = false;
}

$('quick').onclick = e => {
  const l = e.target.closest('[data-l]'), a = e.target.closest('[data-a]');
  if (l) { cur.messages.push({ role: 'user', content: l.dataset.l }, { role: 'assistant', content: LOCAL[l.dataset.l](), model: null }); paint(); }
  else if (a) ask(a.dataset.a);
};
$('send').onclick = () => ask($('q').value);
$('q').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); ask($('q').value); } });
$('q').addEventListener('input', e => { e.target.style.height = 'auto'; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; });
$('newchat').onclick = () => { if (busy) return; cur = { id: crypto.randomUUID(), title: 'New chat', messages: [], updated: Date.now() }; $('meter').textContent = 'Your library, in plain language.'; paint(); };
$('hist').onclick = () => {
  const m = openModal(`<div class="m-head"><h3>History</h3><button type="button" class="icon-btn" data-x aria-label="Close">${icon('x')}</button></div><div class="m-body"><div class="hlist-c" id="hl"></div></div>`, { size: 'sm' });
  const hl = m.el.querySelector('#hl');
  const draw = () => { hl.innerHTML = chats.length ? chats.map(c => `<div class="hc"><button type="button" data-o="${c.id}" style="text-align:left"><b>${esc(c.title)}</b><span>${new Date(c.updated).toLocaleDateString()}, ${c.messages.length} messages</span></button><button type="button" class="icon-btn sm" data-d="${c.id}" aria-label="Delete conversation">${icon('trash', 14)}</button></div>`).join('') : '<p class="hint">No saved conversations yet.</p>'; };
  draw();
  hl.onclick = async e => {
    const o = e.target.closest('[data-o]'), d = e.target.closest('[data-d]');
    if (o) { cur = chats.find(c => c.id === o.dataset.o) || cur; paint(); m.close(); }
    if (d) { chats = chats.filter(c => c.id !== d.dataset.d); if (cur.id === d.dataset.d) { cur = { id: crypto.randomUUID(), title: 'New chat', messages: [], updated: Date.now() }; paint(); } draw();
      const { error } = await sb.from('app_settings').upsert({ id: 'chats', data: { items: chats }, updated_at: new Date().toISOString() }); if (error) toast('Could not delete', 'error'); }
  };
};
paint();
