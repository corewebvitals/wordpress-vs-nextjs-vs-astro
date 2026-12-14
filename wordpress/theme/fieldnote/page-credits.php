<?php
// Photo credits: every photo on the site, grouped, with its author, source and license (content/credits.json).
if (!fn_demo()) {
	require __DIR__ . '/page.php';
	return;
}
get_header();
$fn_credits = (array) get_option('fn_credits', []);
$fn_groups  = [
	'Product photos'           => fn($c) => str_starts_with($c['file'], 'products/'),
	'Home page and categories' => fn($c) => $c['file'] === 'home-hero.jpg' || str_starts_with($c['file'], 'categories/'),
	'Journal'                  => fn($c) => !str_contains($c['file'], '/') && $c['file'] !== 'home-hero.jpg',
];
$fn_source = fn($c) => ['flickr' => 'Flickr', 'wikimedia' => 'Wikimedia Commons', 'stocksnap' => 'StockSnap', 'wordpress' => 'WordPress Photo Directory'][$c['source'] ?? ''] ?? ($c['license'] === 'Unsplash License' ? 'Unsplash' : ($c['source'] ?? 'source'));
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], ['Photo credits']]); ?><header class="page-head g gs"><h1>Photo credits</h1><p>Fieldnote is a demo shop, so the product photos are demo photos: openly licensed pictures from Openverse that look like the product, not the product itself. The other photos come from Unsplash. Thank you to every photographer below.</p></header><?php
foreach ($fn_groups as $fn_name => $fn_test) {
	printf('<section class="section"><h2>%s</h2><ul class="credits g gs sm">', esc_html($fn_name));
	foreach (array_filter($fn_credits, $fn_test) as $c) {
		printf(
			'<li class="box"><strong>%s</strong>: photo by %s, <a href="%s" rel="nofollow">%s</a>, %s.</li>',
			esc_html($c['usedFor']),
			!empty($c['authorUrl']) ? sprintf('<a href="%s" rel="nofollow">%s</a>', esc_url($c['authorUrl']), esc_html($c['author'])) : esc_html($c['author']),
			esc_url($c['url']), esc_html($fn_source($c)),
			!empty($c['licenseUrl']) ? sprintf('<a href="%s" rel="license nofollow">%s</a>', esc_url($c['licenseUrl']), esc_html($c['license'])) : esc_html($c['license'])
		);
	}
	echo '</ul></section>';
}
?></div><?php
get_footer();
