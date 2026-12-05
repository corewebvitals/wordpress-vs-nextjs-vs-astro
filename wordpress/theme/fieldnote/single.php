<?php
get_header();
the_post();
$fn_post = get_post();
$cat     = fn_category($fn_post->ID);
$thumb   = (int) get_post_thumbnail_id($fn_post);
$related = fn_posts(3, ['category' => $cat?->term_id ?? 0, 'exclude' => [$fn_post->ID]]);
if (count($related) < 3) {
	$related = array_merge($related, fn_posts(3 - count($related), ['exclude' => array_merge([$fn_post->ID], wp_list_pluck($related, 'ID'))]));
}
?>
<article class="post wrap">
	<header class="post-header">
		<p class="eyebrow"><a href="<?php echo esc_url(home_url('/articles/#' . ($cat?->slug ?? ''))); ?>"><?php echo esc_html($cat?->name ?? ''); ?></a></p>
		<h1><?php the_title(); ?></h1>
		<p class="lead"><?php echo esc_html(get_the_excerpt()); ?></p>
		<p class="meta"><?php echo fn_meta_line($fn_post, true); ?></p>
	</header>
	<figure class="post-hero">
		<?php echo fn_image($fn_post, 'large', FN_POST_SIZES, true); ?>
		<figcaption>Photo: <a href="<?php echo esc_url(get_post_meta($thumb, 'fn_credit_url', true)); ?>"><?php echo esc_html(get_post_meta($thumb, 'fn_credit_author', true)); ?></a> on Unsplash</figcaption>
	</figure>
	<div class="prose">
		<?php echo apply_filters('the_content', $fn_post->post_content); ?>
	</div>
</article>

<section class="related wrap">
	<h2>More in <?php echo esc_html($cat?->name ?? ''); ?></h2>
	<ul class="cards">
		<?php foreach ($related as $item) { fn_card($item); } ?>
	</ul>
</section>
<?php
get_footer();
