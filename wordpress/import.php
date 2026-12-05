<?php
/**
 * Imports content/articles.json and content/site.json into WordPress.
 * Run by setup.sh: wp eval-file import.php <repo root>
 */
require_once ABSPATH . 'wp-admin/includes/media.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/image.php';

$root     = $args[0];
$site     = json_decode(file_get_contents("$root/content/site.json"), true);
$articles = json_decode(file_get_contents("$root/content/articles.json"), true);

update_option('blogname', $site['name']);
update_option('blogdescription', $site['tagline']);
update_option('fn_intro', $site['intro']);
update_option('fn_about', $site['about']);
update_option('fn_faq', $site['faq']);

// The defaults WordPress installs.
foreach (get_posts(['post_type' => ['post', 'page'], 'numberposts' => -1, 'post_status' => 'any']) as $old) {
	wp_delete_post($old->ID, true);
}

$cats = [];
foreach (array_keys($site['categories']) as $name) {
	$term = term_exists($name, 'category') ?: wp_insert_term($name, 'category', ['slug' => strtolower($name), 'description' => $site['categories'][$name]]);
	$cats[$name] = (int) $term['term_id'];
}

$authors = [];
foreach (array_unique(array_column($articles, 'author')) as $name) {
	$login = sanitize_user(strtolower(str_replace(' ', '.', $name)));
	$user  = get_user_by('login', $login);
	$authors[$name] = $user ? $user->ID : wp_insert_user([
		'user_login' => $login, 'user_pass' => wp_generate_password(32), 'display_name' => $name,
		'first_name' => explode(' ', $name)[0], 'role' => 'author', 'user_email' => "$login@example.com",
	]);
}

foreach (array_reverse($articles) as $a) {
	$id = wp_insert_post([
		'post_type' => 'post', 'post_status' => 'publish', 'post_name' => $a['slug'],
		'post_title' => $a['title'], 'post_content' => $a['html'], 'post_excerpt' => $a['excerpt'],
		'post_date' => $a['date'] . ' 08:00:00', 'post_author' => $authors[$a['author']],
		'post_category' => [$cats[$a['category']]],
	], true);
	update_post_meta($id, 'fn_reading_time', $a['readingTime']);

	$tmp = wp_tempnam($a['image']['file']);
	copy("$root/content/images/{$a['image']['file']}", $tmp);
	$att = media_handle_sideload(['name' => $a['image']['file'], 'tmp_name' => $tmp], $id, $a['image']['alt']);
	if (is_wp_error($att)) { WP_CLI::error($att); }
	update_post_meta($att, '_wp_attachment_image_alt', $a['image']['alt']);
	update_post_meta($att, 'fn_credit_author', $a['image']['credit']['author']);
	update_post_meta($att, 'fn_credit_url', $a['image']['credit']['url']);
	set_post_thumbnail($id, $att);
	WP_CLI::log("post {$a['slug']}");
}

wp_insert_post(['post_type' => 'page', 'post_status' => 'publish', 'post_name' => 'articles', 'post_title' => 'All articles']);
update_option('show_on_front', 'posts');
WP_CLI::success(count($articles) . ' articles imported');
