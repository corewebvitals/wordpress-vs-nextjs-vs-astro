<?php
// A static shell, the same HTML for every query (no ?q= in it: site.js fills the input), so the page cache and a
// prerender of /search/ can serve any search. The results come from one request to the search route
// (/wp-json/fieldnote/v1/search, see functions.php), rendered in the browser; the skeleton cards have the same size as
// real cards, so nothing moves when they arrive.
$fn_api = wp_make_link_relative(rest_url('fieldnote/v1/search'));
// With a query, the browser asks for the results while it reads the HTML: Caddy adds the preload header
// (Link: <api?query>), as it does for Astro, because the page cache serves /search/?q=... without running WordPress.
get_header();
$fn_search = fn_page_url('search');
?><div class="wrap" data-search-page data-search-api="<?php echo esc_attr($fn_api); ?>"><?php fn_breadcrumbs([['Home', fn_url()], ['Search']]); ?><header class="page-head g gs"><h1>Search</h1></header><form class="fx search-form" role="search" action="<?php echo esc_url($fn_search); ?>" method="get" data-search-form><label class="sr" for="search-q">Search products and journal</label><input class="input" id="search-q" type="search" name="q" placeholder="Boots, compass, rain…" autocomplete="off"><button class="btn btn--primary" type="submit">Search</button></form><p class="search-status muted" data-search-status role="status" aria-live="polite"></p><div class="search-results g" data-search-results><div aria-hidden="true"><ul class="product-grid product-grid--4"><?php
echo str_repeat('<li class="product-card product-card--skeleton"><div class="product-card__media box ar1 skeleton"></div><p class="product-card__cat skeleton"></p><h3 class="skeleton"></h3><p class="price skeleton"></p><span class="btn btn--small skeleton"></span></li>', 8);
?></ul></div></div></div><?php
get_footer();
