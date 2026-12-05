<?php
/**
 * Fieldnote theme: the WordPress build of the test.
 * Same HTML and CSS as the Next.js and Astro builds; vanilla JS, deferred.
 */

const FN_FEATURE_SIZES = '(min-width: 1240px) 714px, (min-width: 900px) 58vw, calc(100vw - 40px)';
const FN_CARD_SIZES    = '(min-width: 1240px) 371px, (min-width: 704px) calc(50vw - 32px), calc(100vw - 40px)';
const FN_POST_SIZES    = '(min-width: 800px) 720px, calc(100vw - 40px)';

add_action('after_setup_theme', function () {
	add_theme_support('title-tag');
	add_theme_support('post-thumbnails');
	add_theme_support('html5', ['script', 'style', 'caption', 'search-form']);
	add_theme_support('responsive-embeds');
});

// Sub-sizes as AVIF (the original upload stays JPEG and is not in srcset: it is wider than 2048px).
add_filter('image_editor_output_format', function (array $formats): array {
	$formats['image/jpeg'] = 'image/avif';
	return $formats;
});

// GD's AVIF quality scale runs high: at the default (82) a 1024px photo is ~190 kB. At 45 it is ~65 kB,
// the same weight Next.js and Astro produce with their defaults.
add_filter('wp_editor_set_quality', fn(int $quality, string $mime): int => $mime === 'image/avif' ? 45 : $quality, 10, 2);

// Only what this theme needs: one stylesheet, one deferred script.
add_action('wp_enqueue_scripts', function () {
	$dir = get_template_directory();
	$uri = get_template_directory_uri();
	wp_enqueue_style('fieldnote', $uri . '/assets/site.css', [], (string) filemtime($dir . '/assets/site.css'));
	wp_enqueue_script('fieldnote', $uri . '/assets/site.js', [], (string) filemtime($dir . '/assets/site.js'), ['strategy' => 'defer', 'in_footer' => false]);

	// A classic theme without blocks needs none of these.
	foreach (['wp-block-library', 'wp-block-library-theme', 'classic-theme-styles', 'global-styles'] as $handle) {
		wp_dequeue_style($handle);
	}
}, 20);

// Fonts: preload the one variable font file, and a metric-matched fallback so the swap shifts nothing.
add_action('wp_head', function () {
	$font = get_template_directory_uri() . '/assets/inter-latin-var.woff2';
	printf('<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n", esc_url($font));
	printf(
		"<style id=\"fieldnote-fonts\">@font-face{font-family:Inter;src:url(%s) format('woff2');font-weight:100 900;font-style:normal;font-display:swap}%s</style>\n",
		esc_url($font),
		fn_fallback_face()
	);
}, 1);

function fn_fallback_face(): string {
	// Arial scaled to Inter's metrics (same numbers Next.js computes for next/font).
	return "@font-face{font-family:'Inter Fallback';src:local('Arial');ascent-override:89.79%;descent-override:22.36%;line-gap-override:0%;size-adjust:107.89%}";
}

// Head clean-up: nothing here a visitor needs.
// Block presets (colours, gradients, spacing) that a classic theme without blocks never uses.
remove_action('wp_enqueue_scripts', 'wp_enqueue_global_styles');
remove_action('wp_footer', 'wp_enqueue_global_styles', 1);
remove_action('wp_body_open', 'wp_global_styles_render_svg_filters');
remove_action('wp_head', 'print_emoji_detection_script', 7);
remove_action('wp_print_styles', 'print_emoji_styles');
remove_action('wp_head', 'wp_generator');
remove_action('wp_head', 'rsd_link');
remove_action('wp_head', 'wlwmanifest_link');
remove_action('wp_head', 'wp_shortlink_wp_head');
remove_action('wp_head', 'wp_oembed_add_discovery_links');
remove_action('wp_head', 'feed_links_extra', 3);
add_filter('wp_img_tag_add_auto_sizes', '__return_false'); // we always pass real sizes

/** Data helpers */
function fn_category(int $post_id): ?WP_Term {
	$terms = get_the_category($post_id);
	return $terms[0] ?? null;
}

function fn_meta_line(WP_Post $post, bool $with_author = false): string {
	$parts = [];
	if ($with_author) {
		$parts[] = 'By ' . esc_html(get_the_author_meta('display_name', (int) $post->post_author));
	}
	$parts[] = sprintf('<time datetime="%s">%s</time>', esc_attr(get_the_date('Y-m-d', $post)), esc_html(get_the_date('F j, Y', $post)));
	$parts[] = (int) get_post_meta($post->ID, 'fn_reading_time', true) . ' min read';
	return implode(' · ', $parts);
}

function fn_image(WP_Post $post, string $size, string $sizes, bool $lcp = false): string {
	$attr = ['sizes' => $sizes, 'decoding' => 'async'];
	if ($lcp) {
		$attr['fetchpriority'] = 'high';
		$attr['loading'] = 'eager';
	} else {
		$attr['loading'] = 'lazy';
	}
	return wp_get_attachment_image((int) get_post_thumbnail_id($post), $size, false, $attr);
}

function fn_card(WP_Post $post): void {
	$cat = fn_category($post->ID);
	?>
	<li class="card" data-category="<?php echo esc_attr($cat?->slug ?? ''); ?>">
		<a href="<?php echo esc_url(get_permalink($post)); ?>">
			<?php echo fn_image($post, 'medium_large', FN_CARD_SIZES); ?>
			<div class="card-body">
				<p class="eyebrow"><?php echo esc_html($cat?->name ?? ''); ?></p>
				<h3><?php echo esc_html(get_the_title($post)); ?></h3>
				<p class="excerpt"><?php echo esc_html(get_the_excerpt($post)); ?></p>
				<p class="meta"><?php echo fn_meta_line($post); ?></p>
			</div>
		</a>
	</li>
	<?php
}

function fn_posts(int $count = -1, array $extra = []): array {
	return get_posts(array_merge(['numberposts' => $count, 'post_status' => 'publish', 'orderby' => 'date', 'order' => 'DESC'], $extra));
}
