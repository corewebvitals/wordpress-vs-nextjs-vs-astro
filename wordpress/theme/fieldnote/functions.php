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
	// The same width steps as the Next.js and Astro builds: without 1280 a phone at DPR 3 (~1050 px) jumps to 1536.
	add_image_size('fieldnote-1280', 1280, 0);
});

// Sub-sizes as AVIF (the original upload stays JPEG and is not in srcset: it is wider than 2048px).
add_filter('image_editor_output_format', function (array $formats): array {
	$formats['image/jpeg'] = 'image/avif';
	return $formats;
});

// GD's AVIF quality scale runs high: at the default (82) a 1024px photo is ~190 kB. At 45 it is ~65 kB,
// the same weight Next.js and Astro produce with their defaults.
add_filter('wp_editor_set_quality', fn(int $quality, string $mime): int => $mime === 'image/avif' ? 45 : $quality, 10, 2);

// Nothing to enqueue: the stylesheet and the script are inline (see wp_head and wp_footer below).
add_action('wp_enqueue_scripts', function () {
	$dir = get_template_directory();
	$uri = get_template_directory_uri();

	// A classic theme without blocks needs none of these.
	foreach (['wp-block-library', 'wp-block-library-theme', 'classic-theme-styles', 'global-styles'] as $handle) {
		wp_dequeue_style($handle);
	}
}, 20);

// The head in the order a slow line needs it: the LCP image first, then the font faces and the CSS inline (2.7 kB: as a
// file it is render-blocking and can queue behind the image). The same order the Astro and Next.js builds print.
add_action('wp_head', function () {
	$lcp = fn_lcp_image();
	if ($lcp) {
		[$id, $size, $sizes] = $lcp;
		printf(
			'<link rel="preload" as="image" type="image/avif" imagesrcset="%s" imagesizes="%s" fetchpriority="high">' . "\n",
			esc_attr((string) wp_get_attachment_image_srcset($id, $size)),
			esc_attr($sizes)
		);
	}
	// The font: no preload (it would share the slow line with the LCP image), and a metric-matched fallback so the
	// swap shifts nothing.
	$font = get_template_directory_uri() . '/assets/inter-latin-var.woff2';
	printf(
		"<style id=\"fieldnote-fonts\">@font-face{font-family:Inter;src:url(%s) format('woff2');font-weight:100 900;font-style:normal;font-display:swap}%s</style>\n",
		esc_url($font),
		fn_fallback_face()
	);
	printf("<style id=\"fieldnote-css\">%s</style>\n", file_get_contents(get_template_directory() . '/assets/site.css'));
}, 1);

// The script inline at the end of the body, as Astro does with the same file: 2 kB, so a separate file only adds a
// request on the slow line, and until it arrives a tap on the menu does nothing. A module, so it runs once the HTML is
// parsed. Comment lines are left out.
add_action('wp_footer', function () {
	$js = file_get_contents(get_template_directory() . '/assets/site.js');
	$js = preg_replace('~^\s*//.*\R~m', '', $js);
	printf("<script type=\"module\">%s</script>\n", $js);
}, 20);

/** The LCP image of the page being shown: [attachment id, size, sizes], or null. */
function fn_lcp_image(): ?array {
	if (is_front_page()) {
		$post = fn_posts(1)[0] ?? null;
		return $post ? [(int) get_post_thumbnail_id($post), 'large', FN_FEATURE_SIZES] : null;
	}
	if (is_page('articles')) {
		$post = fn_posts(1)[0] ?? null;
		return $post ? [(int) get_post_thumbnail_id($post), 'medium_large', FN_CARD_SIZES] : null;
	}
	if (is_singular('post')) {
		return [(int) get_post_thumbnail_id(get_queried_object_id()), 'large', FN_POST_SIZES];
	}
	return null;
}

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

function fn_card(WP_Post $post, bool $lcp = false): void {
	$cat = fn_category($post->ID);
	?>
	<li class="card" data-category="<?php echo esc_attr($cat?->slug ?? ''); ?>">
		<a href="<?php echo esc_url(get_permalink($post)); ?>">
			<?php echo fn_image($post, 'medium_large', FN_CARD_SIZES, $lcp); ?>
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
