<?php
get_header();
$fn_hero = (int) get_option('fn_hero_image');
$fn_text = fn_site('hero');
$fn_usps = (array) fn_site('usps');
$fn_icons = ['truck', 'return', 'chat'];
?><section class="hero"><picture><source media="<?php echo FN_HERO_MEDIA_PORTRAIT; ?>" type="image/avif" srcset="<?php echo esc_attr(fn_srcset((int) get_option('fn_hero_portrait'), FN_HERO_PORTRAIT_WIDTHS)['srcset']); ?>" sizes="100vw"><?php echo fn_img($fn_hero, FN_HERO_SIZES, ['priority' => true, 'class' => 'hero__img ofc']); ?></picture><div class="wrap hero__content"><h1><?php echo esc_html($fn_text['title']); ?></h1><p><?php echo esc_html($fn_text['text']); ?></p><div class="fx wr"><a class="btn btn--primary" href="<?php echo esc_url(fn_shop_url()); ?>">Shop all gear</a><a class="btn" href="<?php echo esc_url(fn_journal_url()); ?>">Read the journal</a></div></div></section><div class="wrap"><section class="section"><div class="fx sb section-head"><h2>Shop by category</h2><a href="<?php echo esc_url(fn_shop_url()); ?>">All products</a></div><ul class="category-grid"><?php
foreach (fn_product_categories() as $c) {
	printf('<li><a href="%s">%s<span>%s</span></a></li>', esc_url(fn_term_url($c)), fn_img((int) get_term_meta($c->term_id, 'thumbnail_id', true), FN_CATEGORY_SIZES, ['alt' => '', 'class' => 'ofc ar32']), esc_html($c->name));
}
?></ul></section><section class="section"><div class="fx sb section-head"><h2>Featured gear</h2><a href="<?php echo esc_url(fn_shop_url()); ?>">Shop all</a></div><ul class="product-grid product-grid--4"><?php
foreach (fn_featured(8) as $p) {
	fn_product_card($p);
}
?></ul></section><section class="section" aria-label="Why shop with us"><ul class="usps box pad g"><?php
foreach ($fn_usps as $i => $u) {
	printf('<li class="fx usp">%s<div><strong>%s</strong><span class="muted">%s</span></div></li>', fn_icon($fn_icons[$i]), esc_html($u['title']), esc_html($u['text']));
}
?></ul></section><section class="section"><div class="fx sb section-head"><h2>From the journal</h2><a href="<?php echo esc_url(fn_journal_url()); ?>">All posts</a></div><ul class="post-grid post-grid--3"><?php
foreach (get_posts(['numberposts' => 3]) as $post) {
	fn_post_card($post);
}
?></ul></section><section class="section"><div class="signup g"><div><h2>One useful email a month</h2><p>New gear and a short note from the trail. No spam, unsubscribe any time.</p></div><?php fn_newsletter('home-email'); ?></div></section></div><?php
get_footer();
