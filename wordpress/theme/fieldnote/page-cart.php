<?php
// WooCommerce's cart page, rendered by the theme: an empty box that site.js fills from the Store API cart
// (the box keeps its height meanwhile). No cart block, no cart shortcode, no WooCommerce script.
get_header();
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ['Cart']]); ?><header class="page-head g gs"><h1>Your cart</h1></header><div class="cart-page" data-cart-page data-shop-url="<?php echo esc_attr(fn_shop_url()); ?>" data-checkout-url="<?php echo esc_attr(fn_page_url('checkout')); ?>" aria-live="polite"></div></div><?php
get_footer();
