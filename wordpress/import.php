<?php
/**
 * Imports the shop into WordPress + WooCommerce: content/catalog.json (categories, 36 products), content/articles.json
 * (the journal), content/pages.json, content/credits.json and content/site.json.
 * Run by setup.sh after WooCommerce and the theme are active: wp eval-file import.php <repo root>
 */
require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

$root     = $args[0];
$json     = fn(string $f) => json_decode(file_get_contents("$root/content/$f.json"), true);
$site     = $json('site');
$catalog  = $json('catalog');
$articles = $json('articles');
$pages    = $json('pages');
$credits  = $json('credits');

update_option('blogname', $site['name']);
update_option('blogdescription', $site['tagline']);
// Everything the templates print that is not a post, a product or a page.
update_option('fn_site', [
	'intro' => $site['intro'], 'about' => $site['about'], 'topbar' => $site['topbar'], 'hero' => $site['hero'],
	'usps' => $site['usps'], 'store' => $site['store'], 'journal' => $site['categories'],
]);
update_option('fn_credits', $credits, false);

// The defaults WordPress and WooCommerce install (Hello world, Sample page, the privacy and refund drafts, My account).
// WooCommerce's shop, cart and checkout pages stay: the theme renders them with its own templates.
$keep = array_map('wc_get_page_id', ['shop', 'cart', 'checkout']);
foreach (get_posts(['post_type' => ['post', 'page'], 'numberposts' => -1, 'post_status' => 'any']) as $old) {
	if (!in_array($old->ID, $keep, true)) {
		wp_delete_post($old->ID, true);
	}
}
update_option('woocommerce_myaccount_page_id', 0);
update_option('woocommerce_terms_page_id', 0);
update_option('wp_page_for_privacy_policy', 0);
foreach (['shop' => 'Shop', 'cart' => 'Cart', 'checkout' => 'Checkout'] as $slug => $title) {
	// No cart or checkout blocks: the theme's page-cart.php and page-checkout.php print the page, site.js fills it in.
	wp_update_post(['ID' => wc_get_page_id($slug), 'post_name' => $slug, 'post_title' => $title, 'post_content' => '', 'post_status' => 'publish']);
}

/** One attachment per file. Images up to 2048 px wide become AVIF first, so the full size can be in srcset too. */
function fn_attach(string $root, string $file, string $alt, array $credit = []): int {
	static $done = [];
	if (isset($done[$file])) {
		return $done[$file];
	}
	$src  = "$root/content/images/$file";
	$name = basename($file);
	$tmp  = wp_tempnam($name);
	[$width] = getimagesize($src);
	if ($width <= 2048) {
		$editor = wp_get_image_editor($src);
		if (is_wp_error($editor)) { WP_CLI::error($editor); }
		$editor->set_quality(45);
		$name  = preg_replace('/\.jpe?g$/', '.avif', $name);
		$saved = $editor->save($tmp . '.avif', 'image/avif');
		if (is_wp_error($saved)) { WP_CLI::error($saved); }
		@unlink($tmp);
		$tmp = $saved['path'];
	} else {
		copy($src, $tmp);
	}
	$id = media_handle_sideload(['name' => $name, 'tmp_name' => $tmp], 0, $alt);
	if (is_wp_error($id)) { WP_CLI::error($id); }
	update_post_meta($id, '_wp_attachment_image_alt', $alt);
	if ($credit) {
		update_post_meta($id, 'fn_credit', $credit);
	}
	return $done[$file] = $id;
}

// ---- Shop ------------------------------------------------------------------------------------------------------------
// Products first: the catalog's ids (101-136) become their post ids, so data-id is the same number in all three builds.
$cat_ids = [];
foreach ($catalog['categories'] as $i => $c) {
	$term = term_exists($c['slug'], 'product_cat') ?: wp_insert_term($c['name'], 'product_cat', ['slug' => $c['slug'], 'description' => $c['description']]);
	$cat_ids[$c['slug']] = (int) $term['term_id'];
	update_term_meta($cat_ids[$c['slug']], 'order', $i);
}
// WooCommerce's default "Uncategorized" product category is not part of this shop.
$uncategorized = (int) get_option('default_product_cat');
if ($uncategorized && !in_array($uncategorized, $cat_ids, true)) {
	wp_delete_term($uncategorized, 'product_cat');
}

$money = fn(?int $cents) => $cents === null ? '' : number_format($cents / 100, 2, '.', '');
foreach ($catalog['products'] as $i => $p) {
	$id = wp_insert_post([
		'import_id' => $p['id'], 'post_type' => 'product', 'post_status' => 'publish', 'post_name' => $p['slug'],
		'post_title' => $p['name'], 'menu_order' => $i, 'comment_status' => 'closed',
	], true);
	if (is_wp_error($id) || $id !== $p['id']) { WP_CLI::error("product {$p['slug']}: id " . (is_wp_error($id) ? $id->get_error_message() : $id)); }
	wp_set_object_terms($id, empty($p['sizes']) ? 'simple' : 'variable', 'product_type');
}

foreach ($catalog['products'] as $i => $p) {
	$id      = $p['id'];
	$product = wc_get_product($id);
	$images  = array_map(fn($img) => fn_attach($root, $img['file'], $img['alt'], $img['credit']), $p['images']);
	$sale    = $p['regularPrice'] !== null;
	$product->set_props([
		'sku' => $p['sku'], 'short_description' => $p['short'], 'description' => $p['html'], 'featured' => $p['featured'],
		'category_ids' => [$cat_ids[$p['category']]], 'image_id' => $images[0], 'gallery_image_ids' => array_slice($images, 1),
		'catalog_visibility' => 'visible', 'menu_order' => $i, 'reviews_allowed' => false,
	]);
	$product->update_meta_data('_fn_specs', $p['specs']);

	if (empty($p['sizes'])) {
		$product->set_props([
			'regular_price' => $money($sale ? $p['regularPrice'] : $p['price']), 'sale_price' => $sale ? $money($p['price']) : '',
			'stock_status' => $p['stock'],
		]);
		$product->save();
	} else {
		// Sizes are a Size attribute with one variation per size, all at the product's price.
		$product->update_meta_data('_fn_size_label', $p['sizeLabel']);
		$size = new WC_Product_Attribute();
		$size->set_name('Size');
		$size->set_options($p['sizes']);
		$size->set_visible(true);
		$size->set_variation(true);
		$product->set_attributes([$size]);
		$product->save();
		foreach ($p['sizes'] as $n => $s) {
			$variation = new WC_Product_Variation();
			$variation->set_props([
				'parent_id' => $id, 'attributes' => ['size' => $s], 'menu_order' => $n, 'status' => 'publish',
				'regular_price' => $money($sale ? $p['regularPrice'] : $p['price']), 'sale_price' => $sale ? $money($p['price']) : '',
				'stock_status' => $p['stock'],
			]);
			$variation->save();
		}
		WC_Product_Variable::sync($id);
	}
	WP_CLI::log("product {$p['slug']}");
}

foreach ($catalog['categories'] as $c) {
	update_term_meta($cat_ids[$c['slug']], 'thumbnail_id', fn_attach($root, $c['image']['file'], $c['image']['alt'], $c['image']['credit']));
}
update_option('fn_hero_image', fn_attach($root, $catalog['hero']['image']['file'], $catalog['hero']['image']['alt'], $catalog['hero']['image']['credit']));
// The phone hero: a 4:5 crop of the same photo (shown below 720 px).
update_option('fn_hero_portrait', fn_attach($root, $catalog['hero']['portrait']['file'], $catalog['hero']['portrait']['alt'], $catalog['hero']['portrait']['credit']));

// ---- Journal ---------------------------------------------------------------------------------------------------------
$cats = [];
foreach ($site['categories'] as $name => $description) {
	$term = term_exists(strtolower($name), 'category') ?: wp_insert_term($name, 'category', ['slug' => strtolower($name), 'description' => $description]);
	$cats[$name] = (int) $term['term_id'];
}
$uncategorized = (int) get_option('default_category');
update_option('default_category', $cats['Skills']);
wp_delete_term($uncategorized, 'category');

$authors = [];
foreach (array_unique(array_column($articles, 'author')) as $name) {
	$login = sanitize_user(strtolower(str_replace(' ', '.', $name)));
	$user  = get_user_by('login', $login);
	$authors[$name] = $user ? $user->ID : wp_insert_user([
		'user_login' => $login, 'user_pass' => wp_generate_password(32), 'display_name' => $name,
		'first_name' => explode(' ', $name)[0], 'role' => 'author', 'user_email' => "$login@example.com",
	]);
}

foreach (array_reverse($articles) as $a) {
	$id = wp_insert_post([
		'post_type' => 'post', 'post_status' => 'publish', 'post_name' => $a['slug'],
		'post_title' => $a['title'], 'post_content' => $a['html'], 'post_excerpt' => $a['excerpt'],
		'post_date' => $a['date'] . ' 08:00:00', 'post_author' => $authors[$a['author']],
		'post_category' => [$cats[$a['category']]], 'comment_status' => 'closed', 'ping_status' => 'closed',
	], true);
	if (is_wp_error($id)) { WP_CLI::error($id); }
	update_post_meta($id, 'fn_reading_time', $a['readingTime']);
	update_post_meta($id, 'fn_related_products', $a['relatedProducts']);
	set_post_thumbnail($id, fn_attach($root, $a['image']['file'], $a['image']['alt'], $a['image']['credit']));
	WP_CLI::log("post {$a['slug']}");
}

// ---- Pages -----------------------------------------------------------------------------------------------------------
$page = fn(string $slug, string $title, string $html = '', string $description = '') => wp_insert_post([
	'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $title,
	'post_content' => $html, 'comment_status' => 'closed', 'meta_input' => $description ? ['fn_description' => $description] : [],
]);
foreach ($pages as $p) {
	$page($p['slug'], $p['title'], $p['html'], $p['description']);
}
$home    = $page('home', 'Home');
$journal = $page('journal', 'Journal', '', 'Field notes on skills, gear, planning and weather.');
$page('search', 'Search', '', 'Search the Fieldnote shop and journal.');
$page('credits', 'Photo credits', '', 'Who took the photos in this demo shop, and under which license.');
update_option('show_on_front', 'page');
update_option('page_on_front', $home);
update_option('page_for_posts', $journal);

WP_CLI::success(count($catalog['products']) . ' products, ' . count($articles) . ' posts, ' . count($pages) . ' pages imported');
