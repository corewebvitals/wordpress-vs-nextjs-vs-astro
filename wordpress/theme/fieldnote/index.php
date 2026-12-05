<?php
// Fallback for anything without its own template (category, date and author archives redirect to /articles/).
get_header();
?>
<section class="wrap">
	<h1>Not here</h1>
	<p><a href="<?php echo esc_url(home_url('/articles/')); ?>">See all articles</a>.</p>
</section>
<?php
get_footer();
