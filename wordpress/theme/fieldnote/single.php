<?php
// A journal post, with the sidebar and "Gear for this" (the post's related products).
get_header();
$fn_post  = get_queried_object();
$fn_cat   = fn_post_category($fn_post);
$fn_thumb = (int) get_post_thumbnail_id($fn_post);
$fn_credit = (array) get_post_meta($fn_thumb, 'fn_credit', true);
$fn_slugs = (array) get_post_meta($fn_post->ID, 'fn_related_products', true);
$fn_gear  = array_filter(array_map('fn_product_by_slug', $fn_slugs));
$fn_cat_url = fn_term_url($fn_cat);
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ...(fn_has_journal() ? [['Journal', fn_journal_url()]] : []), [$fn_cat->name, $fn_cat_url], [$fn_post->post_title]]); ?><div class="layout layout--right"><article class="layout__main"><header class="post-header g gs"><p class="up accent"><a href="<?php echo esc_url($fn_cat_url); ?>"><?php echo esc_html($fn_cat->name); ?></a></p><h1><?php echo esc_html($fn_post->post_title); ?></h1><p class="muted meta">By <?php echo esc_html(get_the_author_meta('display_name', (int) $fn_post->post_author)); ?> · <?php echo fn_post_date($fn_post); ?> · <?php echo fn_reading_time($fn_post); ?> min read</p></header><?php if ($fn_thumb) : ?><figure class="post-hero"><?php echo fn_img($fn_thumb, FN_POST_SIZES, ['priority' => true, 'class' => 'ofc ar32']); ?><?php if (!empty($fn_credit['author'])) : ?><figcaption class="muted sm">Photo: <a href="<?php echo esc_url($fn_credit['url'] ?? ''); ?>" rel="nofollow"><?php echo esc_html($fn_credit['author'] ?? ''); ?></a> (Unsplash)</figcaption><?php endif; ?></figure><?php endif; ?><div class="prose"><?php echo apply_filters('the_content', $fn_post->post_content); ?></div><?php if ($fn_gear) : ?><section class="gear"><h2>Gear for this</h2><ul class="product-grid"><?php foreach ($fn_gear as $p) { fn_product_card($p); } ?></ul></section><?php endif; ?></article><div class="layout__side"><?php fn_journal_sidebar($fn_cat->slug, $fn_slugs); ?></div></div></div><?php
get_footer();
