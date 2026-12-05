// Fieldnote: the vanilla JavaScript used by the WordPress and Astro builds.
// (Next.js does the same three things in React client components.)
//
// Every handler follows the same rule for a good INP: change what the visitor
// sees first, then yield to the main thread so the browser can paint, and only
// then do the rest.

const yieldToMain = () =>
  globalThis.scheduler?.yield
    ? globalThis.scheduler.yield()
    : new Promise((resolve) => setTimeout(resolve, 0));

// 1. Mobile menu
const toggle = document.querySelector('.menu-toggle');
if (toggle) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('nav-open', open);
  });
}

// 2. Archive filter: category buttons and a search box
const filters = document.querySelector('.filters');
if (filters) {
  const buttons = [...filters.querySelectorAll('button[data-filter]')];
  const search = filters.querySelector('input[type="search"]');
  const cards = [...document.querySelectorAll('.cards .card')];
  const count = document.querySelector('.count');
  const empty = document.querySelector('.empty');
  const text = cards.map((card) => card.textContent.toLowerCase());
  let category = 'all';
  let run = 0;

  const apply = async () => {
    const mine = ++run;
    await yieldToMain(); // let the pressed button or the typed letter paint first
    if (mine !== run) return; // a newer input came in; skip this one

    const query = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((card, i) => {
      const match =
        (category === 'all' || card.dataset.category === category) &&
        (!query || text[i].includes(query));
      card.hidden = !match;
      if (match) shown++;
    });
    count.textContent = `${shown} ${shown === 1 ? 'article' : 'articles'}`;
    empty.hidden = shown > 0;

    await yieldToMain(); // the address bar can wait
    history.replaceState(null, '', category === 'all' ? location.pathname : `#${category}`);
  };

  const choose = (value) => {
    category = buttons.some((b) => b.dataset.filter === value) ? value : 'all';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === category)));
  };

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    choose(button.dataset.filter);
    apply();
  });
  search.addEventListener('input', apply);

  if (location.hash) {
    choose(location.hash.slice(1));
    apply();
  }
}

// 3. Newsletter form (a demo: nothing is sent)
const form = document.querySelector('.signup form');
if (form) {
  const message = form.querySelector('.signup-msg');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = form.elements.email;
    if (!email.checkValidity()) {
      message.textContent = 'That does not look like an email address.';
      return;
    }
    message.textContent = 'Thanks! This is a demo, so nothing was sent.';
    form.reset();
    await yieldToMain(); // feedback is on screen; the bookkeeping can wait
    localStorage.setItem('fieldnote-signup', new Date().toISOString());
  });
}
