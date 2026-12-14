<?php
// The journal (the posts page, /journal/ and /journal/page/2/).
get_header();
fn_journal_listing('Journal', fn_demo() ? 'Field notes from the trail: skills, gear, planning and weather.' : '', null);
get_footer();
