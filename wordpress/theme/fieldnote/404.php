<?php
get_header();
?><div class="wrap"><header class="page-head g gs"><h1>This page is not here</h1><p>The link may be old, or the product sold out for good. Search for it, or start from one of these.</p></header><form class="fx search-form" role="search" action="<?php echo esc_url(fn_page_url('search')); ?>" method="get"><label class="sr" for="nf-q">Search products and journal</label><input class="input" id="nf-q" type="search" name="q" placeholder="Boots, compass, rain…"><button class="btn btn--primary" type="submit">Search</button></form><ul class="widget__list"><li><a href="<?php echo esc_url(fn_shop_url()); ?>">All products</a></li><?php
foreach (fn_product_categories() as $c) {
	printf('<li><a href="%s">%s</a></li>', esc_url(fn_term_url($c)), esc_html($c->name));
}
if (fn_has_journal()) : ?><li><a href="<?php echo esc_url(fn_journal_url()); ?>">The journal</a></li><?php endif; ?></ul></div><?php
get_footer();
