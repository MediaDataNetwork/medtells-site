(() => {
  const key = 'medtells-choice-v1';
  const welcome = 'medtells-welcome-played-v1';
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (value && value.until > Date.now() && typeof value.allow === 'boolean') return value;
    } catch {}
    return null;
  }
  function sync() {
    window.mtWelcomeAllowed = read()?.allow === true;
    if (!window.mtWelcomeAllowed) {
      try { localStorage.removeItem(welcome); } catch {}
    }
  }
  sync();
  window.addEventListener('storage', sync);
  const dialog = document.createElement('dialog');
  dialog.id = 'mt-cookie';
  dialog.setAttribute('aria-labelledby','mt-cookie-title');
  dialog.setAttribute('aria-describedby','mt-cookie-info');
  dialog.innerHTML = `<h2 id="mt-cookie-title">Your cookie choices</h2>
    <p id="mt-cookie-info">MEDTells uses browser storage for your choices and app features. With your permission, we’ll also remember when the homepage welcome has played so it won’t repeat.</p>
    <p>Optional storage stays off until you accept. We save your choice for 180 days on this browser. <a href="/privacy/#cookies">Privacy details</a></p>
    <p id="mt-current"></p>
    <div><button type="button">Necessary only</button><button type="button">Allow preferences</button></div>`;
  const link = document.createElement('button');
  link.type = 'button';
  link.id = 'mt-cookie-open';
  link.textContent = 'Cookie settings';
  const footer = document.querySelector('footer') || document.body;
  footer.append(link);
  document.body.append(dialog);
  function show() {
    const current = read();
    dialog.querySelector('#mt-current').textContent = current ? 'Current choice • ' + (current.allow ? 'Allow preferences' : 'Necessary only') : '';
    if (!dialog.open) dialog.showModal();
  }
  link.onclick = show;
  dialog.querySelectorAll('button').forEach((button, index) => {
    button.onclick = () => {
      try {
        localStorage.setItem(key, JSON.stringify({allow:index === 1, until:Date.now()+180*86400000}));
      } catch { link.textContent = 'Cookie settings (unable to save)'; }
      sync();
      dialog.close();
    };
  });
  if (!read() || location.hash === '#cookie-settings') show();
  window.addEventListener('hashchange', () => { if (location.hash === '#cookie-settings') show(); });
})();