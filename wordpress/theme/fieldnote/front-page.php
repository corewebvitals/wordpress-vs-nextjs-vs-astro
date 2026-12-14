<?php
get_header();
$fn_hero = (int) get_option('fn_hero_image');
// Another shop: the site title and tagline, its hero image from the Customizer (or none), its newest products when it
// marked none as featured, and none of the demo's selling points or newsletter.
$fn_text = fn_demo() ? fn_site('hero') : ['title' => get_bloginfo('name'), 'text' => get_bloginfo('description')];
$fn_usps = (array) fn_site('usps');
$fn_gear = fn_featured(8) ?: (fn_demo() ? [] : fn_products(['limit' => 8, 'orderby' => 'date', 'order' => 'DESC']));
$fn_posts = fn_demo() || fn_has_journal() ? get_posts(['numberposts' => 3]) : [];
$fn_icons = ['truck', 'return', 'chat'];
$fn_portrait = fn_srcset(fn_hero_portrait_id(), FN_HERO_PORTRAIT_WIDTHS);
?><section class="hero"><?php if ($fn_hero) : ?><picture><source media="<?php echo FN_HERO_MEDIA_PORTRAIT; ?>" type="<?php echo esc_attr($fn_portrait['type']); ?>" srcset="<?php echo esc_attr($fn_portrait['srcset']); ?>" sizes="100vw"><?php echo fn_img($fn_hero, FN_HERO_SIZES, ['priority' => true, 'class' => 'hero__img ofc']); ?></picture><?php endif; ?><div class="wrap hero__content"><h1><?php echo esc_html($fn_text['title']); ?></h1><p><?php echo esc_html($fn_text['text']); ?></p><div class="fx wr"><a class="btn btn--primary" href="<?php echo esc_url(fn_shop_url()); ?>"><?php echo fn_demo() ? 'Shop all gear' : 'Shop all products'; ?></a><?php if (fn_has_journal()) : ?><a class="btn" href="<?php echo esc_url(fn_journal_url()); ?>">Read the journal</a><?php endif; ?></div></div></section><div class="wrap"><section class="section"><div class="fx sb section-head"><h2>Shop by category</h2><a href="<?php echo esc_url(fn_shop_url()); ?>">All products</a></div><ul class="category-grid"><?php
foreach (fn_product_categories() as $c) {
	$fn_thumb = (int) get_term_meta($c->term_id, 'thumbnail_id', true);
	printf('<li><a href="%s">%s<span>%s</span></a></li>', esc_url(fn_term_url($c)), $fn_thumb || fn_demo() ? fn_img($fn_thumb, FN_CATEGORY_SIZES, ['alt' => '', 'class' => 'ofc ar32']) : '<span class="ar32 category-grid__blank"></span>', esc_html($c->name));
}
?></ul></section><?php if ($fn_gear) : ?><section class="section"><div class="fx sb section-head"><h2><?php echo fn_demo() ? 'Featured gear' : 'Featured products'; ?></h2><a href="<?php echo esc_url(fn_shop_url()); ?>">Shop all</a></div><ul class="product-grid product-grid--4"><?php
foreach ($fn_gear as $p) {
	fn_product_card($p);
}
?></ul></section><?php endif; if ($fn_usps) : ?><section class="section" aria-label="Why shop with us"><ul class="usps box pad g"><?php
foreach ($fn_usps as $i => $u) {
	printf('<li class="fx usp">%s<div><strong>%s</strong><span class="muted">%s</span></div></li>', fn_icon($fn_icons[$i]), esc_html($u['title']), esc_html($u['text']));
}
?></ul></section><?php endif; if ($fn_posts) : ?><section class="section"><div class="fx sb section-head"><h2>From the journal</h2><a href="<?php echo esc_url(fn_journal_url()); ?>">All posts</a></div><ul class="post-grid post-grid--3"><?php
foreach ($fn_posts as $post) {
	fn_post_card($post);
}
?></ul></section><?php endif; if (fn_demo()) : ?><section class="section"><div class="signup g"><div><h2>One useful email a month</h2><p>New gear and a short note from the trail. No spam, unsubscribe any time.</p></div><?php fn_newsletter('home-email'); ?></div></section><?php endif; ?></div><?php
get_footer();
