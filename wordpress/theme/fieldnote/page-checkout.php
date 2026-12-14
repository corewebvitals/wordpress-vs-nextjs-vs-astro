<?php
// WooCommerce's checkout page, rendered by the theme. On the demo shop a demo form that validates, shows a confirmation
// and empties the WooCommerce cart through the Store API: no order is created and nothing is charged. On another shop the
// same form places a real order through the Store API (POST /wc/store/v1/checkout, see js/store-api.js) with one of the
// shop's payment methods, and the browser goes where WooCommerce sends it: the payment provider's page, or the order
// received page. That page, and the order-pay page, are WooCommerce's own.
$fn_demo = fn_demo();
if (!$fn_demo && (is_wc_endpoint_url('order-received') || is_wc_endpoint_url('order-pay'))) {
	nocache_headers(); // an order: never from a cache
	get_header();
	?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], [is_wc_endpoint_url('order-pay') ? 'Pay for your order' : 'Order received']]); ?><header class="page-head g gs"><h1><?php echo is_wc_endpoint_url('order-pay') ? 'Pay for your order' : 'Order received'; ?></h1></header><div class="prose wc-endpoint"><?php echo do_shortcode('[woocommerce_checkout]'); ?></div></div><?php
	get_footer();
	return;
}
get_header();
$fn_shop = fn_shop_url();
$fn_gateways = $fn_demo ? [] : WC()->payment_gateways()->get_available_payment_gateways();
$fn_countries = $fn_demo ? ['The Netherlands', 'Belgium', 'Germany', 'France', 'Luxembourg'] : WC()->countries->get_shipping_countries();
$fn_country = $fn_demo ? 'The Netherlands' : WC()->countries->get_base_country();
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ['Cart', fn_page_url('cart')], ['Checkout']]); ?><header class="page-head g gs"><h1>Checkout</h1></header><div class="split checkout-layout"><div><form class="checkout-form g gl" data-checkout-form novalidate><?php if ($fn_demo) : ?><div class="note"><p>This is a demo shop: nothing is charged and nothing is sent. Placing the order only empties your cart.</p></div><?php endif; ?><fieldset><legend>Contact</legend><div class="g form-grid"><?php
fn_field(['id' => 'email', 'label' => 'Email address', 'type' => 'email', 'autocomplete' => 'email', 'error' => 'Enter an email address, like you@example.com.', 'full' => true]);
fn_field(['id' => 'phone', 'label' => 'Phone', 'type' => 'tel', 'autocomplete' => 'tel', 'required' => false, 'full' => true]);
?></div></fieldset><fieldset><legend>Shipping address</legend><div class="g form-grid"><?php
fn_field(['id' => 'first-name', 'label' => 'First name', 'autocomplete' => 'given-name', 'error' => 'Enter your first name.']);
fn_field(['id' => 'last-name', 'label' => 'Last name', 'autocomplete' => 'family-name', 'error' => 'Enter your last name.']);
fn_field(['id' => 'street', 'label' => 'Street and number', 'autocomplete' => 'street-address', 'error' => 'Enter your street and house number.', 'full' => true]);
fn_field(['id' => 'postcode', 'label' => 'Postcode', 'autocomplete' => 'postal-code', 'error' => 'Enter your postcode.']);
fn_field(['id' => 'city', 'label' => 'City', 'autocomplete' => 'address-level2', 'error' => 'Enter your city.']);
if (!$fn_demo) { // a region, for the countries whose addresses need one
	fn_field(['id' => 'state', 'label' => 'State or province', 'autocomplete' => 'address-level1', 'required' => false, 'full' => true]);
}
fn_field(['id' => 'country', 'label' => 'Country', 'as' => 'select', 'autocomplete' => $fn_demo ? 'country-name' : 'country', 'options' => $fn_countries, 'value' => $fn_country, 'full' => true]);
?></div></fieldset><fieldset><legend>Payment</legend><?php
if ($fn_demo) {
	echo '<div class="field g"><label><input type="radio" name="payment" value="demo" checked> Demo payment (nothing is charged)</label></div>';
} elseif ($fn_gateways) {
	foreach (array_values($fn_gateways) as $i => $g) {
		printf('<div class="field g"><label><input type="radio" name="payment" value="%s"%s> %s</label></div>', esc_attr($g->id), $i === 0 ? ' checked' : '', esc_html(wp_strip_all_tags($g->get_title())));
	}
} else {
	echo '<p class="muted">This shop has no payment method switched on yet (WooCommerce > Settings > Payments).</p>';
}
?></fieldset><button class="btn btn--primary btn--block" type="submit">Place order</button><p class="form-msg" data-checkout-msg role="status" aria-live="polite"></p></form><?php if ($fn_demo) : ?><div class="note" data-checkout-done tabindex="-1" hidden><h2>Thank you, your order is placed</h2><p>This was a demo, so nothing was charged or sent, and your cart is empty again. <a href="<?php echo esc_url($fn_shop); ?>">Back to the shop</a>.</p></div><?php endif; ?></div><aside class="checkout-summary box pad" aria-label="Your order"><h2>Your order</h2><div data-checkout-summary data-shop-url="<?php echo esc_attr($fn_shop); ?>"></div></aside></div></div><?php
get_footer();
