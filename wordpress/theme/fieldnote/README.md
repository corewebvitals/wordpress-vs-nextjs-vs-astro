# Fieldnote: a fast WordPress + WooCommerce theme

This is the theme behind [How I Created the Fastest WordPress Theme in the World](https://www.corewebvitals.io/pagespeed/fastest-wordpress-theme):
a WooCommerce shop that scores 100 in PageSpeed Insights on mobile and is as fast as the same shop in Next.js and
Astro. The article explains every decision in it, step by step.

It is a proof of concept, about 98% done. Download it, read it, follow the reasoning in the article and make your
own theme from it, with your own checkout, cookie consent and analytics. It is not meant to be installed and left
as it is.

## Installing it

1. Upload `fieldnote.zip` in Appearance > Themes > Add New > Upload Theme, and activate it. WooCommerce must be
   active. The theme adds a Search page the first time you open the admin.
2. Hero image: Appearance > Customize > Home page hero. The hero's title and text are the site title and tagline.
3. Journal: pick a posts page in Settings > Reading. Without one, the journal links stay hidden.
4. Images uploaded before the theme: regenerate them (for example `wp media regenerate`), so they get the theme's
   sizes in AVIF.
5. Put a page cache in front of it (the article uses the Core Web Vitals plugin for the page cache and speculation
   rules), and a full-page edge cache at your CDN.

## How it is put together

- WooCommerce runs the shop on the server: products, prices, stock, tax, shipping, the cart and the orders. The
  theme prints every page itself and loads none of WooCommerce's front-end CSS or JavaScript.
- Every page is the same for every visitor, so it can come from the cache. What differs per visitor, the cart, is
  rendered in the browser through WooCommerce's Store API (`js/store-api.js`).
- `assets/` holds the two stylesheets, the icon map, the two fonts and `src/site.js`. On its first request the theme
  builds `assets/fieldnote.js` from the cart adapter and `site.js` (in the uploads folder when the theme folder can't
  be written).

## To do (yours)

- **Your payment provider.** The checkout places a real WooCommerce order through the Store API and then sends the
  buyer where WooCommerce says: the provider's payment page or the order received page. Payments that redirect work
  as they are, and so do bank transfer and cash on delivery. A provider that puts its own fields on the checkout
  page (card fields) needs its script and data added to `checkout()` in `js/store-api.js`.
- **Products with more than one option** (size and colour together): the product page offers the first one only.

On the Fieldnote demo shop (built by `wordpress/setup.sh`) the theme shows the demo's own texts and a demo checkout
that charges nothing.

MIT license.
