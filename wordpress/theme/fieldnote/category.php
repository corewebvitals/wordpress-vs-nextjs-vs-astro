<?php
// A journal category (/journal/category/<slug>/).
get_header();
$fn_term = get_queried_object();
fn_journal_listing($fn_term->name, $fn_term->description, $fn_term);
get_footer();
