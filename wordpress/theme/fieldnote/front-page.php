<?php
get_header();
$fn_list   = fn_posts(7);
$feature = array_shift($fn_list);
$fcat    = fn_category($feature->ID);
?>
<section class="intro wrap">
	<h1><?php echo esc_html(get_bloginfo('description')); ?></h1>
	<p><?php echo esc_html(get_option('fn_intro')); ?></p>
</section>

<section class="feature wrap" aria-label="Latest article">
	<a href="<?php echo esc_url(get_permalink($feature)); ?>">
		<?php echo fn_image($feature, 'large', FN_FEATURE_SIZES, true); ?>
		<div class="feature-text">
			<p class="eyebrow"><?php echo esc_html($fcat?->name ?? ''); ?></p>
			<h2><?php echo esc_html(get_the_title($feature)); ?></h2>
			<p class="lead"><?php echo esc_html(get_the_excerpt($feature)); ?></p>
			<p class="meta"><?php echo fn_meta_line($feature, true); ?></p>
		</div>
	</a>
</section>

<section class="wrap">
	<div class="section-head">
		<h2>Latest articles</h2>
		<a href="<?php echo esc_url(home_url('/articles/')); ?>">All articles</a>
	</div>
	<ul class="cards">
		<?php foreach ($fn_list as $fn_item) { fn_card($fn_item); } ?>
	</ul>
</section>

<section class="faq wrap">
	<h2>Questions walkers ask</h2>
	<?php foreach ((array) get_option('fn_faq', []) as $item) : ?>
	<details>
		<summary><?php echo esc_html($item['q']); ?></summary>
		<p><?php echo esc_html($item['a']); ?></p>
	</details>
	<?php endforeach; ?>
</section>

<section class="wrap">
	<div class="signup">
		<h2>One walk-worthy email a month</h2>
		<p>New articles and a short note from the trail. No spam, unsubscribe any time.</p>
		<form novalidate>
			<label class="visually-hidden" for="email">Email address</label>
			<input type="email" id="email" name="email" placeholder="you@example.com" autocomplete="email" required>
			<button type="submit">Subscribe</button>
			<p class="signup-msg" role="status" aria-live="polite"></p>
		</form>
	</div>
</section>
<?php
get_footer();
