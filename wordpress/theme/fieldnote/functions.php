<?php
/**
 * Fieldnote theme: the WordPress + WooCommerce build of the shop.
 * Same HTML and CSS as the Next.js and Astro builds. WooCommerce supplies the data (products, prices, stock, the cart
 * through the Store API); the theme prints every page itself and loads none of WooCommerce's front-end CSS or JS.
 * The pages are the same for every visitor, so the page cache can serve them all; the cart lives in the browser
 * (Store API + Cart-Token, see js/store-api.js).
 */

require __DIR__ . '/inc/template-tags.php';

// `sizes` per image slot, matching the CSS grid (wrap 1240 px, 20 px padding): the same strings as the other builds.
const FN_HERO_SIZES      = '100vw';
// The hero below 720 px: the 4:5 portrait crop, at most 768 px wide (a 3x phone gets 768w, not the 1200 px original).
const FN_HERO_MEDIA_PORTRAIT  = '(max-width: 719px)';
const FN_HERO_MEDIA_LANDSCAPE = '(min-width: 720px)';
const FN_HERO_PORTRAIT_WIDTHS = [480, 640, 768];
const FN_CARD_SIZES      = '(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
const FN_CATEGORY_SIZES  = '(min-width: 1240px) 387px, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)';
const FN_PRODUCT_SIZES   = '(min-width: 1240px) 600px, (min-width: 900px) calc(50vw - 44px), calc(100vw - 40px)';
const FN_POST_CARD_SIZES = '(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)';
const FN_POST_SIZES      = '(min-width: 1240px) 860px, (min-width: 1024px) calc(100vw - 380px), calc(100vw - 40px)';
// The same width steps as the other builds (next.config imageSizes + deviceSizes), and the thumbnails'.
const FN_WIDTHS        = [320, 400, 480, 640, 768, 1024, 1280, 1536, 2048];
const FN_THUMB_WIDTHS  = [160, 320];
const FN_SEARCH_WIDTHS = [320, 480, 640];
const FN_SHOP_PER_PAGE = 12;

add_action('after_setup_theme', function () {
	add_theme_support('title-tag');
	add_theme_support('post-thumbnails');
	add_theme_support('html5', ['script', 'style', 'search-form']);
	// WooCommerce's thumbnail is the cart's small square image: 200 px, cropped 1:1, like the other builds' cart image.
	add_theme_support('woocommerce', ['thumbnail_image_width' => 200]);
	// Image sizes = the width steps above. WordPress's own: thumbnail 160, medium 320, medium_large 768, large 1024,
	// 1536 and 2048 (set by setup.sh); the rest are added here.
	foreach ([400, 480, 640, 1280] as $w) {
		add_image_size("fieldnote-$w", $w, 0);
	}
	// On another shop, whose thumbnail and medium sizes are WordPress's defaults (150 and 300), the 160 and 320 px steps
	// the thumbnails use are added as sizes of their own. Images uploaded before the theme get them from a regenerate.
	foreach (['thumbnail' => 160, 'medium' => 320] as $size => $w) {
		if ((int) get_option("{$size}_size_w") !== $w) {
			add_image_size("fieldnote-$w", $w, 0);
		}
	}
});
// WooCommerce's single and gallery sizes: the theme never prints them (its own srcset covers the gallery).
add_action('init', function () {
	remove_image_size('woocommerce_single');
	remove_image_size('woocommerce_gallery_thumbnail');
}, 20);

// Sub-sizes as AVIF (big originals stay JPEG and are not in srcset; import.php uploads the rest as AVIF).
add_filter('image_editor_output_format', function (array $formats): array {
	$formats['image/jpeg'] = 'image/avif';
	return $formats;
});
// GD's AVIF quality scale runs high: at 45 the files weigh what Next.js and Astro produce with their defaults.
add_filter('wp_editor_set_quality', fn(int $quality, string $mime): int => $mime === 'image/avif' ? 45 : $quality, 10, 2);

// The content is imported as finished HTML (the same HTML the other builds print): no curly-quote or ×-for-x
// rewriting, no extra paragraphs.
add_filter('run_wptexturize', '__return_false');
remove_filter('the_content', 'wpautop');
remove_filter('the_content', 'convert_smilies', 20);
add_filter('wp_img_tag_add_auto_sizes', '__return_false'); // we always pass real sizes

// ---- Front end: nothing from WordPress core, blocks or WooCommerce -----------------------------------------------------
// The theme enqueues its own two stylesheets and its one deferred script; every style and script anyone else enqueues for
// the front end is taken out (wc-cart-fragments, woocommerce-general/-layout/-smallscreen, wc-blocks-*, wc-order-attribution,
// sourcebuster, wp-block-library, classic-theme-styles, global-styles, core-block-supports ...).
function fn_dequeue_all(): void {
	if (is_admin()) {
		return;
	}
	foreach (wp_styles()->queue as $handle) {
		str_starts_with($handle, 'fieldnote-') || wp_dequeue_style($handle);
	}
	foreach (wp_scripts()->queue as $handle) {
		str_starts_with($handle, 'fieldnote-') || wp_dequeue_script($handle);
	}
}
add_action('wp_enqueue_scripts', 'fn_dequeue_all', PHP_INT_MAX);
add_action('wp_print_styles', 'fn_dequeue_all', PHP_INT_MAX);
add_action('wp_print_scripts', 'fn_dequeue_all', PHP_INT_MAX);
add_action('wp_print_footer_scripts', 'fn_dequeue_all', 1);
add_filter('woocommerce_enqueue_styles', '__return_empty_array');
add_action('init', function () {
	remove_action('wp_head', 'wc_gallery_noscript');
	remove_action('wp_footer', 'wc_no_js');
	remove_action('wp_body_open', 'wc_no_js');
	remove_action('wp_footer', 'wc_print_js', 25);
	remove_action('wp_footer', 'woocommerce_demo_store');
	// Block presets (colours, gradients, spacing) a classic theme without blocks never uses.
	remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
	remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
	remove_action('wp_body_open', 'wp_global_styles_render_svg_filters');
	remove_action('wp_enqueue_scripts', 'wp_enqueue_classic_theme_styles');
	remove_action('wp_head', 'print_emoji_detection_script', 7);
	remove_action('wp_print_styles', 'print_emoji_styles');
	remove_action('wp_head', 'wp_generator');
	remove_action('wp_head', 'rsd_link');
	remove_action('wp_head', 'wlwmanifest_link');
	remove_action('wp_head', 'wp_shortlink_wp_head');
	remove_action('wp_head', 'wp_oembed_add_discovery_links');
	remove_action('wp_head', 'feed_links', 2);
	remove_action('wp_head', 'feed_links_extra', 3);
	// The canonical stays, printed after the title and the description so the head order above doesn't change.
	remove_action('wp_head', 'rel_canonical');
	add_action('wp_head', 'rel_canonical', 11);
	remove_action('wp_head', 'rest_output_link_wp_head');
	remove_action('wp_head', 'wp_resource_hints', 2);
});

// The page HTML is the same for every visitor (the cart is rendered in the browser), so cart and checkout may be cached
// like any page: no no-cache headers or DONOTCACHEPAGE from WooCommerce, and no redirect from an "empty" checkout
// (the server can't know the visitor's cart: it lives behind the Cart-Token in the browser).
add_action('init', fn() => remove_filter('wp_headers', ['WC_Cache_Helper', 'prevent_caching'], 5));
add_filter('woocommerce_checkout_redirect_empty_cart', '__return_false');
// The cart is identified by the Store API's Cart-Token, not by cookies. WooCommerce still sends its cart cookies
// (woocommerce_items_in_cart, woocommerce_cart_hash) with every cart change; in a browser that kept them, the page cache
// would step aside for that visitor on every page. The browser ignores them anyway (the theme's requests go without
// cookies), and with a Cart-Token they are not sent at all.
add_filter('woocommerce_set_cookie_enabled', fn($enabled) => empty($_SERVER['HTTP_CART_TOKEN']) ? $enabled : false);

// ---- Head ------------------------------------------------------------------------------------------------------------
add_filter('pre_get_document_title', 'fn_document_title');

// The head in the order all three builds share (Arjen, 2026-12-06: "preload fonts before css to avoid FOUT", "css
// external css file and js deferred", "max stylesheet file is 15kB per file"):
//   1. the two font preloads, with their @font-face rules (priority 1; the metric-matched fallback faces are in site.css)
//   2. the stylesheets, enqueued: site.css, plus shop.css on the page types that use it (wp_print_styles, priority 8)
//   3. the LCP image preload, then the title and the description (priority 9)
// The one script (the WordPress cart adapter, then site.js) is enqueued deferred, in the footer.
add_action('wp_head', function () {
	$dir = fn_rel(get_template_directory_uri() . '/assets/');
	foreach (FN_FONTS as $family => [$file, $weight]) {
		printf(
			"<style>@font-face{font-family:%s;src:url(%s) format(\"woff2\");font-weight:%s;font-style:normal;font-display:swap}</style>\n",
			$family, esc_url($dir . $file), $weight
		);
		printf('<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n", esc_url($dir . $file));
	}
}, 1);
add_action('wp_enqueue_scripts', function () {
	$assets = fn_assets();
	foreach (fn_stylesheets() as $name) {
		[$url, $ver] = $assets["$name.css"];
		wp_enqueue_style("fieldnote-$name", $url, [], $ver);
	}
	[$url, $ver] = $assets['fieldnote.js'];
	wp_enqueue_script('fieldnote-site', $url, [], $ver, ['in_footer' => true, 'strategy' => 'defer']);
});
// No id or media attribute on the theme's links, as in the other builds.
add_filter('style_loader_tag', fn($tag, $handle, $href) => str_starts_with($handle, 'fieldnote-')
	? sprintf('<link rel="stylesheet" href="%s">' . "\n", esc_url(fn_rel($href))) : $tag, 10, 3);
add_filter('script_loader_tag', fn($tag, $handle, $src) => str_starts_with($handle, 'fieldnote-')
	? sprintf('<script src="%s" defer></script>' . "\n", esc_url(fn_rel($src))) : $tag, 10, 3);
add_action('wp_head', function () {
	// Home: the hero is a <picture> (portrait crop on phones, landscape from 720 px), so two preloads, one per media query;
	// each viewport downloads only the image it shows.
	if (is_front_page()) {
		$preload = '<link rel="preload" as="image" type="%s" media="%s" imagesrcset="%s" imagesizes="100vw" fetchpriority="high">' . "\n";
		foreach ([[FN_HERO_MEDIA_PORTRAIT, fn_hero_portrait_id(), FN_HERO_PORTRAIT_WIDTHS], [FN_HERO_MEDIA_LANDSCAPE, (int) get_option('fn_hero_image'), FN_WIDTHS]] as [$media, $id, $widths]) {
			$s = fn_srcset($id, $widths);
			if ($s['srcset']) { // another shop without a hero image: no preload
				printf($preload, esc_attr($s['type']), $media, esc_attr($s['srcset']));
			}
		}
	}
	$lcp = is_front_page() ? null : fn_lcp_image();
	if ($lcp) {
		[$id, $sizes] = $lcp;
		$s = fn_srcset($id, FN_WIDTHS);
		if ($s['srcset']) {
			printf(
				'<link rel="preload" as="image" type="%s" imagesrcset="%s" imagesizes="%s" fetchpriority="high">' . "\n",
				esc_attr($s['type']),
				esc_attr($s['srcset']),
				esc_attr($sizes)
			);
		}
	}
	printf("<title>%s</title>\n", wp_get_document_title());
	printf('<meta name="description" content="%s">' . "\n", esc_attr(fn_description()));
}, 9);
add_action('init', fn() => remove_action('wp_head', '_wp_render_title_tag', 1));
// The robots meta stays (WordPress adds max-image-preview:large), printed after the title and the description.
remove_action('wp_head', 'wp_robots', 1);
add_action('wp_head', 'wp_robots', 11);

/** The hero's phone crop: its own image on the demo, or the hero image itself when the shop set no portrait. */
function fn_hero_portrait_id(): int {
	return (int) get_option('fn_hero_portrait') ?: (int) get_option('fn_hero_image');
}

/** The web fonts (shared/fonts): family => [file, weight range]. Preloaded on every page. */
const FN_FONTS = [
	'Inter'    => ['inter-latin-400-700.woff2', '400 700'],
	'Fraunces' => ['fraunces-latin-600.woff2', '600'],
];

/** The stylesheets of the page being shown: site.css, plus shop.css where the Astro build loads it (docs/shop-spec.md). */
function fn_stylesheets(): array {
	$shop = is_front_page() || is_product() || is_cart() || is_checkout() || is_page('contact');
	return $shop ? ['site', 'shop'] : ['site'];
}

/**
 * The front-end files under assets/: the stylesheets are shared/css/min/*.css, copied by setup.sh and served as they
 * are; fieldnote.js is built here from the WordPress cart adapter (js/store-api.js, with this site's API path) followed by
 * the shared site.js (one deferred file, so the adapter exists before site.js runs; comment lines left out). Rebuilt by
 * setup.sh, or here when missing. Returns file name => [URL, content hash for the ?ver=]; the printed tags make the URL root-relative.
 * @return array<string, array{string, string}>
 */
function fn_assets(bool $rebuild = false): array {
	static $assets = null;
	if ($assets !== null && !$rebuild) {
		return $assets;
	}
	$dir = get_template_directory() . '/assets';
	$uri = get_template_directory_uri() . '/assets'; // full URL: wp_enqueue_* prefix anything else with the site URL
	if ($rebuild || (!is_file("$dir/fieldnote.js") && !is_file(wp_upload_dir()['basedir'] . '/fieldnote/fieldnote.js'))) {
		$strip   = fn(string $js) => preg_replace('~^\s*//.*\R~m', '', $js);
		$adapter = str_replace(
			['__STORE_API__', '__REAL_ORDERS__'],
			[wp_make_link_relative(rest_url('wc/store/v1/')), fn_demo() ? 'no' : 'yes'],
			file_get_contents(get_template_directory() . '/js/store-api.js')
		);
		$js = $strip($adapter) . "\n" . $strip(file_get_contents("$dir/src/site.js"));
		// A theme folder the web server may not write to (common on hosts): the built file goes to the uploads folder.
		if (@file_put_contents("$dir/fieldnote.js", $js) === false) {
			$up = wp_upload_dir();
			wp_mkdir_p("{$up['basedir']}/fieldnote");
			file_put_contents("{$up['basedir']}/fieldnote/fieldnote.js", $js);
		}
	}
	$assets = [];
	foreach (array_merge(glob("$dir/*.css"), ["$dir/fieldnote.js", "$dir/icons.svg"]) as $file) {
		if (!is_file($file) && basename($file) === 'fieldnote.js') { // built into the uploads folder (above)
			$up   = wp_upload_dir();
			$file = "{$up['basedir']}/fieldnote/fieldnote.js";
			$assets['fieldnote.js'] = ["{$up['baseurl']}/fieldnote/fieldnote.js", substr((string) @md5_file($file), 0, 10)];
			continue;
		}
		$assets[basename($file)] = ["$uri/" . basename($file), substr(md5_file($file), 0, 10)];
	}
	return $assets;
}

/** The LCP image of the page being shown: [attachment id, sizes], or null. Same choice per page type as Astro. */
function fn_lcp_image(): ?array {
	global $wp_query;
	if (is_front_page()) {
		return [(int) get_option('fn_hero_image'), FN_HERO_SIZES];
	}
	if (is_shop() || is_product_category() || is_home() || is_category()) {
		$first = $wp_query->posts[0] ?? null;
		return $first ? [(int) get_post_thumbnail_id($first), is_home() || is_category() ? FN_POST_CARD_SIZES : FN_CARD_SIZES] : null;
	}
	if (is_product()) {
		return [(int) get_post_thumbnail_id(get_queried_object_id()), FN_PRODUCT_SIZES];
	}
	if (is_singular('post')) {
		return [(int) get_post_thumbnail_id(get_queried_object_id()), FN_POST_SIZES];
	}
	return null;
}


// ---- URLs and queries ------------------------------------------------------------------------------------------------
// Posts live under /journal/ (permalink /journal/%postname%/); the posts page is /journal/ and its pages /journal/page/2/,
// which the post rule would otherwise read as a post called "page".
add_action('init', function () {
	$journal = (int) get_option('page_for_posts');
	if ($journal) {
		$slug = get_post_field('post_name', $journal);
		add_rewrite_rule("^$slug/page/([0-9]+)/?$", 'index.php?pagename=' . $slug . '&paged=$matches[1]', 'top');
	}
});
add_filter('loop_shop_per_page', fn() => FN_SHOP_PER_PAGE, 20);

// Only the page types the shop has: anything else (author, date and tag archives, attachment pages, product tags,
// WordPress's own ?s= search) is a 404, as in the other builds.
add_action('template_redirect', function () {
	if (is_author() || is_date() || is_tag() || is_attachment() || is_search() || is_tax('product_tag')) {
		global $wp_query;
		$wp_query->set_404();
		status_header(404);
	}
}, 1);

// ---- The theme on another shop -----------------------------------------------------------------------------------------
// The hero image (and its optional phone crop) in Appearance > Customize > Home page hero; the hero's title and text are
// the site title and tagline. On the demo shop setup.sh sets the same two options.
add_action('customize_register', function (WP_Customize_Manager $c) {
	$c->add_section('fn_hero', ['title' => 'Home page hero', 'description' => 'The title and text are the site title and tagline (Site Identity).']);
	foreach (['fn_hero_image' => 'Hero image (1600 px or wider)', 'fn_hero_portrait' => 'Phone crop, 4:5 (optional)'] as $id => $label) {
		$c->add_setting($id, ['type' => 'option', 'sanitize_callback' => 'absint']);
		$c->add_control(new WP_Customize_Media_Control($c, $id, ['label' => $label, 'section' => 'fn_hero', 'mime_type' => 'image']));
	}
});
// The search page (/search/) is a page with the slug "search" (page-search.php). The first admin page after the theme is
// activated on a shop without one adds it; the demo shop's comes with its content.
add_action('admin_init', function () {
	if (!fn_demo() && current_user_can('publish_pages') && !get_option('fn_search_page_checked')) {
		get_page_by_path('search') || wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Search', 'post_name' => 'search']);
		update_option('fn_search_page_checked', 1);
	}
});

// ---- Search API: /wp-json/fieldnote/v1/search?q=... -------------------------------------------------------------------
// One database query per search, as a real shop does: no catalogue in the browser and no cached copy of the catalogue
// or the results on the server (Arjen, 2026-12-06). The same rules as the other builds: lowercase, accents off, split on
// whitespace; a product matches when every word is in its name, category, short description or SKU, a post when every
// word is in its title, excerpt or category; more words in the name first, then the shop's order (posts: newest first).
// The database finds the candidates (LIKE per word over the joined fields); PHP then checks each candidate against the
// exact text the page shows (the short description without its HTML, the one category a card prints) and ranks them.
// WordPress's own ?search= matches other fields (the long description, not the category), so it would find other items.
// Public and read only: no nonce, no cookies needed.
add_action('rest_api_init', function () {
	register_rest_route('fieldnote/v1', '/search', [
		'methods'             => 'GET',
		'permission_callback' => '__return_true',
		'args'                => ['q' => ['type' => 'string', 'default' => '']],
		'callback'            => function (WP_REST_Request $request) {
			$terms    = fn_search_terms((string) $request['q']);
			$response = rest_ensure_response(['products' => fn_search_products($terms), 'posts' => fn_search_posts($terms)]);
			$response->header('Cache-Control', 'no-store');
			return $response;
		},
	]);
});

/** The text a search compares: lowercase, accents off (NFD, combining marks removed), as the browser builds do it. */
function fn_search_norm(string $text): string {
	$text = mb_strtolower($text, 'UTF-8');
	$text = class_exists('Normalizer') ? (Normalizer::normalize($text, Normalizer::FORM_D) ?: $text) : remove_accents($text);
	return preg_replace('/[\x{0300}-\x{036f}]/u', '', $text);
}

/** @return string[] the words of a query (UCP: any Unicode space splits, as JavaScript's \s does) */
function fn_search_terms(string $q): array {
	return preg_split('/(*UCP)\s+/u', fn_search_norm($q), -1, PREG_SPLIT_NO_EMPTY) ?: [];
}

/** The plain text of stored HTML (short descriptions, excerpts): what the card shows and the search compares. */
function fn_plain(string $html): string {
	return html_entity_decode(wp_strip_all_tags($html), ENT_QUOTES | ENT_HTML5, 'UTF-8');
}

/**
 * Candidates for a search: published items of one post type in which every word occurs in at least one of the columns or
 * in the name of one of the item's terms in $taxonomy, in the order the shop lists them. $join and $where add to the query.
 * @param string[] $terms @param string[] $columns @return int[]
 */
function fn_search_candidates(string $post_type, string $taxonomy, array $terms, array $columns, string $join, string $where, string $order): array {
	global $wpdb;
	$match = [];
	$args  = [$post_type];
	foreach ($terms as $term) {
		$like = '%' . $wpdb->esc_like($term) . '%';
		$or   = array_map(fn($col) => "$col LIKE %s", $columns);
		$or[] = "EXISTS (SELECT 1 FROM $wpdb->term_relationships tr JOIN $wpdb->term_taxonomy tt ON tt.term_taxonomy_id = tr.term_taxonomy_id"
			. " JOIN $wpdb->terms t ON t.term_id = tt.term_id WHERE tr.object_id = p.ID AND tt.taxonomy = %s AND t.name LIKE %s)";
		$match[] = '(' . implode(' OR ', $or) . ')';
		array_push($args, ...array_fill(0, count($columns), $like));
		array_push($args, $taxonomy, $like);
	}
	$sql = "SELECT p.ID FROM $wpdb->posts p $join WHERE p.post_type = %s AND p.post_status = 'publish' $where AND "
		. implode(' AND ', $match) . " ORDER BY $order";
	return array_map('intval', $wpdb->get_col($wpdb->prepare($sql, $args)));
}

/**
 * Keeps the items in which every word occurs in the joined fields, sorted by how many words are in the first field (the
 * name), stable, so equal scores keep the candidates' order.
 * @param array[] $items @param string[] $fields @param string[] $terms
 */
function fn_search_rank(array $items, array $fields, array $terms): array {
	$ranked = [];
	foreach ($items as $item) {
		$all = fn_search_norm(implode(' ', array_map(fn($f) => (string) $item[$f], $fields)));
		foreach ($terms as $term) {
			if (!str_contains($all, $term)) {
				continue 2;
			}
		}
		$name     = fn_search_norm((string) $item[$fields[0]]);
		$ranked[] = [count(array_filter($terms, fn($t) => str_contains($name, $t))), $item];
	}
	usort($ranked, fn($a, $b) => $b[0] <=> $a[0]);
	return array_column($ranked, 1);
}

/** @param string[] $terms @return array[] SearchProduct (shared/site.js) */
function fn_search_products(array $terms): array {
	global $wpdb;
	if (!$terms) {
		return [];
	}
	// The SKU from WooCommerce's lookup table (the parent product's row; variations have their own). Products hidden from
	// search (catalog visibility "shop only" or "hidden") are left out, as in WooCommerce's own search.
	$hidden = (int) (get_term_by('name', 'exclude-from-search', 'product_visibility')->term_taxonomy_id ?? 0);
	$ids    = fn_search_candidates('product', 'product_cat', $terms, ['p.post_title', 'p.post_excerpt', 'l.sku'],
		"LEFT JOIN {$wpdb->prefix}wc_product_meta_lookup l ON l.product_id = p.ID",
		$hidden ? "AND NOT EXISTS (SELECT 1 FROM $wpdb->term_relationships hv WHERE hv.object_id = p.ID AND hv.term_taxonomy_id = $hidden)" : '',
		'p.menu_order ASC, p.post_title ASC');
	fn_search_prime($ids);
	$items = array_filter(array_map(fn($id) => ($p = wc_get_product($id)) ? fn_search_product($p) : null, $ids));
	return fn_search_rank(array_values($items), ['name', 'category', 'short', 'sku'], $terms);
}

/** @param string[] $terms @return array[] SearchPost (shared/site.js) */
function fn_search_posts(array $terms): array {
	if (!$terms) {
		return [];
	}
	$ids = fn_search_candidates('post', 'category', $terms, ['p.post_title', 'p.post_excerpt'], '', '', 'p.post_date DESC, p.ID DESC');
	fn_search_prime($ids);
	$items = array_map(fn($id) => fn_search_post(get_post($id)), $ids);
	return fn_search_rank($items, ['title', 'excerpt', 'category'], $terms);
}

/** Loads the results, their terms and meta, then their images, in a few queries instead of a few per result. */
function fn_search_prime(array $ids): void {
	_prime_post_caches($ids);
	_prime_post_caches(array_filter(array_map(fn($id) => (int) get_post_thumbnail_id($id), $ids)));
}

/** A product as the search page renders it: the card's fields, prices in cents. */
function fn_search_product(WC_Product $product): array {
	$image  = (int) $product->get_image_id();
	$cat    = fn_product_category($product);
	$prices = fn_prices($product);
	return [
		'id'                  => $product->get_id(),
		'sku'                 => $product->get_sku(),
		'name'                => $product->get_name(),
		'url'                 => fn_rel(get_permalink($product->get_id())),
		'category'            => $cat ? $cat->name : '',
		'short'               => fn_plain($product->get_short_description()),
		'price'               => $prices['price'],
		'regularPrice'        => $prices['regular'],
		'priceDisplay'        => fn_money($prices['price']),
		'regularPriceDisplay' => $prices['regular'] === null ? null : fn_money($prices['regular']),
		'inStock'             => $product->is_in_stock(),
		'hasSizes'            => $product->is_type('variable'),
		'image'               => fn_image_data($image, FN_SEARCH_WIDTHS),
		'cartImage'           => fn_rel((string) wp_get_attachment_image_url($image, 'woocommerce_thumbnail')),
	];
}

/** A journal post as the search page renders it. */
function fn_search_post(WP_Post $p): array {
	$cat = fn_post_category($p);
	return [
		'title'       => $p->post_title,
		'url'         => fn_rel(get_permalink($p)),
		'category'    => $cat ? $cat->name : '',
		'excerpt'     => fn_excerpt($p),
		'date'        => get_the_date('Y-m-d', $p),
		'dateDisplay' => get_the_date('F j, Y', $p),
		'readingTime' => fn_reading_time($p),
		'image'       => fn_image_data((int) get_post_thumbnail_id($p), [400, 640, 768]),
	];
}

// ---- Search results in the page: the markup of site.js's productCard and postCard, from the same item arrays ---------
function fn_search_product_card(array $p, bool $first): void {
	$url   = esc_url($p['url']);
	$badge = !$p['inStock'] ? '<span class="badge">Out of stock</span>' : ($p['regularPrice'] ? '<span class="badge badge--sale">Sale</span>' : '');
	$price = $p['regularPrice'] ? '<del>' . esc_html($p['regularPriceDisplay']) . '</del> <ins>' . esc_html($p['priceDisplay']) . '</ins>' : esc_html($p['priceDisplay']);
	if (!$p['inStock']) {
		$action = '<a class="btn btn--secondary btn--small" href="' . $url . '">View product</a>';
	} elseif ($p['hasSizes']) {
		$action = '<a class="btn btn--secondary btn--small" href="' . $url . '">Choose size</a>';
	} else {
		$action = sprintf('<button class="btn btn--primary btn--small" type="button" data-add-to-cart data-id="%s" data-sku="%s" data-name="%s" data-price="%s" data-url="%s" data-image="%s">Add to cart</button>',
			esc_attr($p['id']), esc_attr($p['sku']), esc_attr($p['name']), esc_attr($p['price']), esc_attr($p['url']), esc_attr($p['cartImage']));
	}
	$img = $p['image'];
	printf('<li class="product-card"><a href="%s"><div class="product-card__media box ar1"><img class="ofc" src="%s" srcset="%s" sizes="(min-width: 1240px) 280px, (min-width: 1024px) 22vw, (min-width: 640px) calc(33vw - 27px), calc(50vw - 26px)" alt="%s" width="%s" height="%s"%s decoding="async">%s</div><p class="product-card__cat up muted">%s</p><h3>%s</h3></a><p class="price">%s</p>%s</li>',
		$url, esc_url($img['src']), esc_attr($img['srcset']), esc_attr($img['alt']), esc_attr($img['width']), esc_attr($img['height']),
		$first ? ' fetchpriority="high"' : '', $badge, esc_html($p['category']), esc_html($p['name']), $price, $action);
}

function fn_search_post_card(array $a): void {
	$img = $a['image'];
	printf('<li class="post-card"><a class="box" href="%s"><img class="ofc ar32" src="%s" srcset="%s" sizes="(min-width: 1240px) 387px, (min-width: 1024px) 31vw, (min-width: 640px) calc(50vw - 30px), calc(100vw - 40px)" alt="%s" width="%s" height="%s" loading="lazy" decoding="async"><div class="g post-card__body"><p class="up accent">%s</p><h3>%s</h3><p class="muted">%s</p><p class="muted sm"><time datetime="%s">%s</time> · %d min read</p></div></a></li>',
		esc_url($a['url']), esc_url($img['src']), esc_attr($img['srcset']), esc_attr($img['alt']), esc_attr($img['width']), esc_attr($img['height']),
		esc_html($a['category']), esc_html($a['title']), esc_html($a['excerpt']), esc_attr($a['date']), esc_html($a['dateDisplay']), $a['readingTime']);
}
