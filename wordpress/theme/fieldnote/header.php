<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width, initial-scale=1">
<?php if (is_singular() && has_excerpt()) : ?><meta name="description" content="<?php echo esc_attr(get_the_excerpt()); ?>">
<?php elseif (is_front_page()) : ?><meta name="description" content="<?php echo esc_attr(get_option('fn_intro')); ?>">
<?php endif; ?>
<?php wp_head(); ?>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
	<div class="wrap header-inner">
		<a class="logo" href="<?php echo esc_url(home_url('/')); ?>"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M2 27 12.5 9l6.2 10.4 3.8-5.4L30 27z"/></svg>Fieldnote</a>
		<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
		<nav id="site-nav" class="site-nav" aria-label="Main">
			<ul>
				<li><a href="<?php echo esc_url(home_url('/articles/')); ?>">All articles</a></li>
				<?php foreach (['skills' => 'Skills', 'gear' => 'Gear', 'planning' => 'Planning', 'weather' => 'Weather'] as $slug => $name) : ?>
				<li><a href="<?php echo esc_url(home_url('/articles/#' . $slug)); ?>"><?php echo esc_html($name); ?></a></li>
				<?php endforeach; ?>
			</ul>
		</nav>
	</div>
</header>
<main id="main">
