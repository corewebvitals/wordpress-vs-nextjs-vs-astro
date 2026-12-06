<?php
// About, Shipping & returns, Privacy.
get_header();
$fn_page = get_queried_object();
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], [$fn_page->post_title]]); ?><header class="page-head g gs"><h1><?php echo esc_html($fn_page->post_title); ?></h1></header><div class="prose"><?php echo apply_filters('the_content', $fn_page->post_content); ?></div></div><?php
get_footer();
