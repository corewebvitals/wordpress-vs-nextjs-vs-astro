<?php
// A product: gallery (main image = LCP, thumbnails switch it without shift), buy form (size select for variable
// products), specs, related products and the photo credit line. WooCommerce's own single-product template is not used.
get_header();
$fn_p      = wc_get_product(get_queried_object_id());
$fn_href   = fn_rel(get_permalink($fn_p->get_id()));
$fn_cat    = fn_product_category($fn_p);
$fn_catn   = $fn_cat->name;
$fn_caturl = fn_term_url($fn_cat);
$fn_images = array_merge([(int) $fn_p->get_image_id()], array_map('intval', $fn_p->get_gallery_image_ids()));
$fn_n      = count($fn_images);
$fn_stock  = $fn_p->is_in_stock();
$fn_var    = $fn_p instanceof WC_Product_Variable;
$fn_prices = fn_prices($fn_p);
$fn_specs  = array_filter((array) $fn_p->get_meta('_fn_specs'));
$fn_related = fn_products(['category' => [$fn_cat->slug], 'exclude' => [$fn_p->get_id()], 'limit' => 4]);
$fn_credits = array_map(fn($id) => (array) get_post_meta($id, 'fn_credit', true), $fn_images);
$fn_credited = (bool) array_filter(array_map('array_filter', $fn_credits)); // the demo's photo credits; another shop's photos have none
// A variable product is bought by one attribute: the demo's Size, or another shop's first one (a size, a colour).
$fn_attrs = $fn_var ? $fn_p->get_variation_attributes() : [];
$fn_attr  = $fn_var ? (isset($fn_attrs['Size']) ? 'Size' : (string) array_key_first($fn_attrs)) : '';
$fn_desc  = $fn_p->get_description();
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ['Shop', fn_shop_url()], [$fn_catn, $fn_caturl], [$fn_p->get_name()]]); ?><div class="split product"><div class="product__gallery" data-gallery><div class="gallery__main box ar1"><?php
foreach ($fn_images as $i => $id) {
	printf('<div class="gallery__slide" data-slide="%d"%s>%s</div>', $i, $i > 0 ? ' hidden' : '', fn_img($id, FN_PRODUCT_SIZES, ['priority' => $i === 0, 'class' => 'ofc']));
}
?></div><?php if ($fn_n > 1) : ?><ul class="fx gallery__thumbs"><?php
foreach ($fn_images as $i => $id) {
	printf(
		'<li><button class="gallery__thumb r" type="button" data-thumb="%d" aria-current="%s" aria-label="Show photo %d of %d">%s</button></li>',
		$i, $i === 0 ? 'true' : 'false', $i + 1, $fn_n, fn_img($id, '72px', ['widths' => FN_THUMB_WIDTHS, 'alt' => '', 'class' => 'ofc'])
	);
}
?></ul><?php endif; if ($fn_credited) : ?><p class="gallery__credit muted"><?php echo $fn_n > 1 ? 'Photos' : 'Photo'; ?>: <?php
foreach ($fn_credits as $i => $c) {
	echo $i > 0 ? '; ' : '';
	printf('<a href="%s" rel="nofollow">%s</a>, ', esc_url($c['url'] ?? ''), esc_html($c['author'] ?? ''));
	echo !empty($c['licenseUrl']) ? sprintf('<a href="%s" rel="license nofollow">%s</a>', esc_url($c['licenseUrl']), esc_html($c['license'])) : esc_html($c['license'] ?? '');
}
?>. A demo photo, not this exact product.</p><?php endif; ?></div><div class="product__summary g"><p class="up accent"><a href="<?php echo esc_url($fn_caturl); ?>"><?php echo esc_html($fn_catn); ?></a></p><h1><?php echo esc_html($fn_p->get_name()); ?></h1><?php fn_price($fn_p); ?><p class="product__short muted"><?php echo esc_html($fn_p->get_short_description()); ?></p><?php if ($fn_p->get_sku()) : ?><p class="muted sm">SKU <?php echo esc_html($fn_p->get_sku()); ?></p><?php endif; ?><form class="buy-form box pad g" data-buy-form data-id="<?php echo $fn_p->get_id(); ?>" data-sku="<?php echo esc_attr($fn_p->get_sku()); ?>" data-name="<?php echo esc_attr($fn_p->get_name()); ?>" data-price="<?php echo $fn_prices['price']; ?>" data-url="<?php echo esc_attr($fn_href); ?>" data-image="<?php echo esc_attr(fn_cart_image($fn_p)); ?>"<?php echo $fn_var ? ' data-attribute="' . esc_attr($fn_attr) . '"' : ''; ?> novalidate><?php
if ($fn_var) {
	$fn_sizes = $fn_attrs[$fn_attr] ?? [];
	$fn_label = $fn_p->get_meta('_fn_size_label') ?: wc_attribute_label($fn_attr, $fn_p);
	printf('<div class="field g"><label for="size">%s</label><select class="select" id="size" name="size" required%s><option value="">%s</option>', esc_html($fn_label), $fn_stock ? '' : ' disabled', esc_html($fn_attr === 'Size' ? 'Choose a size' : 'Choose ' . strtolower($fn_label)));
	foreach ($fn_sizes as $s) { // a global attribute (pa_*) stores term slugs: show the term's name
		$fn_term = taxonomy_exists($fn_attr) ? get_term_by('slug', $s, $fn_attr) : null;
		printf('<option value="%s">%s</option>', esc_attr($s), esc_html($fn_term ? $fn_term->name : $s));
	}
	echo '</select></div>';
}
$fn_dis = $fn_stock ? '' : ' disabled';
?><div class="fx"><div class="qty"><button type="button" data-qty-step="-1" aria-label="One less">−</button><input type="number" name="qty" value="1" min="1" max="10" inputmode="numeric" aria-label="Quantity"<?php echo $fn_dis; ?>><button type="button" data-qty-step="1" aria-label="One more">+</button></div><button class="btn btn--primary" type="submit"<?php echo $fn_dis; ?>><?php echo $fn_stock ? 'Add to cart' : 'Out of stock'; ?></button></div><p class="buy-form__msg" data-buy-msg role="status" aria-live="polite"></p></form><?php
if (fn_demo()) {
	echo $fn_stock ? '<p class="stock accent">In stock: ordered before 15:00, shipped today</p>' : '<p class="stock stock--out">Out of stock: back soon</p>';
	echo '<ul class="product__usps g gs muted"><li>Free shipping over €75, otherwise €4.95</li><li>30 days to return it, unworn</li><li>2-year warranty</li></ul>';
} else {
	echo $fn_stock ? '<p class="stock accent">In stock</p>' : '<p class="stock stock--out">Out of stock</p>';
}
?></div></div><?php if ($fn_desc || $fn_specs) : ?><div class="split product-details"><?php if ($fn_desc) : ?><section class="prose"><h2>About this product</h2><?php echo apply_filters('the_content', $fn_desc); ?></section><?php endif; if ($fn_specs) : ?><section><h2>Specifications</h2><table class="specs box"><tbody><?php
foreach ($fn_specs as [$label, $value]) {
	printf('<tr><th scope="row">%s</th><td>%s</td></tr>', esc_html($label), esc_html($value));
}
?></tbody></table></section><?php endif; ?></div><?php endif; ?><section class="section"><div class="fx sb section-head"><h2>More <?php echo esc_html(strtolower($fn_catn)); ?></h2><a href="<?php echo esc_url($fn_caturl); ?>">All <?php echo esc_html(strtolower($fn_catn)); ?></a></div><ul class="product-grid product-grid--4"><?php
foreach ($fn_related as $r) {
	fn_product_card($r);
}
?></ul></section></div><?php
get_footer();
