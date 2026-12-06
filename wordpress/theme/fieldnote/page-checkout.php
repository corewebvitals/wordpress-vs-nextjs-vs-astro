<?php
// WooCommerce's checkout page, rendered by the theme: a demo form that validates, shows a confirmation and empties the
// WooCommerce cart through the Store API. No order is created and nothing is charged.
get_header();
$fn_shop = fn_shop_url();
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ['Cart', fn_page_url('cart')], ['Checkout']]); ?><header class="page-head g gs"><h1>Checkout</h1></header><div class="split checkout-layout"><div><form class="checkout-form g gl" data-checkout-form novalidate><div class="note"><p>This is a demo shop: nothing is charged and nothing is sent. Placing the order only empties your cart.</p></div><fieldset><legend>Contact</legend><div class="g form-grid"><?php
fn_field(['id' => 'email', 'label' => 'Email address', 'type' => 'email', 'autocomplete' => 'email', 'error' => 'Enter an email address, like you@example.com.', 'full' => true]);
fn_field(['id' => 'phone', 'label' => 'Phone', 'type' => 'tel', 'autocomplete' => 'tel', 'required' => false, 'full' => true]);
?></div></fieldset><fieldset><legend>Shipping address</legend><div class="g form-grid"><?php
fn_field(['id' => 'first-name', 'label' => 'First name', 'autocomplete' => 'given-name', 'error' => 'Enter your first name.']);
fn_field(['id' => 'last-name', 'label' => 'Last name', 'autocomplete' => 'family-name', 'error' => 'Enter your last name.']);
fn_field(['id' => 'street', 'label' => 'Street and number', 'autocomplete' => 'street-address', 'error' => 'Enter your street and house number.', 'full' => true]);
fn_field(['id' => 'postcode', 'label' => 'Postcode', 'autocomplete' => 'postal-code', 'error' => 'Enter your postcode.']);
fn_field(['id' => 'city', 'label' => 'City', 'autocomplete' => 'address-level2', 'error' => 'Enter your city.']);
fn_field(['id' => 'country', 'label' => 'Country', 'as' => 'select', 'autocomplete' => 'country-name', 'options' => ['The Netherlands', 'Belgium', 'Germany', 'France', 'Luxembourg'], 'value' => 'The Netherlands', 'full' => true]);
?></div></fieldset><fieldset><legend>Payment</legend><div class="field g"><label><input type="radio" name="payment" value="demo" checked> Demo payment (nothing is charged)</label></div></fieldset><button class="btn btn--primary btn--block" type="submit">Place order</button><p class="form-msg" data-checkout-msg role="status" aria-live="polite"></p></form><div class="note" data-checkout-done tabindex="-1" hidden><h2>Thank you, your order is placed</h2><p>This was a demo, so nothing was charged or sent, and your cart is empty again. <a href="<?php echo esc_url($fn_shop); ?>">Back to the shop</a>.</p></div></div><aside class="checkout-summary box pad" aria-label="Your order"><h2>Your order</h2><div data-checkout-summary data-shop-url="<?php echo esc_attr($fn_shop); ?>"></div></aside></div></div><?php
get_footer();
