<?php
// The shop (/shop/, /shop/page/2/) and, through taxonomy-product_cat.php, a product category. WooCommerce's own
// archive template is not used: the theme prints the same listing as the other builds.
get_header();
if (is_product_category()) {
	$fn_term = get_queried_object();
	fn_shop_listing($fn_term->name, $fn_term->description, $fn_term);
} else {
	fn_shop_listing('Shop', fn_demo() ? 'Everything we sell, from boots to binoculars. Free shipping over €75, and 30 days to send it back.' : '', null);
}
get_footer();
