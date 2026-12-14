<?php
// Contact: the page text, a form that validates and thanks in place (it sends nothing), and the store details.
// On another shop (no demo store details, a form that would send nothing) a contact page is an ordinary page.
if (!fn_demo()) {
	require __DIR__ . '/page.php';
	return;
}
get_header();
$fn_page = get_queried_object();
$fn_s    = fn_site('store');
?><div class="wrap"><?php fn_breadcrumbs([['Home', fn_url()], [$fn_page->post_title]]); ?><header class="page-head g gs"><h1><?php echo esc_html($fn_page->post_title); ?></h1></header><div class="split"><div><div class="prose"><?php echo apply_filters('the_content', $fn_page->post_content); ?></div><form class="contact-form" data-contact-form novalidate><div class="g form-grid"><?php
fn_field(['id' => 'contact-name', 'name' => 'name', 'label' => 'Name', 'autocomplete' => 'name', 'error' => 'Enter your name.']);
fn_field(['id' => 'contact-email', 'name' => 'email', 'label' => 'Email address', 'type' => 'email', 'autocomplete' => 'email', 'error' => 'Enter an email address, like you@example.com.']);
fn_field(['id' => 'contact-subject', 'name' => 'subject', 'label' => 'Subject', 'required' => false, 'full' => true]);
fn_field(['id' => 'contact-message', 'name' => 'message', 'label' => 'Message', 'as' => 'textarea', 'error' => 'Write your question or message.', 'full' => true]);
?></div><button class="btn btn--primary" type="submit">Send message</button></form><div class="note" data-form-done tabindex="-1" hidden><h2>Thanks, we have your message</h2><p>This is a demo shop, so nothing was sent. In a real shop we would answer within one working day.</p></div></div><aside class="store-info box pad" aria-label="Store details"><h2><?php echo esc_html($fn_s['name']); ?></h2><address><?php echo esc_html($fn_s['street']); ?><br><?php echo esc_html($fn_s['city']); ?><br><?php echo esc_html($fn_s['country']); ?></address><dl><?php
foreach ($fn_s['hours'] as [$day, $time]) {
	printf('<dt>%s</dt><dd>%s</dd>', esc_html($day), esc_html($time));
}
?></dl><p>Phone <a href="tel:<?php echo esc_attr($fn_s['phoneHref']); ?>"><?php echo esc_html($fn_s['phone']); ?></a><br>Email <a href="mailto:<?php echo esc_attr($fn_s['email']); ?>"><?php echo esc_html($fn_s['email']); ?></a></p></aside></div></div><?php
get_footer();
