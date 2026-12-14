<?php
/**
 * Template helpers: URLs, images, prices, and the parts every page shares (product card, post card, breadcrumbs,
 * pagination, sidebars, form fields). Each prints the same markup as the Astro component of the same name.
 */

// ---- URLs ------------------------------------------------------------------------------------------------------------
/** Root-relative, like the other builds ("/wordpress/shop/"): the same HTML on every host the site is reached on. */
function fn_rel(string $url): string {
	return wp_make_link_relative($url);
}

/** A path under the site: fn_url('shop/') = "/wordpress/shop/". */
function fn_url(string $path = ''): string {
	return fn_rel(home_url('/' . ltrim($path, '/')));
}

function fn_page_url(string $slug): string {
	$page = get_page_by_path($slug);
	return $page ? fn_rel(get_permalink($page)) : fn_url("$slug/");
}

function fn_shop_url(int $page = 1): string {
	$base = fn_rel(get_permalink(wc_get_page_id('shop')));
	return $page > 1 ? $base . "page/$page/" : $base;
}

/** The URL of a page by its slug, or null when this shop has no such page (the theme then leaves the link out). */
function fn_page_link(string $slug): ?string {
	return fn_demo() || get_page_by_path($slug) ? fn_page_url($slug) : null;
}

/** Whether the shop has a journal: a posts page (Settings > Reading). */
function fn_has_journal(): bool {
	return (bool) get_option('page_for_posts');
}

function fn_journal_url(int $page = 1): string {
	if (!fn_has_journal()) {
		return fn_url(); // no posts page: the links to it are left out; this only keeps a stray one harmless
	}
	$base = fn_rel(get_permalink((int) get_option('page_for_posts')));
	return $page > 1 ? $base . "page/$page/" : $base;
}

function fn_term_url(WP_Term $term): string {
	return fn_rel(get_term_link($term));
}

// ---- Site data -------------------------------------------------------------------------------------------------------
/**
 * True on the Fieldnote demo shop, whose content and texts setup.sh imports (the fn_site option). The demo's own parts
 * (its texts, the newsletter forms, the photo credits, the demo checkout, the shipping rule in the browser) show only
 * there. The theme installed on another shop leaves them out, shows that shop's name, categories, prices and totals, and
 * its checkout places a real WooCommerce order.
 */
function fn_demo(): bool {
	static $demo = null;
	return $demo ??= (bool) get_option('fn_site');
}

function fn_site(string $key) {
	static $site = null;
	$site ??= (array) get_option('fn_site', []);
	return $site[$key] ?? null;
}

/** @return WP_Term[] the shop's categories, in the catalog's order */
function fn_product_categories(): array {
	static $terms = null;
	return $terms ??= fn_demo()
		? get_terms(['taxonomy' => 'product_cat', 'hide_empty' => false, 'orderby' => 'meta_value_num', 'meta_key' => 'order'])
		// another shop: its top-level categories with products, in WooCommerce's own order, without "Uncategorized"
		: get_terms(['taxonomy' => 'product_cat', 'hide_empty' => true, 'parent' => 0, 'exclude' => [(int) get_option('default_product_cat')]]);
}

/** @return WP_Term[] the journal's categories */
function fn_journal_categories(): array {
	static $terms = null;
	if ($terms === null) {
		$order = array_map('strtolower', array_keys((array) fn_site('journal')));
		$terms = get_terms(['taxonomy' => 'category', 'hide_empty' => false]);
		usort($terms, fn($a, $b) => array_search($a->slug, $order, true) <=> array_search($b->slug, $order, true));
	}
	return $terms;
}

function fn_product_category(WC_Product $product): ?WP_Term {
	$terms = get_the_terms($product->get_id(), 'product_cat');
	return is_array($terms) ? $terms[0] : null;
}

function fn_post_category(WP_Post $post): ?WP_Term {
	return get_the_category($post->ID)[0] ?? null;
}

/** @return WC_Product[] */
function fn_products(array $args): array {
	return wc_get_products(array_merge(['status' => 'publish', 'limit' => -1, 'orderby' => 'menu_order', 'order' => 'ASC'], $args));
}

function fn_featured(int $limit): array {
	return fn_products(['featured' => true, 'limit' => $limit]);
}

function fn_product_by_slug(string $slug): ?WC_Product {
	$post = get_page_by_path($slug, OBJECT, 'product');
	return $post ? wc_get_product($post) : null;
}

// ---- Titles and descriptions -----------------------------------------------------------------------------------------
function fn_document_title(): string {
	$name  = get_bloginfo('name');
	$paged = max(1, (int) get_query_var('paged'));
	$title = match (true) {
		is_front_page()                  => null,
		is_404()                         => 'Page not found',
		is_shop()                        => 'Shop' . ($paged > 1 ? " – page $paged" : ''),
		is_home()                        => 'Journal' . ($paged > 1 ? " – page $paged" : ''),
		is_product_category(), is_category() => single_term_title('', false),
		default                          => get_the_title(get_queried_object_id()),
	};
	return esc_html($title === null ? "$name – " . get_bloginfo('description') : "$title – $name");
}

function fn_description(): string {
	$paged = max(1, (int) get_query_var('paged'));
	if (is_shop()) {
		global $wp_query;
		if (fn_demo()) {
			return $paged > 1
				? "Page $paged of {$wp_query->max_num_pages} of the Fieldnote shop."
				: 'Every product in the Fieldnote shop: footwear, backpacks, jackets, camping, navigation and accessories.';
		}
	}
	if (is_home()) {
		global $wp_query;
		return $paged > 1 ? "Page $paged of {$wp_query->max_num_pages} of the Fieldnote journal." : (string) get_post_meta((int) get_option('page_for_posts'), 'fn_description', true);
	}
	if (is_product_category() || is_category()) {
		return term_description() ? wp_strip_all_tags(term_description()) : '';
	}
	if (is_product()) {
		return wc_get_product(get_queried_object_id())->get_short_description();
	}
	if (is_singular('post')) {
		return get_post_field('post_excerpt', get_queried_object_id());
	}
	if (is_cart()) {
		return 'The products in your cart.';
	}
	if (is_checkout()) {
		return 'Your details and your order.';
	}
	if (is_page() && !is_front_page()) {
		$d = get_post_meta(get_queried_object_id(), 'fn_description', true);
		if ($d) {
			return $d;
		}
	}
	return (string) (fn_demo() ? fn_site('intro') : get_bloginfo('description'));
}

// ---- Images ----------------------------------------------------------------------------------------------------------
/**
 * The AVIF candidates of an attachment for the given width steps: the sub-sizes at those widths, plus the full size when
 * it is AVIF and no wider than the largest step (as Astro offers an image's own width as its last step).
 * @return array{src: string, srcset: string, width: int, height: int}
 */
function fn_srcset(int $id, array $widths): array {
	static $cache = [];
	$key = $id . ':' . implode(',', $widths);
	if (isset($cache[$key])) {
		return $cache[$key];
	}
	$meta = wp_get_attachment_metadata($id);
	if (!$meta) {
		return $cache[$key] = ['src' => '', 'srcset' => '', 'width' => 0, 'height' => 0, 'type' => 'image/avif'];
	}
	$base   = fn_rel(trailingslashit(dirname(wp_get_attachment_url($id))));
	$full_w = (int) $meta['width'];
	// AVIF; on a server that can't make AVIF, the sub-sizes are in the original's format, and those are used instead.
	$type = 'image/avif';
	foreach ([true, false] as $avif) {
		$found = [];
		foreach ($meta['sizes'] ?? [] as $size) {
			$ratio_ok = abs($size['width'] / max(1, $size['height']) - $full_w / max(1, $meta['height'])) < 0.02;
			$mime     = $size['mime-type'] ?? '';
			if ($ratio_ok && ($avif ? $mime === 'image/avif' : $mime !== 'image/avif') && in_array((int) $size['width'], $widths, true) && $size['width'] < $full_w) {
				$found[(int) $size['width']] = $base . $size['file'];
				$type = $mime;
			}
		}
		if ($avif ? str_ends_with($meta['file'], '.avif') : !$found || !str_ends_with($meta['file'], '.avif')) {
			if ($full_w <= max($widths) || !$found) { // the image's own width as the last step; alone when it has no sub-sizes yet
				$found[$full_w] = $base . basename($meta['file']);
				$type = $avif ? $type : (wp_check_filetype($meta['file'])['type'] ?: $type);
			}
		}
		if ($found) {
			break;
		}
	}
	ksort($found);
	$srcset = implode(', ', array_map(fn($w, $url) => "$url {$w}w", array_keys($found), $found));
	// src for browsers without srcset: the largest candidate up to 1024 px
	$src = '';
	foreach ($found as $w => $url) {
		if ($src === '' || $w <= 1024) {
			$src = $url;
		}
	}
	return $cache[$key] = ['src' => $src, 'srcset' => $srcset, 'width' => $full_w, 'height' => (int) $meta['height'], 'type' => $type];
}

/** The image data the search page needs (Store API extension and REST field). */
function fn_image_data(int $id, array $widths): array {
	$s = fn_srcset($id, $widths);
	return ['src' => $s['src'], 'srcset' => $s['srcset'], 'width' => $s['width'], 'height' => $s['height'], 'alt' => fn_alt($id)];
}

function fn_alt(int $id): string {
	return (string) get_post_meta($id, '_wp_attachment_image_alt', true);
}

/**
 * <img> with srcset, sizes, real width/height, and lazy, eager or high priority. $alt null = the attachment's alt text.
 * One AVIF srcset (WordPress makes one format); the other builds wrap the same in <picture> with a JPEG fallback.
 */
function fn_img(int $id, string $sizes, array $opts = []): string {
	$s     = fn_srcset($id, $opts['widths'] ?? FN_WIDTHS);
	$alt   = $opts['alt'] ?? fn_alt($id);
	$attrs = [
		'src' => $s['src'], 'srcset' => $s['srcset'], 'sizes' => $sizes, 'alt' => $alt,
		'loading' => !empty($opts['eager']) || !empty($opts['priority']) ? 'eager' : 'lazy',
		'fetchpriority' => !empty($opts['priority']) ? 'high' : null,
		'decoding' => 'async', 'width' => $s['width'], 'height' => $s['height'], 'class' => $opts['class'] ?? null,
	];
	$html = '<img';
	foreach ($attrs as $name => $value) {
		if ($value !== null) {
			$html .= sprintf(' %s="%s"', $name, esc_attr((string) $value));
		}
	}
	return $html . '>';
}

function fn_cart_image(WC_Product $product): string {
	return fn_rel((string) wp_get_attachment_image_url((int) $product->get_image_id(), 'woocommerce_thumbnail'));
}

// ---- Money -----------------------------------------------------------------------------------------------------------
/** WooCommerce's currency settings (EUR, symbol left, 2 decimals) without its HTML wrapper: "€159.00". */
function fn_money(int $cents): string {
	$symbol = html_entity_decode(get_woocommerce_currency_symbol(), ENT_QUOTES, 'UTF-8');
	$amount = number_format($cents / 100, wc_get_price_decimals(), wc_get_price_decimal_separator(), wc_get_price_thousand_separator());
	return match (get_option('woocommerce_currency_pos')) {
		'right'       => $amount . $symbol,
		'right_space' => "$amount $symbol",
		'left_space'  => "$symbol $amount",
		default       => $symbol . $amount,
	};
}

/** @return array{price: int, regular: int|null} in cents; regular only when the product is on sale */
function fn_prices(WC_Product $p): array {
	if ($p instanceof WC_Product_Variable) {
		$price   = (float) $p->get_variation_price('min');
		$regular = (float) $p->get_variation_regular_price('min');
	} else {
		$price   = (float) $p->get_price();
		$regular = (float) $p->get_regular_price();
	}
	$cents = (int) round($price * 100);
	$reg   = (int) round($regular * 100);
	return ['price' => $cents, 'regular' => $reg > $cents ? $reg : null];
}

function fn_price(WC_Product $p, string $class = ''): void {
	$pr = fn_prices($p);
	printf('<p class="%s">', esc_attr(trim("price $class")));
	if ($pr['regular'] !== null) {
		printf('<del>%s</del> <ins>%s</ins>', esc_html(fn_money($pr['regular'])), esc_html(fn_money($pr['price'])));
	} else {
		echo esc_html(fn_money($pr['price']));
	}
	echo '</p>';
}

// ---- Shared parts ----------------------------------------------------------------------------------------------------
/** SVG icons from the one sprite (icons.svg, <use>), stroke, 24x24. The same paths in all three builds. */
function fn_icon(string $name, int $width = 24, int $height = 24, ?string $label = null): string {
	$a11y = $label === null ? 'aria-hidden="true"' : sprintf('role="img" aria-label="%s"', esc_attr($label));
	return sprintf('<svg width="%d" height="%d" %s><use href="%s#%s"></use></svg>', $width, $height, $a11y, esc_url(fn_sprite()), esc_attr($name));
}

/** The icon map (shared/icons.svg, one <symbol> per icon), root-relative with its content hash. */
function fn_sprite(): string {
	[$url, $ver] = fn_assets()['icons.svg'];
	return fn_rel($url) . '?ver=' . $ver;
}

/** @param array<array{0: string, 1?: string}> $items [name, href] pairs; the last one without href */
function fn_breadcrumbs(array $items): void {
	echo '<nav class="breadcrumbs muted sm" aria-label="Breadcrumb"><ol class="fx wr">';
	foreach ($items as $item) {
		echo isset($item[1])
			? sprintf('<li><a href="%s">%s</a></li>', esc_url($item[1]), esc_html($item[0]))
			: sprintf('<li><span aria-current="page">%s</span></li>', esc_html($item[0]));
	}
	echo '</ol></nav>';
}

function fn_pagination(int $current, int $total, callable $href, string $label): void {
	if ($total <= 1) {
		return;
	}
	printf('<nav class="pagination" aria-label="%s"><ul class="fx wr">', esc_attr($label));
	if ($current > 1) {
		printf('<li><a href="%s" rel="prev">Previous</a></li>', esc_url($href($current - 1)));
	}
	for ($n = 1; $n <= $total; $n++) {
		echo $n === $current
			? "<li><span aria-current=\"page\">$n</span></li>"
			: sprintf('<li><a href="%s">%d</a></li>', esc_url($href($n)), $n);
	}
	if ($current < $total) {
		printf('<li><a href="%s" rel="next">Next</a></li>', esc_url($href($current + 1)));
	}
	echo '</ul></nav>';
}

function fn_newsletter(string $id): void {
	?><form class="fx wr newsletter-form" data-newsletter-form novalidate><label class="sr" for="<?php echo esc_attr($id); ?>">Email address</label><input class="input" type="email" id="<?php echo esc_attr($id); ?>" name="email" placeholder="you@example.com" autocomplete="email" required><button class="btn" type="submit">Subscribe</button><p class="form-msg" role="status" aria-live="polite"></p></form><?php
}

/** One form field: label, control, and a reserved line for its error (no shift when an error appears). */
function fn_field(array $f): void {
	$f += ['name' => $f['id'], 'type' => 'text', 'as' => 'input', 'autocomplete' => null, 'required' => true, 'full' => false, 'error' => null, 'options' => [], 'value' => null];
	$common = sprintf(' id="%s" name="%s"', esc_attr($f['id']), esc_attr($f['name']))
		. ($f['required'] ? ' required' : '')
		. ($f['autocomplete'] ? sprintf(' autocomplete="%s"', esc_attr($f['autocomplete'])) : '')
		. sprintf(' aria-describedby="%s-error"', esc_attr($f['id']))
		. ($f['error'] ? sprintf(' data-error="%s"', esc_attr($f['error'])) : '');
	printf('<div class="field g%s"><label for="%s">%s%s</label>', $f['full'] ? ' field--full' : '', esc_attr($f['id']), esc_html($f['label']), $f['required'] ? '' : ' (optional)');
	if ($f['as'] === 'textarea') {
		echo "<textarea class=\"textarea\"$common></textarea>";
	} elseif ($f['as'] === 'select') {
		echo "<select class=\"select\"$common>";
		foreach ($f['options'] as $k => $o) { // a list, or value => label (country codes)
			$v = is_string($k) ? $k : $o;
			printf('<option value="%s"%s>%s</option>', esc_attr($v), $v === $f['value'] ? ' selected' : '', esc_html($o));
		}
		echo '</select>';
	} else {
		printf('<input class="input" type="%s"%s>', esc_attr($f['type']), $common);
	}
	printf('<p class="field__error" id="%s-error"></p></div>', esc_attr($f['id']));
}

/**
 * The product card (shop, category, home, related, "Gear for this"). $priority: the page's LCP candidates (eager +
 * fetchpriority high); $eager: the first row(s), eager without priority; the rest lazy.
 */
function fn_product_card(WC_Product $p, bool $priority = false, bool $eager = false): void {
	$href     = fn_rel(get_permalink($p->get_id()));
	$cat      = fn_product_category($p);
	$in_stock = $p->is_in_stock();
	$sizes    = $p instanceof WC_Product_Variable;
	$prices   = fn_prices($p);
	?><li class="product-card"><a href="<?php echo esc_url($href); ?>"><div class="product-card__media box ar1"><?php
		echo fn_img((int) $p->get_image_id(), FN_CARD_SIZES, ['priority' => $priority, 'eager' => $eager, 'class' => 'ofc']);
		if (!$in_stock) {
			echo '<span class="badge">Out of stock</span>';
		} elseif ($prices['regular'] !== null) {
			echo '<span class="badge badge--sale">Sale</span>';
		}
	?></div><p class="product-card__cat up muted"><?php echo esc_html($cat?->name ?? ''); ?></p><h3><?php echo esc_html($p->get_name()); ?></h3></a><?php fn_price($p); ?><?php
		if (!$in_stock) {
			printf('<a class="btn btn--secondary btn--small" href="%s">View product</a>', esc_url($href));
		} elseif ($sizes) {
			printf('<a class="btn btn--secondary btn--small" href="%s">Choose size</a>', esc_url($href));
		} else {
			printf(
				'<button class="btn btn--primary btn--small" type="button" data-add-to-cart data-id="%d" data-sku="%s" data-name="%s" data-price="%d" data-url="%s" data-image="%s">Add to cart</button>',
				$p->get_id(), esc_attr($p->get_sku()), esc_attr($p->get_name()), $prices['price'], esc_attr($href), esc_attr(fn_cart_image($p))
			);
		}
	?></li><?php
}

function fn_post_card(WP_Post $post, bool $priority = false): void {
	$cat = fn_post_category($post);
	?><li class="post-card"><a class="box" href="<?php echo esc_url(fn_rel(get_permalink($post))); ?>"><?php
		echo fn_img((int) get_post_thumbnail_id($post), FN_POST_CARD_SIZES, ['priority' => $priority, 'class' => 'ofc ar32']);
	?><div class="g post-card__body"><p class="up accent"><?php echo esc_html($cat?->name ?? ''); ?></p><h3><?php echo esc_html($post->post_title); ?></h3><p class="muted"><?php echo esc_html(fn_excerpt($post)); ?></p><p class="muted sm"><?php echo fn_post_date($post); ?> · <?php echo fn_reading_time($post); ?> min read</p></div></a></li><?php
}

/** The demo's reading time, or one counted at 200 words a minute. */
function fn_reading_time(WP_Post $post): int {
	return (int) get_post_meta($post->ID, 'fn_reading_time', true) ?: max(1, (int) round(str_word_count(wp_strip_all_tags($post->post_content)) / 200));
}

/** The post's excerpt, or its first 25 words. */
function fn_excerpt(WP_Post $post): string {
	return $post->post_excerpt ?: wp_trim_words(wp_strip_all_tags(strip_shortcodes($post->post_content)), 25);
}

function fn_post_date(WP_Post $post): string {
	return sprintf('<time datetime="%s">%s</time>', esc_attr(get_the_date('Y-m-d', $post)), esc_html(get_the_date('F j, Y', $post)));
}

/** A small product link with a 56 px image (sidebars). */
function fn_mini_product(WC_Product $p): void {
	?><li class="mini-product"><a class="fx" href="<?php echo esc_url(fn_rel(get_permalink($p->get_id()))); ?>"><?php
		echo fn_img((int) $p->get_image_id(), '56px', ['widths' => FN_THUMB_WIDTHS, 'alt' => '', 'class' => 'ofc r']);
	?><span><strong><?php echo esc_html($p->get_name()); ?></strong><span class="price"><?php echo esc_html(fn_money(fn_prices($p)['price'])); ?></span></span></a></li><?php
}

function fn_current_attr(bool $current): string {
	return $current ? ' aria-current="page"' : '';
}

function fn_shop_sidebar(?string $current): void {
	$total = (int) wp_count_posts('product')->publish;
	?><aside class="g sidebar" aria-label="Shop"><section class="widget box pad"><h2>Categories</h2><ul class="widget__list"><li><a href="<?php echo esc_url(fn_shop_url()); ?>"<?php echo fn_current_attr($current === null); ?>>All products <span class="muted sm"><?php echo $total; ?></span></a></li><?php
	foreach (fn_product_categories() as $c) {
		printf('<li><a href="%s"%s>%s <span class="muted sm">%d</span></a></li>', esc_url(fn_term_url($c)), fn_current_attr($current === $c->slug), esc_html($c->name), $c->count);
	}
	?></ul></section><section class="widget box pad"><h2>Featured</h2><ul class="g"><?php
	foreach (fn_featured(4) as $p) {
		fn_mini_product($p);
	}
	?></ul></section></aside><?php
}

/** @param string[]|null $slugs the post's products ("From the shop"); without: the first three featured products */
function fn_journal_sidebar(?string $current, ?array $slugs = null): void {
	$shop = $slugs ? array_filter(array_map('fn_product_by_slug', $slugs)) : fn_featured(3);
	?><aside class="g sidebar" aria-label="Journal"><section class="widget box pad"><h2>Topics</h2><ul class="widget__list"><?php if (fn_has_journal()) : ?><li><a href="<?php echo esc_url(fn_journal_url()); ?>"<?php echo fn_current_attr($current === null); ?>>All posts <span class="muted sm"><?php echo (int) wp_count_posts('post')->publish; ?></span></a></li><?php endif;
	foreach (fn_journal_categories() as $c) {
		printf('<li><a href="%s"%s>%s <span class="muted sm">%d</span></a></li>', esc_url(fn_term_url($c)), fn_current_attr($current === $c->slug), esc_html($c->name), $c->count);
	}
	?></ul></section><section class="widget box pad"><h2>Recent posts</h2><ul class="widget__list"><?php
	foreach (get_posts(['numberposts' => 5]) as $post) {
		printf('<li><a href="%s">%s</a></li>', esc_url(fn_rel(get_permalink($post))), esc_html($post->post_title));
	}
	?></ul></section><section class="widget box pad"><h2>From the shop</h2><ul class="g"><?php
	foreach ($shop as $p) {
		fn_mini_product($p);
	}
	?></ul></section></aside><?php
}

/** Shop and category listing: breadcrumbs, heading, result count, grid, pagination, sidebar. */
function fn_shop_listing(string $title, string $intro, ?WP_Term $category): void {
	global $wp_query;
	$page  = max(1, (int) get_query_var('paged'));
	$total = (int) $wp_query->found_posts;
	$per   = (int) $wp_query->get('posts_per_page');
	$first = ($page - 1) * $per + 1;
	$count = count($wp_query->posts);
	$crumbs = $category ? [['Home', fn_url()], ['Shop', fn_shop_url()], [$title]] : [['Home', fn_url()], ['Shop']];
	?><div class="wrap"><?php fn_breadcrumbs($crumbs); ?><div class="layout"><div class="layout__main"><header class="page-head g gs"><h1><?php echo esc_html($title); ?></h1><p><?php echo esc_html($intro); ?></p></header><p class="muted sm"><?php
		echo esc_html($total > $count ? sprintf('Showing %d–%d of %d products', $first, $first + $count - 1, $total) : "$total products");
	?></p><ul class="product-grid"><?php
		// At 390x844 the first four cards are on screen and any of them can be the LCP element: the first is preloaded,
		// all four get fetchpriority high, the first six (two rows on a desktop) load eagerly, the rest lazily.
		foreach ($wp_query->posts as $i => $post) {
			fn_product_card(wc_get_product($post), $i < 4, $i < 6);
		}
	?></ul><?php
		if (!$category) {
			fn_pagination($page, (int) $wp_query->max_num_pages, 'fn_shop_url', 'Shop pages');
		}
	?></div><div class="layout__side"><?php fn_shop_sidebar($category?->slug); ?></div></div></div><?php
}

/** Journal index and category: breadcrumbs, heading, post grid, pagination, sidebar. */
function fn_journal_listing(string $title, string $intro, ?WP_Term $category): void {
	global $wp_query;
	$page   = max(1, (int) get_query_var('paged'));
	$crumbs = $category ? [['Home', fn_url()], ...(fn_has_journal() ? [['Journal', fn_journal_url()]] : []), [$title]] : [['Home', fn_url()], ['Journal']];
	?><div class="wrap"><?php fn_breadcrumbs($crumbs); ?><div class="layout layout--right"><div class="layout__main"><header class="page-head g gs"><h1><?php echo esc_html($title); ?></h1><p><?php echo esc_html($intro); ?></p></header><ul class="post-grid"><?php
		foreach ($wp_query->posts as $i => $post) {
			fn_post_card($post, $i === 0);
		}
	?></ul><?php
		if (!$category) {
			fn_pagination($page, (int) $wp_query->max_num_pages, 'fn_journal_url', 'Journal pages');
		}
	?></div><div class="layout__side"><?php fn_journal_sidebar($category?->slug); ?></div></div></div><?php
}
