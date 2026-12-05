</main>
<footer class="site-footer">
	<div class="wrap">
		<p><?php echo esc_html(get_option('fn_about')); ?></p>
		<p class="built">This copy: WordPress <?php echo esc_html(substr(get_bloginfo('version'), 0, 3)); ?> + Core Web Vitals plugin</p>
		<p>The same site in <a href="/nextjs/">Next.js</a> and <a href="/astro/">Astro</a>. Photos from Unsplash, credited under each article.</p>
	</div>
</footer>
<?php wp_footer(); ?>
</body>
</html>
