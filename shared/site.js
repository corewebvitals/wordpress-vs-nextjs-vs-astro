// Fieldnote Outdoor: the one vanilla script of the WordPress and Astro builds (no framework, no imports).
// Next.js does the same in React client components and must render the same DOM (see "DOM contract" below).
//
// Every handler follows one rule for a good INP: change what the visitor sees first (badge, drawer, message), then
// yield to the main thread, then do the rest. Long lists are rendered in chunks with a yield in between.
//
// ---------------------------------------------------------------------------------------------------------------
// CART ADAPTER
// The cart UI talks to storage through one adapter. Astro (and Next.js) use the built-in `local` adapter
// (localStorage). WordPress defines `window.fieldnoteCartAdapter` BEFORE this script runs (the `store` adapter:
// WooCommerce Store API with a Cart-Token kept in localStorage); when it exists, it is used instead.
//
//   adapter.peek()                 -> Cart | null   sync, no request: the last known cart (for the header badge on
//                                                    every page load; `store` keeps a copy in localStorage)
//   adapter.load()                 -> Promise<Cart> the current cart (`store`: GET /wp-json/wc/store/v1/cart)
//   adapter.add(product, qty, size)-> Promise<Cart> product = { id, sku, name, price, url, image } from the page
//   adapter.update(key, qty)       -> Promise<Cart> qty 0 removes the line
//   adapter.remove(key)            -> Promise<Cart>
//   adapter.clear()                -> Promise<Cart> (the demo checkout empties the cart)
//   adapter.checkout(fields)       -> Promise<{ redirect }> optional: places a real order (the WordPress theme on
//                                                    another shop); the checkout form's fields by name. Without it the
//                                                    checkout is the demo.
//
//   Cart     = { items: CartItem[], count: number, subtotal: number,
//                shipping?: number | null, tax?: number, taxIncluded?: boolean, total?: number, currency?: Currency }
//              money in integer cents (EUR). Without total the UI computes shipping and total: free from €75, else
//              €4.95. With total (the WordPress theme on another shop) they are the shop's: shipping null = not known
//              yet, tax shown when there is any (taxIncluded: the prices include it), and
//              currency = { prefix, suffix, decimals, decimal, thousand }.
//   CartItem = { key: string, id: number, sku: string, name: string, url: string, image: string,
//                size: string | null, price: number, qty: number }
//              key is unique per line (local: "<id>|<size>"; store: the Store API item key).
//
// SEARCH API
// One server query per search, as a real shop does (Arjen, 2026-12-06: no cached search index in the browser, it
// doesn't scale to a real catalogue). /search/?q=... comes from the server with that query's results in the HTML
// (every build renders it on the server, in its own way: WordPress in PHP, Next.js a server component, Astro an
// on-demand route), marked [data-search-results][data-search-query="<q>"]; this script then doesn't ask again. A
// query typed on the page goes to the build's endpoint, named in [data-search-page][data-search-api] (WordPress a
// REST route with a real database query, Next.js a route handler, Astro its server, the last two with an artificial
// delay as long as the WordPress query), and is rendered here. This only pays because the search answers in tens of
// milliseconds: a slow search would hold the whole page back, and then rendering in the browser is the better choice.
//
//   GET <api>?q=<query>  -> { products: SearchProduct[], posts: SearchPost[] }   ranked, products first
//   The empty /search/ is a shell with skeleton cards (the server sends `No-Vary-Search: params=("q")`): focusing the
//   header search prerenders it, and the search that follows activates that prerender with its own ?q=, which this
//   script then searches.
//   SearchProduct = { id, sku, name, url, category, price, regularPrice: number|null, priceDisplay,
//                     regularPriceDisplay: string|null, inStock: boolean, hasSizes: boolean,
//                     image: { src, srcset, width, height, alt }, cartImage }
//   SearchPost    = { title, url, category, excerpt, dateDisplay, date, readingTime,
//                     image: { src, srcset, width, height, alt } }
//
// ---------------------------------------------------------------------------------------------------------------
// DOM CONTRACT (server-rendered hooks this script uses; all three builds print them the same way)
//   Header:   button[data-menu-open] (aria-controls="mobile-menu"), button[data-search-toggle], form.header-search,
//             a.cart-button[data-cart-open] (href = cart page) > span.cart-button__count[data-cart-count]
//             (badge: text = count, class "is-empty" when 0 = visibility hidden; the link's aria-label "Cart, N items")
//   Overlays: #mobile-menu.overlay.overlay--left and #mini-cart.overlay.overlay--right, closed = `inert` +
//             aria-hidden="true", open = class "is-open"; anything [data-overlay-close] inside closes it.
//             #mini-cart contains [data-mini-cart] (the list goes here), [data-cart-subtotal], [data-shipping-note].
//   Add:      button[data-add-to-cart] with data-id, data-sku, data-name, data-price (cents), data-url, data-image
//             (cards); form[data-buy-form] with the same data-* plus select[name=size] (when the product has sizes),
//             input[name=qty], p[data-buy-msg] (product page). Steppers: .qty > button[data-qty-step="-1"|"1"] + input.
//   Gallery:  [data-gallery] > .gallery__slide[data-slide=i] (all but one `hidden`) + button.gallery__thumb[data-thumb=i]
//   Cart:     div[data-cart-page][data-shop-url][data-checkout-url] (rendered here, min-height reserved in CSS)
//   Checkout: form[data-checkout-form] (+ [data-checkout-summary], [data-checkout-done] hidden, [data-checkout-msg])
//   Forms:    form[data-newsletter-form] > .form-msg; form[data-contact-form] + its next sibling [data-form-done].
//             Fields: .field > label + .input/.select/.textarea#id + p.field__error#<id>-error
//   Search:   [data-search-page][data-search-api] > form[data-search-form] input[name=q], [data-search-status],
//             [data-search-results] (server prints the results of ?q=, or skeleton cards)
// Markup this script renders (Next.js renders the same; helper classes from base.css: .item line item, .ofc, .r,
// .muted, .sm, .fx, .sb, .wr, .box, .pad, .split, .link-btn):
//   line item  li.item[data-key] > a(img.ofc.r) + div(a.item__name, p.muted.sm ...) + button.link-btn.muted.sm[data-cart-remove]
//   mini cart  ul.mini-cart__list > li.item (64 px picture); empty: p.mini-cart__empty.muted
//   cart page  div.split.cart-layout > ul.cart-lines.box > li.item (88 px), whose third part is
//              div.fx.wr.cart-line__controls(div.qty.qty--small(button[data-cart-qty="-1"], span.qty__value,
//              button[data-cart-qty="1"]), button.link-btn.muted.sm[data-cart-remove], p.cart-line__total)
//              + aside.cart-totals.box.pad(h2, dl.totals(div.fx.sb>dt+dd ×3, last .totals__total),
//              p.cart-totals__note.muted.sm, a.btn); empty: div.cart-empty.box > p + a.btn.btn--primary
//   checkout   ul.summary-lines > li.item(img.ofc.r, div(name, p.muted.sm), strong) + dl.totals
//   search     div > h2 + ul.product-grid.product-grid--4 > li.product-card (the same card as the server prints, with
//              <img> instead of <picture>); then div > h2 + ul.post-grid.post-grid--3 > li.post-card;
//              nothing found / no query: div.search-empty.box.muted > p
// ---------------------------------------------------------------------------------------------------------------

const yieldToMain = () =>
  globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((resolve) => setTimeout(resolve, 0));

const FREE_SHIPPING_FROM = 7500; // the same numbers as catalog.json "shipping"
const SHIPPING_COST = 495;
let currency = null; // the shop's money format, from the last cart that had one (only the WordPress theme on another shop)
const money = (cents) => {
  if (!currency) return `€${(cents / 100).toFixed(2)}`;
  const [whole, part] = (cents / 100).toFixed(currency.decimals).split('.');
  return `${cents < 0 ? '-' : ''}${currency.prefix}${whole.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, currency.thousand)}${part ? currency.decimal + part : ''}${currency.suffix}`;
};
const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const safeUrl = (url) => (/^(\/(?!\/)|https?:\/\/)/.test(String(url)) ? esc(url) : '#'); // never javascript: from storage
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// ---- The local cart adapter (Astro, Next.js) ------------------------------------------------------------------
const CART_KEY = 'fieldnote-cart';
const localCart = (() => {
  const clean = (i) => ({
    key: String(i.key), id: Number(i.id), sku: String(i.sku ?? ''), name: String(i.name ?? ''), url: String(i.url ?? ''),
    image: String(i.image ?? ''), size: i.size ? String(i.size) : null, price: Math.max(0, Math.round(Number(i.price) || 0)),
    qty: Math.min(99, Math.max(1, Math.round(Number(i.qty) || 1))),
  });
  const read = () => {
    try {
      const data = JSON.parse(localStorage.getItem(CART_KEY));
      return Array.isArray(data?.items) ? data.items.map(clean) : [];
    } catch {
      return [];
    }
  };
  const summary = (items) => ({
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotal: items.reduce((n, i) => n + i.qty * i.price, 0),
  });
  const save = (items) => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify({ v: 1, items }));
    } catch {} // private mode or full storage: the cart still works for this page
    return summary(items);
  };
  return {
    peek: () => summary(read()),
    load: async () => summary(read()),
    async add(product, qty, size) {
      const items = read();
      const key = `${product.id}|${size || ''}`;
      const line = items.find((i) => i.key === key);
      if (line) line.qty = Math.min(99, line.qty + qty);
      else items.push(clean({ ...product, key, size: size || null, qty }));
      return save(items);
    },
    async update(key, qty) {
      const items = read();
      const line = items.find((i) => i.key === key);
      if (line) line.qty = Math.min(99, qty);
      return save(qty > 0 ? items : items.filter((i) => i.key !== key));
    },
    remove: async (key) => save(read().filter((i) => i.key !== key)),
    clear: async () => save([]),
  };
})();
const cart = globalThis.fieldnoteCartAdapter || localCart;

const totalsOf = (c) => {
  const subtotal = c?.subtotal || 0;
  if (c && 'total' in c) return { subtotal, shipping: c.shipping ?? null, tax: c.tax || 0, taxIncluded: !!c.taxIncluded, total: c.total };
  const shipping = c?.shipping ?? (!c?.count || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST);
  return { subtotal, shipping, total: c?.total ?? subtotal + shipping };
};
const shippingNote = (c) => {
  if (!c?.count || 'total' in c) return '';
  const left = FREE_SHIPPING_FROM - c.subtotal;
  return left > 0 ? `Add ${money(left)} more for free shipping.` : 'Your order ships free.';
};
const shippingText = (t) => (t.shipping === null ? 'Calculated at checkout' : t.shipping ? money(t.shipping) : 'Free');
const lineMeta = (i) => [i.size ? `Size ${esc(i.size)}` : '', `${i.qty} × ${money(i.price)}`].filter(Boolean).join(' · ');

// ---- Header badge --------------------------------------------------------------------------------------------
const badge = $('[data-cart-count]');
const cartLink = $('[data-cart-open]');
function setBadge(c) {
  const count = c?.count || 0;
  if (badge) {
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.classList.toggle('is-empty', count === 0);
  }
  cartLink?.setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
}

// ---- Overlays: off-canvas menu and mini-cart drawer --------------------------------------------------------------
let lastFocus = null;
function openOverlay(overlay) {
  if (!overlay || overlay.classList.contains('is-open')) return;
  lastFocus = document.activeElement;
  overlay.removeAttribute('inert');
  overlay.setAttribute('aria-hidden', 'false');
  overlay.classList.add('is-open');
  $('[data-overlay-close].overlay__close, .overlay__close', overlay)?.focus({ preventScroll: true });
  $$(`[aria-controls="${overlay.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
}
function closeOverlay(overlay) {
  if (!overlay?.classList.contains('is-open')) return;
  overlay.classList.remove('is-open');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.setAttribute('inert', '');
  $$(`[aria-controls="${overlay.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  lastFocus?.focus?.({ preventScroll: true });
}
const menu = $('#mobile-menu');
const drawer = $('#mini-cart');
const header = $('.site-header');

// ---- Mini cart -------------------------------------------------------------------------------------------------
function renderMini(c) {
  if (!drawer) return;
  const list = $('[data-mini-cart]', drawer);
  const items = c?.items || [];
  list.innerHTML = items.length
    ? `<ul class="mini-cart__list">${items
        .map(
          (i) => `<li class="item" data-key="${esc(i.key)}"><a href="${safeUrl(i.url)}" tabindex="-1"><img class="ofc r" src="${safeUrl(i.image)}" alt="" width="64" height="64"></a><div><a class="item__name" href="${safeUrl(i.url)}">${esc(i.name)}</a><p class="muted sm">${lineMeta(i)}</p></div><button class="link-btn muted sm" type="button" data-cart-remove aria-label="Remove ${esc(i.name)}">Remove</button></li>`,
        )
        .join('')}</ul>`
    : '<p class="mini-cart__empty muted">Your cart is empty.</p>';
  $('[data-cart-subtotal]', drawer).textContent = money(c?.subtotal || 0);
  $('[data-shipping-note]', drawer).textContent = shippingNote(c);
}

// ---- Cart page -------------------------------------------------------------------------------------------------
const cartPage = $('[data-cart-page]');
let renderRun = 0;
async function renderCartPage(c) {
  if (!cartPage) return;
  const mine = ++renderRun;
  const items = c?.items || [];
  if (!items.length) {
    cartPage.innerHTML = `<div class="cart-empty box"><p>Your cart is empty.</p><a class="btn btn--primary" href="${safeUrl(cartPage.dataset.shopUrl)}">Go to the shop</a></div>`;
    return;
  }
  const t = totalsOf(c);
  const line = (i) =>
    `<li class="item" data-key="${esc(i.key)}"><a href="${safeUrl(i.url)}" tabindex="-1"><img class="ofc r" src="${safeUrl(i.image)}" alt="" width="88" height="88"></a><div><a class="item__name" href="${safeUrl(i.url)}">${esc(i.name)}</a>${i.size ? `<p class="muted sm">Size ${esc(i.size)}</p>` : ''}<p class="muted sm">${money(i.price)} each</p></div><div class="fx wr cart-line__controls"><div class="qty qty--small"><button type="button" data-cart-qty="-1" aria-label="One less ${esc(i.name)}">−</button><span class="qty__value" aria-label="Quantity">${i.qty}</span><button type="button" data-cart-qty="1" aria-label="One more ${esc(i.name)}">+</button></div><button class="link-btn muted sm" type="button" data-cart-remove aria-label="Remove ${esc(i.name)}">Remove</button><p class="cart-line__total">${money(i.price * i.qty)}</p></div></li>`;
  const totals = `<aside class="cart-totals box pad" aria-label="Order total"><h2>Order total</h2><dl class="totals"><div class="fx sb"><dt>Subtotal</dt><dd>${money(t.subtotal)}</dd></div><div class="fx sb"><dt>Shipping</dt><dd>${shippingText(t)}</dd></div>${t.tax ? `<div class="fx sb"><dt>${t.taxIncluded ? 'Including tax' : 'Tax'}</dt><dd>${money(t.tax)}</dd></div>` : ''}<div class="fx sb totals__total"><dt>Total</dt><dd>${money(t.total)}</dd></div></dl><p class="cart-totals__note muted sm">${shippingNote(c)}</p><a class="btn btn--primary btn--block" href="${safeUrl(cartPage.dataset.checkoutUrl)}">Proceed to checkout</a></aside>`;
  // The first 20 lines and the totals in one go (that is every cart in practice); the rest after a yield each.
  cartPage.innerHTML = `<div class="split cart-layout"><ul class="cart-lines box">${items.slice(0, 20).map(line).join('')}</ul>${totals}</div>`;
  const list = $('.cart-lines', cartPage);
  for (let start = 20; start < items.length; start += 20) {
    await yieldToMain();
    if (mine !== renderRun) return; // a newer render started
    list.insertAdjacentHTML('beforeend', items.slice(start, start + 20).map(line).join(''));
  }
}

// ---- Checkout summary ------------------------------------------------------------------------------------------
const checkout = $('[data-checkout-form]');
function renderSummary(c) {
  const box = $('[data-checkout-summary]');
  if (!box) return;
  const items = c?.items || [];
  const t = totalsOf(c);
  box.innerHTML = items.length
    ? `<ul class="summary-lines">${items
        .map(
          (i) => `<li class="item"><img class="ofc r" src="${safeUrl(i.image)}" alt="" width="56" height="56"><div>${esc(i.name)}<p class="muted sm">${lineMeta(i)}</p></div><strong>${money(i.price * i.qty)}</strong></li>`,
        )
        .join('')}</ul><dl class="totals"><div class="fx sb"><dt>Subtotal</dt><dd>${money(t.subtotal)}</dd></div><div class="fx sb"><dt>Shipping</dt><dd>${shippingText(t)}</dd></div>${t.tax ? `<div class="fx sb"><dt>${t.taxIncluded ? 'Including tax' : 'Tax'}</dt><dd>${money(t.tax)}</dd></div>` : ''}<div class="fx sb totals__total"><dt>Total</dt><dd>${money(t.total)}</dd></div></dl>`
    : `<p>Your cart is empty. <a href="${safeUrl(box.dataset.shopUrl)}">Go to the shop</a>.</p>`;
}

// ---- One place that shows a cart everywhere --------------------------------------------------------------------
function show(c) {
  if (c?.currency) currency = c.currency;
  setBadge(c);
  if (drawer?.classList.contains('is-open') || drawer?.dataset.rendered) renderMini(c);
  renderCartPage(c);
  renderSummary(c);
}
// Pages may be prerendered (speculation rules) or restored from the bfcache: read the cart again when the visitor
// actually sees the page. The badge comes from peek() (no request); the cart page and checkout load() the cart.
function refresh() {
  setBadge(cart.peek());
  if (cartPage || checkout || drawer?.classList.contains('is-open')) cart.load().then(show);
}

// ---- Product data from the page (never from user input) ----------------------------------------------------------
const productFrom = (el) => ({
  id: Number(el.dataset.id), sku: el.dataset.sku, name: el.dataset.name, price: Number(el.dataset.price),
  url: el.dataset.url, image: el.dataset.image,
});
async function addToCart(product, qty, size, button) {
  if (button) {
    button.dataset.label ??= button.textContent;
    button.textContent = 'Added';
    setTimeout(() => (button.textContent = button.dataset.label), 1500);
  }
  openOverlay(drawer); // the drawer is on screen in this frame; the list fills in as soon as the adapter answers
  drawer?.setAttribute('aria-busy', 'true');
  const c = await cart.add(product, qty, size);
  drawer.dataset.rendered = '1';
  drawer?.removeAttribute('aria-busy');
  show(c);
}

// ---- Forms -------------------------------------------------------------------------------------------------------
function validate(form) {
  let first = null;
  for (const el of form.elements) {
    if (!el.willValidate || !el.id) continue;
    const error = document.getElementById(`${el.id}-error`);
    const ok = el.checkValidity();
    el.setAttribute('aria-invalid', String(!ok));
    if (error) error.textContent = ok ? '' : el.dataset.error || el.validationMessage;
    if (!ok && !first) first = el;
  }
  first?.focus();
  return !first;
}

// ---- Search page -----------------------------------------------------------------------------------------------
const searchPage = $('[data-search-page]');
const searchApi = (api) => async (query) => {
  const res = await fetch(api + query);
  if (!res.ok) throw new Error(`search ${res.status}`);
  return res.json();
};
// The first row of results holds the LCP image: those load first
const productCard = (p, i) => {
  const badgeHtml = !p.inStock
    ? '<span class="badge">Out of stock</span>'
    : p.regularPrice
      ? '<span class="badge badge--sale">Sale</span>'
      : '';
  const price = p.regularPrice ? `<del>${esc(p.regularPriceDisplay)}</del> <ins>${esc(p.priceDisplay)}</ins>` : esc(p.priceDisplay);
  const action = !p.inStock
    ? `<a class="btn btn--secondary btn--small" href="${safeUrl(p.url)}">View product</a>`
    : p.hasSizes
      ? `<a class="btn btn--secondary btn--small" href="${safeUrl(p.url)}">Choose size</a>`
      : `<button class="btn btn--primary btn--small" type="button" data-add-to-cart data-id="${esc(p.id)}" data-sku="${esc(p.sku)}" data-name="${esc(p.name)}" data-price="${esc(p.price)}" data-url="${esc(p.url)}" data-image="${esc(p.cartImage)}">Add to cart</button>`;
  return `<li class="product-card"><a href="${safeUrl(p.url)}"><div class="product-card__media box ar1"><img class="ofc" src="${safeUrl(p.image.src)}" srcset="${esc(p.image.srcset)}" sizes="(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)" alt="${esc(p.image.alt)}" width="${esc(p.image.width)}" height="${esc(p.image.height)}"${i < 2 ? ' fetchpriority="high"' : ''} decoding="async">${badgeHtml}</div><p class="product-card__cat up muted">${esc(p.category)}</p><h3>${esc(p.name)}</h3></a><p class="price">${price}</p>${action}</li>`;
};
const postCard = (a) =>
  `<li class="post-card"><a class="box" href="${safeUrl(a.url)}"><img class="ofc ar32" src="${safeUrl(a.image.src)}" srcset="${esc(a.image.srcset)}" sizes="(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)" alt="${esc(a.image.alt)}" width="${esc(a.image.width)}" height="${esc(a.image.height)}" loading="lazy" decoding="async"><div class="g post-card__body"><p class="up accent">${esc(a.category)}</p><h3>${esc(a.title)}</h3><p class="muted">${esc(a.excerpt)}</p><p class="muted sm"><time datetime="${esc(a.date)}">${esc(a.dateDisplay)}</time> · ${esc(a.readingTime)} min read</p></div></a></li>`;

if (searchPage) {
  const search = searchApi(searchPage.dataset.searchApi);
  const form = $('[data-search-form]', searchPage);
  const input = form.elements.q;
  const status = $('[data-search-status]', searchPage);
  const results = $('[data-search-results]', searchPage);
  let run = 0;
  const empty = (text) => `<div class="search-empty box muted"><p>${text}</p></div>`;
  const runSearch = async (q) => {
    const mine = ++run;
    q = q.trim();
    if (!q) {
      status.textContent = '';
      results.innerHTML = empty('Search the shop and the journal: a product, a category or a topic.');
      return;
    }
    status.textContent = `Searching for “${q}”…`;
    let found;
    try {
      found = await search(`?q=${encodeURIComponent(q)}`);
    } catch {
      if (mine === run) status.textContent = 'Search is not available right now. Please try again.';
      return;
    }
    if (mine !== run) return; // a newer query is on its way
    const n = found.products.length + found.posts.length;
    status.textContent = n ? `${n} ${n === 1 ? 'result' : 'results'} for “${q}”` : `No results for “${q}”`;
    results.innerHTML = n
      ? (found.products.length
          ? `<div><h2>Products (${found.products.length})</h2><ul class="product-grid product-grid--4">${found.products.map((p, i) => productCard(p, i)).join('')}</ul></div>`
          : '') +
        (found.posts.length
          ? `<div><h2>From the journal (${found.posts.length})</h2><ul class="post-grid post-grid--3">${found.posts.map(postCard).join('')}</ul></div>`
          : '')
      : empty(`Nothing matches “${esc(q)}”. Try a shorter word, or browse the shop by category.`);
  };
  const start = () => {
    const q = new URLSearchParams(location.search).get('q') || '';
    input.value = q;
    // the server rendered this query's results already (once: a page restored from the bfcache searches again)
    const rendered = results.dataset.searchQuery;
    delete results.dataset.searchQuery;
    if (rendered !== undefined && rendered === q.trim()) return;
    runSearch(q);
  };
  // A prerendered /search/ has no query yet: it gets one when the visitor's search activates it
  if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
  else start();
  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const q = input.value.trim();
      history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname);
      runSearch(q);
    }, 200);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timer);
    const q = input.value.trim();
    history.replaceState(null, '', q ? `?q=${encodeURIComponent(q)}` : location.pathname);
    runSearch(q);
  });
  addEventListener('pageshow', (event) => event.persisted && start());
}

// ---- Header search: prerender /search/ as soon as the visitor starts a search --------------------------------
// One prerender of the empty /search/ page (its HTML is the same for every query); the search itself navigates to
// /search/?q=..., which activates it. Not on /search/ itself: that page searches in place.
const headerSearch = $('form.header-search');
if (headerSearch && !searchPage && HTMLScriptElement.supports?.('speculationrules')) {
  headerSearch.addEventListener('focusin', () => {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prerender: [{ source: 'list', urls: [headerSearch.action], expects_no_vary_search: 'params=("q")' }],
    });
    document.head.append(rules);
  }, { once: true });
}
headerSearch?.addEventListener('submit', (event) => {
  const q = headerSearch.elements.q.value.trim();
  if (!q || searchPage) return;
  event.preventDefault();
  location.assign(`${headerSearch.action}?q=${encodeURIComponent(q)}`);
});

// ---- Clicks: one listener for the whole page --------------------------------------------------------------------
document.addEventListener('click', async (event) => {
  const t = event.target;
  if (!(t instanceof Element)) return;

  if (t.closest('[data-menu-open]')) return openOverlay(menu);
  const closer = t.closest('[data-overlay-close]');
  if (closer) return closeOverlay(closer.closest('.overlay'));

  const toggle = t.closest('[data-search-toggle]');
  if (toggle) {
    const open = !header.classList.contains('is-search-open');
    header.classList.toggle('is-search-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) $('.header-search__input', header)?.focus();
    return;
  }

  const open = t.closest('[data-cart-open]');
  if (open && drawer && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
    event.preventDefault();
    openOverlay(drawer);
    renderMini(cart.peek()); // what we know now, then the fresh cart
    drawer.dataset.rendered = '1';
    cart.load().then(show);
    return;
  }

  const add = t.closest('[data-add-to-cart]');
  if (add) return addToCart(productFrom(add), 1, null, add);

  const step = t.closest('[data-qty-step]');
  if (step) {
    const input = $('input', step.closest('.qty'));
    input.value = String(Math.min(Number(input.max) || 10, Math.max(1, (Number(input.value) || 1) + Number(step.dataset.qtyStep))));
    return;
  }

  const thumb = t.closest('[data-thumb]');
  if (thumb) {
    const gallery = thumb.closest('[data-gallery]');
    $$('[data-slide]', gallery).forEach((s) => (s.hidden = s.dataset.slide !== thumb.dataset.thumb));
    $$('[data-thumb]', gallery).forEach((b) => b.setAttribute('aria-current', String(b === thumb)));
    return;
  }

  const lineEl = t.closest('[data-key]');
  if (lineEl && (t.closest('[data-cart-remove]') || t.closest('[data-cart-qty]'))) {
    const key = lineEl.dataset.key;
    const qtyBtn = t.closest('[data-cart-qty]');
    if (qtyBtn) {
      const value = $('.qty__value', lineEl);
      const qty = Number(value.textContent) + Number(qtyBtn.dataset.cartQty);
      value.textContent = String(Math.max(0, qty)); // the number changes in this frame
      show(await cart.update(key, qty));
    } else {
      lineEl.style.opacity = '0.4';
      show(await cart.remove(key));
    }
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  closeOverlay(drawer);
  closeOverlay(menu);
  if (header?.classList.contains('is-search-open')) {
    header.classList.remove('is-search-open');
    $('[data-search-toggle]')?.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target;
  if (form.matches('[data-buy-form]')) {
    event.preventDefault();
    const message = $('[data-buy-msg]', form);
    const size = form.elements.size;
    if (size && !size.value) {
      message.textContent = 'Choose a size first.';
      size.setAttribute('aria-invalid', 'true');
      size.focus();
      return;
    }
    size?.setAttribute('aria-invalid', 'false');
    message.textContent = '';
    const qty = Math.min(10, Math.max(1, Number(form.elements.qty?.value) || 1));
    return addToCart(productFrom(form), qty, size?.value || null, $('[type="submit"]', form));
  }
  if (form.matches('[data-newsletter-form]')) {
    event.preventDefault();
    const message = $('.form-msg', form);
    if (!form.elements.email.checkValidity()) {
      message.textContent = 'That does not look like an email address.';
      return;
    }
    message.textContent = 'Thanks! This is a demo, so nothing was sent.';
    form.reset();
    return;
  }
  if (form.matches('[data-contact-form]')) {
    event.preventDefault();
    if (!validate(form)) return;
    const done = form.nextElementSibling;
    form.hidden = true;
    done.hidden = false;
    done.focus();
    return;
  }
  if (form.matches('[data-checkout-form]')) {
    event.preventDefault();
    const message = $('[data-checkout-msg]', form);
    if (!validate(form)) return;
    const current = await cart.load();
    if (!current.count) {
      message.textContent = 'Your cart is empty: add something before you place the order.';
      return;
    }
    if (cart.checkout) {
      // A real order: WooCommerce creates it, then the browser goes to the payment provider or the order received page.
      const button = $('[type="submit"]', form);
      button.disabled = true;
      message.textContent = 'Placing your order…';
      try {
        location.href = (await cart.checkout(Object.fromEntries(new FormData(form)))).redirect;
      } catch (error) {
        message.textContent = error.message;
        button.disabled = false;
      }
      return;
    }
    const done = $('[data-checkout-done]');
    form.hidden = true;
    done.hidden = false;
    done.focus();
    scrollTo({ top: 0 });
    await yieldToMain(); // the confirmation is on screen; now empty the cart
    show(await cart.clear());
  }
});

document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.matches?.('[aria-invalid="true"]') && el.checkValidity()) {
    el.setAttribute('aria-invalid', 'false');
    const error = document.getElementById(`${el.id}-error`);
    if (error) error.textContent = '';
    const msg = el.form && $('[data-buy-msg]', el.form);
    if (msg) msg.textContent = '';
  }
});

// ---- Start, prerender activation, bfcache, other tabs ----------------------------------------------------------
refresh();
if (document.prerendering) document.addEventListener('prerenderingchange', refresh, { once: true });
addEventListener('pageshow', (event) => event.persisted && refresh());
addEventListener('storage', (event) => (event.key === null || event.key === CART_KEY) && refresh());
