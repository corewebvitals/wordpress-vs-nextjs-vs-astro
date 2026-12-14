// Fieldnote, WordPress: the cart adapter for shared/site.js (see the contract at the top of that file).
// Loaded before site.js in the same deferred file, so site.js finds it when it starts.
//
// CART: WooCommerce's own cart through the Store API. The pages come from the page cache and are the same for everyone,
// so nothing personal is in the HTML: the Store API's Cart-Token (kept in localStorage) says whose cart it is, and with
// that token no nonce is needed. Requests go without cookies (credentials: 'omit'), so WooCommerce never sets its cart
// cookies, which would make the page cache step aside. The last cart is kept in localStorage too: peek() reads it for
// the header badge without a request; the Store API is called on add, on opening the drawer, and on cart and checkout.
// On the demo shop shipping and the total are left out: site.js computes them (free from €75, otherwise €4.95),
// WooCommerce's shipping calculation is off. On another shop (the theme downloaded, REAL_ORDERS) the cart carries
// WooCommerce's own shipping, tax, total and money format, and checkout() places the order through the Store API.
//
// Search has no adapter: site.js asks the theme's search route (/wp-json/fieldnote/v1/search, see functions.php).
(() => {
  const STORE = '__STORE_API__';
  const REAL_ORDERS = '__REAL_ORDERS__' === 'yes'; // set by fn_assets(): no on the demo shop
  const TOKEN_KEY = 'fieldnote-cart-token';
  const CART_KEY = 'fieldnote-cart'; // the key site.js listens to across tabs
  const storage = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} },
  };
  const path = (url) => { try { const u = new URL(url, location.href); return u.pathname + u.search; } catch { return ''; } };
  const text = (html) => new DOMParser().parseFromString(String(html ?? ''), 'text/html').documentElement.textContent;
  const cents = (value, minor = 2) => Math.round(Number(value || 0) * 10 ** (2 - minor));

  const empty = { items: [], count: 0, subtotal: 0 };
  const toCart = (data) => {
    const minor = data.totals?.currency_minor_unit ?? 2;
    const items = (data.items || []).map((i) => ({
      key: String(i.key),
      id: Number(i.id),
      sku: String(i.sku || ''),
      name: text(i.name),
      url: path(i.permalink),
      image: path(i.images?.[0]?.thumbnail || ''),
      size: (i.variation || []).find((v) => /size/i.test(v.attribute))?.value ?? null,
      price: cents(i.prices?.price, i.prices?.currency_minor_unit ?? minor),
      qty: Number(i.quantity) || 0,
    }));
    const cart = { items, count: Number(data.items_count) || 0, subtotal: cents(data.totals?.total_items, minor) };
    if (!REAL_ORDERS) return cart;
    const t = data.totals || {};
    const n = (k) => cents(t[k], minor);
    // Prices shown with tax (the shop's setting, seen in the line prices): subtotal and shipping with tax, and the tax
    // as the part of the total that is tax.
    const lines = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const incl = Math.abs(lines - n('total_items') - n('total_items_tax')) < Math.abs(lines - n('total_items'));
    const plain = (s) => String(s ?? '').replace(/[<>&"']/g, ''); // the shop's own symbols, never markup
    return {
      ...cart,
      subtotal: n('total_items') + (incl ? n('total_items_tax') : 0),
      // null: not known until the address is (WooCommerce's "hide shipping costs until an address is entered")
      shipping: data.needs_shipping && !data.has_calculated_shipping ? null : n('total_shipping') + (incl ? n('total_shipping_tax') : 0),
      tax: n('total_tax'),
      taxIncluded: incl,
      total: n('total_price'),
      currency: {
        prefix: plain(t.currency_prefix), suffix: plain(t.currency_suffix), decimals: Number(t.currency_minor_unit ?? 2),
        decimal: t.currency_decimal_separator || '.', thousand: t.currency_thousand_separator ?? ',',
      },
    };
  };
  const EXTRA = ['shipping', 'tax', 'taxIncluded', 'total', 'currency']; // the REAL_ORDERS fields, kept with the last cart
  const save = (cart) => {
    storage.set(CART_KEY, JSON.stringify({ v: 'store-api', ...cart }));
    return cart;
  };
  const peek = () => {
    try {
      const c = JSON.parse(storage.get(CART_KEY));
      if (!Array.isArray(c?.items)) return empty;
      const cart = { items: c.items, count: Number(c.count) || 0, subtotal: Number(c.subtotal) || 0 };
      for (const k of EXTRA) if (REAL_ORDERS && k in c) cart[k] = c[k];
      return cart;
    } catch {
      return empty;
    }
  };

  // One request at a time, in order: the Cart-Token of one answer is the one the next request sends.
  let queue = Promise.resolve();
  const request = (method, route, body) => {
    const run = () => send(method, route, body);
    queue = queue.then(run, run);
    return queue;
  };
  async function send(method, route, body, retried = false) {
    let token = storage.get(TOKEN_KEY);
    if (!token && method !== 'GET') {
      await send('GET', 'cart'); // a GET needs no token and answers with one
      token = storage.get(TOKEN_KEY);
    }
    const headers = { Accept: 'application/json' };
    if (token) headers['Cart-Token'] = token;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(STORE + route, { method, headers, credentials: 'omit', body: body ? JSON.stringify(body) : undefined });
    const fresh = res.headers.get('Cart-Token');
    if (fresh) storage.set(TOKEN_KEY, fresh);
    if ((res.status === 401 || res.status === 403) && token && !retried) {
      storage.set(TOKEN_KEY, null); // expired or unknown token: start a new cart
      return send(method, route, body, true);
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      // e.g. out of stock: keep showing the cart as it is
      if (data?.data?.cart && route !== 'checkout') return save(toCart(data.data.cart));
      // "Invalid parameter(s): billing_address" says which part, data.params says what is wrong with it
      const why = [...new Set(Object.values(data?.data?.params || {}).map(String))];
      throw new Error(why.length ? why.join(' ') : data?.message || `Store API ${res.status}`);
    }
    return data;
  }
  const cartCall = async (method, route, body) => {
    try {
      const data = await request(method, route, body);
      return Array.isArray(data?.items) && data.totals ? save(toCart(data)) : data;
    } catch {
      return peek();
    }
  };

  // load(): the last known cart at once, then the Store API's. The cart page and the checkout summary render in the same
  // frame as the page (as in the other builds, whose cart is in localStorage), so the footer never moves when the answer
  // comes in. When the answer differs from what is shown, site.js is told the same way another tab would tell it (a
  // storage event for its cart key), and renders it. Without a known cart it waits for the answer.
  let answered = 0;
  const load = () => {
    if (Date.now() - answered < 2000) return Promise.resolve(peek()); // just asked: this is the Store API's cart
    const shown = storage.get(CART_KEY);
    const fresh = cartCall('GET', 'cart').then((cart) => {
      answered = Date.now();
      if (shown !== null && storage.get(CART_KEY) !== shown) dispatchEvent(new StorageEvent('storage', { key: CART_KEY }));
      return cart;
    });
    return shown === null ? fresh : Promise.resolve(peek());
  };

  // The attribute a sized product varies by, from its buy form (WooCommerce matches the variation by it).
  const attributeOf = (id) => document.querySelector(`form[data-buy-form][data-id="${Number(id)}"]`)?.dataset.attribute || 'Size';

  // The order (REAL_ORDERS only), from the checkout form's fields. Resolves to { redirect }: the payment provider's page
  // or the order received page; rejects with WooCommerce's message (a missing field, no shipping to that country).
  async function checkout(f) {
    const address = {
      first_name: f['first-name'], last_name: f['last-name'], address_1: f.street, city: f.city, state: f.state || '',
      postcode: f.postcode, country: f.country, phone: f.phone || '',
    };
    const data = await request('POST', 'checkout', {
      billing_address: { ...address, email: f.email },
      shipping_address: address,
      payment_method: f.payment || '',
    });
    const result = data?.payment_result;
    if (!result || !['success', 'pending'].includes(result.payment_status) || !result.redirect_url) {
      const detail = (result?.payment_details || []).find((d) => d.key === 'message')?.value;
      throw new Error(detail || data?.message || 'The order could not be placed. Please try again.');
    }
    save(empty); // WooCommerce emptied the cart with the order
    return { redirect: result.redirect_url };
  }

  globalThis.fieldnoteCartAdapter = {
    ...(REAL_ORDERS ? { checkout } : {}),
    peek,
    load,
    add: (product, qty, size) =>
      cartCall('POST', 'cart/add-item', {
        id: Number(product.id),
        quantity: qty,
        ...(size ? { variation: [{ attribute: attributeOf(product.id), value: String(size) }] } : {}),
      }),
    update: (key, qty) =>
      qty > 0 ? cartCall('POST', 'cart/update-item', { key, quantity: Math.min(99, qty) }) : cartCall('POST', 'cart/remove-item', { key }),
    remove: (key) => cartCall('POST', 'cart/remove-item', { key }),
    async clear() {
      await cartCall('DELETE', 'cart/items');
      return cartCall('GET', 'cart');
    },
  };
})();
