(() => {
  const { SUPABASE_URL, SUPABASE_KEY, APP_PAGE } = window.APP_CONFIG;
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  const card = $('card'), lock = $('lock'), form = $('form'), err = $('error');
  const btn = $('submit'), label = $('submit-label');

  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function unlock(returning) {
    $('title').textContent = returning ? 'Welcome back' : 'Unlocked';
    $('sub').textContent = 'Opening your archive…';
    lock.classList.add('open');
    document.body.classList.add('open');
    await wait(reduced ? 50 : 650);
    card.classList.add('leaving');
    await wait(reduced ? 50 : 420);
    location.replace(APP_PAGE);
  }

  function fail(msg) {
    err.textContent = msg;
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    btn.disabled = false; btn.classList.remove('loading'); label.textContent = 'Sign in';
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.textContent = '';
    const email = $('email').value.trim(), password = $('password').value;
    if (!email || !password) return fail('Enter your email and password.');
    btn.disabled = true; btn.classList.add('loading'); label.textContent = 'Signing in';
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      const m = (error.message || '').toLowerCase();
      if (m.includes('invalid')) return fail('Email or password is incorrect.');
      if (m.includes('rate') || error.status === 429) return fail('Too many attempts. Wait a minute and try again.');
      if (m.includes('fetch') || m.includes('network')) return fail('No connection. Check your internet and retry.');
      return fail('Could not sign in. Try again.');
    }
    unlock(false);
  });

  $('toggle').addEventListener('click', () => {
    const p = $('password'), show = p.type === 'password';
    p.type = show ? 'text' : 'password';
    $('toggle').setAttribute('aria-pressed', String(show));
    $('toggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  sb.auth.getSession().then(({ data }) => { if (data.session) unlock(true); });
})();
