<?php
// /search/?q=...: the results of the page's own query are rendered here, in PHP, from the same database query as the
// search route (/wp-json/fieldnote/v1/search, see functions.php), with the same markup site.js renders: they are in the
// HTML and the first row's images load with it, without waiting for a script. The page cache skips ?q= (the plugin's
// bypass list), so every query runs WordPress, as a search does. Later queries, typed on the page, go to the search
// route and render in the browser (site.js). Without a query, or prerendered (the header search prerenders /search/,
// which gets its query on activation), the page is the shell with skeleton cards.
$fn_api    = wp_make_link_relative(rest_url('fieldnote/v1/search'));
$fn_q      = trim(sanitize_text_field(wp_unslash($_GET['q'] ?? '')));
$fn_found  = null;
if ($fn_q !== '') {
	$terms    = fn_search_terms($fn_q);
	$fn_found = ['products' => fn_search_products($terms), 'posts' => fn_search_posts($terms)];
}
get_header();
$fn_search = fn_page_url('search');
$fn_n      = $fn_found ? count($fn_found['products']) + count($fn_found['posts']) : 0;
$fn_status = $fn_found === null ? '' : ($fn_n ? sprintf('%d %s for “%s”', $fn_n, $fn_n === 1 ? 'result' : 'results', $fn_q) : sprintf('No results for “%s”', $fn_q));
?><div class="wrap" data-search-page data-search-api="<?php echo esc_attr($fn_api); ?>"><?php fn_breadcrumbs([['Home', fn_url()], ['Search']]); ?><header class="page-head g gs"><h1>Search</h1></header><form class="fx search-form" role="search" action="<?php echo esc_url($fn_search); ?>" method="get" data-search-form><label class="sr" for="search-q">Search products and journal</label><input class="input" id="search-q" type="search" name="q" placeholder="Boots, compass, rain…" autocomplete="off" value="<?php echo esc_attr($fn_q); ?>"><button class="btn btn--primary" type="submit">Search</button></form><p class="search-status muted" data-search-status role="status" aria-live="polite"><?php echo esc_html($fn_status); ?></p><div class="search-results g" data-search-results<?php if ($fn_found !== null) echo ' data-search-query="' . esc_attr($fn_q) . '"'; ?>><?php
if ($fn_found === null) {
	echo '<div aria-hidden="true"><ul class="product-grid product-grid--4">';
	echo str_repeat('<li class="product-card product-card--skeleton"><div class="product-card__media box ar1 skeleton"></div><p class="product-card__cat skeleton"></p><h3 class="skeleton"></h3><p class="price skeleton"></p><span class="btn btn--small skeleton"></span></li>', 8);
	echo '</ul></div>';
} elseif (!$fn_n) {
	echo '<div class="search-empty box muted"><p>Nothing matches “' . esc_html($fn_q) . '”. Try a shorter word, or browse the shop by category.</p></div>';
} else {
	if ($fn_found['products']) {
		echo '<div><h2>Products (' . count($fn_found['products']) . ')</h2><ul class="product-grid product-grid--4">';
		foreach ($fn_found['products'] as $i => $p) {
			fn_search_product_card($p, $i < 2);
		}
		echo '</ul></div>';
	}
	if ($fn_found['posts']) {
		echo '<div><h2>From the journal (' . count($fn_found['posts']) . ')</h2><ul class="post-grid post-grid--3">';
		foreach ($fn_found['posts'] as $a) {
			fn_search_post_card($a);
		}
		echo '</ul></div>';
	}
}
?></div></div><?php
get_footer();
