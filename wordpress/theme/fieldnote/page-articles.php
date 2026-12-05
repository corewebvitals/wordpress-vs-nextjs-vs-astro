<?php
get_header();
$fn_list = fn_posts();
?>
<section class="archive wrap">
	<h1>All articles</h1>
	<div class="filters" role="group" aria-label="Filter articles">
		<button type="button" data-filter="all" aria-pressed="true">All</button>
		<?php foreach (['skills' => 'Skills', 'gear' => 'Gear', 'planning' => 'Planning', 'weather' => 'Weather'] as $slug => $name) : ?>
		<button type="button" data-filter="<?php echo esc_attr($slug); ?>" aria-pressed="false"><?php echo esc_html($name); ?></button>
		<?php endforeach; ?>
		<label class="search"><span class="visually-hidden">Search articles</span><input type="search" placeholder="Search articles"></label>
	</div>
	<p class="count" role="status"><?php echo count($fn_list); ?> articles</p>
	<ul class="cards">
		<?php foreach ($fn_list as $fn_i => $fn_item) { fn_card($fn_item, $fn_i === 0); } ?>
	</ul>
	<p class="empty" hidden>No articles match.</p>
</section>
<?php
get_footer();
