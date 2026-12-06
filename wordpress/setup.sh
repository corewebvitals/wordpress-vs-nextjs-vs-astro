#!/usr/bin/env bash
# Sets up the WordPress build in wordpress/site: WordPress on SQLite, WooCommerce, the Fieldnote theme, the shop and the
# journal, and the Core Web Vitals plugin for the page cache and the speculation rules only.
#
#   FN_PUBLIC_URL=https://example.com wordpress/setup.sh
#
# WooCommerce: the latest stable from downloads.wordpress.org (WC_VERSION=x.y.z for a fixed one).
# The Core Web Vitals plugin is downloaded from corewebvitals.io (version CWV_PLUGIN_VERSION),
# or copied from CWV_PLUGIN_DIR if you have it unpacked. CWV_PLUGIN=none builds the site without it.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd .. && pwd)
SITE="$PWD/site"
: "${FN_PUBLIC_URL:?set FN_PUBLIC_URL, e.g. https://localhost:8100}"
WP_VERSION=${WP_VERSION:-7.1.5}
WC_VERSION=${WC_VERSION:-latest-stable}
DL=${TMPDIR:-/tmp}

[ -f wp-cli.phar ] || curl -sSLo wp-cli.phar https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
wp() { php -d error_reporting=E_ERROR -d memory_limit=1G wp-cli.phar --path="$SITE" "$@"; }

rm -rf "$SITE"
mkdir -p "$SITE"
wp core download --version="$WP_VERSION" --skip-content --quiet
mkdir -p "$SITE/wp-content/plugins" "$SITE/wp-content/themes" "$SITE/wp-content/uploads"

# SQLite instead of MySQL: the same everywhere, nothing to install.
curl -sSLo "$DL/sqlite.zip" https://downloads.wordpress.org/plugin/sqlite-database-integration.latest-stable.zip
unzip -qo "$DL/sqlite.zip" -d "$SITE/wp-content/plugins"
sed -e "s#{SQLITE_IMPLEMENTATION_FOLDER_PATH}#$SITE/wp-content/plugins/sqlite-database-integration#" \
    -e "s#{SQLITE_PLUGIN}#sqlite-database-integration/load.php#" \
    "$SITE/wp-content/plugins/sqlite-database-integration/db.copy" > "$SITE/wp-content/db.php"

wp config create --dbname=wp --dbuser=x --dbpass=x --skip-check --quiet --extra-php <<PHP
define('WP_HOME', '$FN_PUBLIC_URL/wordpress');
define('WP_SITEURL', '$FN_PUBLIC_URL/wordpress');
define('WP_ENVIRONMENT_TYPE', 'production');
define('WP_DEBUG', false);
define('AUTOMATIC_UPDATER_DISABLED', true);
PHP

PASS=$(openssl rand -hex 16)
wp core install --url="$FN_PUBLIC_URL/wordpress" --title=Fieldnote --admin_user=admin --admin_password="$PASS" \
  --admin_email=admin@example.com --skip-email --quiet
echo "$PASS" > .admin-password

# Permalinks: posts (the journal) at /journal/<slug>/, its categories at /journal/category/<slug>/; products at
# /product/<slug>/ and /product-category/<slug>/ (WooCommerce's defaults, set below). 9 posts per journal page.
wp rewrite structure '/journal/%postname%/' --quiet
wp option update posts_per_page 9 --quiet
# Image sizes = the width steps of the other builds (320 ... 2048, thumbnails 160 and 320); the theme adds 400, 480,
# 640 and 1280, WooCommerce's thumbnail is the cart's 200 px square.
for kv in thumbnail_size_w=160 thumbnail_size_h=0 thumbnail_crop=0 medium_size_w=320 medium_size_h=0 \
          medium_large_size_w=768 medium_large_size_h=0 large_size_w=1024 large_size_h=0; do
  wp option update "${kv%%=*}" "${kv#*=}" --quiet
done

# WooCommerce, without its onboarding, "coming soon" mode, tracking or suggestions. EUR with the symbol left and two
# decimals. No taxes. Shipping calculation off: checkout is a demo, and the cart's shipping line (free from €75,
# otherwise €4.95) is computed in the browser by site.js, the same code the other builds run.
curl -sSLo "$DL/woocommerce.zip" "https://downloads.wordpress.org/plugin/woocommerce.$WC_VERSION.zip"
unzip -qo "$DL/woocommerce.zip" -d "$SITE/wp-content/plugins"
wp plugin activate woocommerce --quiet
wp eval 'WC_Install::install();' >/dev/null
wp eval '
  $options = [
    "woocommerce_coming_soon" => "no", "woocommerce_store_pages_only" => "no",
    "woocommerce_onboarding_profile" => ["skipped" => true, "completed" => true],
    "woocommerce_task_list_hidden" => "yes", "woocommerce_task_list_complete" => "yes", "woocommerce_extended_task_list_hidden" => "yes",
    "woocommerce_show_marketplace_suggestions" => "no", "woocommerce_allow_tracking" => "no", "woocommerce_analytics_enabled" => "no",
    "woocommerce_feature_order_attribution_enabled" => "no", "woocommerce_feature_site_visibility_badge_enabled" => "no",
    "woocommerce_default_country" => "NL", "woocommerce_currency" => "EUR", "woocommerce_currency_pos" => "left",
    "woocommerce_price_num_decimals" => 2, "woocommerce_price_decimal_sep" => ".", "woocommerce_price_thousand_sep" => ",",
    "woocommerce_calc_taxes" => "no", "woocommerce_prices_include_tax" => "no", "woocommerce_ship_to_countries" => "disabled",
    "woocommerce_enable_reviews" => "no", "woocommerce_manage_stock" => "no", "woocommerce_enable_guest_checkout" => "yes",
    "woocommerce_cart_redirect_after_add" => "no", "woocommerce_enable_ajax_add_to_cart" => "no",
    "woocommerce_thumbnail_cropping" => "1:1",
    "woocommerce_permalinks" => ["product_base" => "product", "category_base" => "product-category", "tag_base" => "product-tag", "attribute_base" => "", "use_verbose_page_rules" => false],
  ];
  foreach ($options as $k => $v) { update_option($k, $v); }
  delete_transient("_wc_activation_redirect");'

# Theme: the template files plus the shared front end. assets/ gets the two minified stylesheets as they are
# (shared/css/min: site.css and shop.css, each under 15 kB), the icon map (shared/icons.svg, used as <use href>) and
# the two fonts; site.js goes to assets/src/, from which fn_assets() builds assets/fieldnote.js (the WordPress cart adapter,
# then site.js).
cp -R theme/fieldnote "$SITE/wp-content/themes/"
mkdir -p "$SITE/wp-content/themes/fieldnote/assets/src"
cp "$ROOT"/shared/css/min/*.css "$ROOT"/shared/icons.svg "$ROOT"/shared/fonts/inter-latin-400-700.woff2 "$ROOT"/shared/fonts/fraunces-latin-600.woff2 \
   "$SITE/wp-content/themes/fieldnote/assets/"
cp "$ROOT/shared/site.js" "$SITE/wp-content/themes/fieldnote/assets/src/"
wp theme activate fieldnote --quiet

wp eval-file import.php "$ROOT"
wp eval 'fn_assets(true);'   # the stylesheets and the deferred script (cart adapter + site.js, with this site's Store API path)
wp rewrite flush --quiet

CWV_PLUGIN_VERSION=${CWV_PLUGIN_VERSION:-8.0.0}
if [ "${CWV_PLUGIN:-}" = "none" ]; then
  echo "CWV_PLUGIN=none: the WordPress build runs without the plugin and its page cache."
else
  if [ -n "${CWV_PLUGIN_DIR:-}" ]; then
    cp -R "$CWV_PLUGIN_DIR" "$SITE/wp-content/plugins/wp-core-web-vitals"
  else
    curl -sSLo "$DL/wp-core-web-vitals.zip" "https://www.corewebvitals.io/plugin/wp-core-web-vitals-$CWV_PLUGIN_VERSION.zip"
    unzip -qo "$DL/wp-core-web-vitals.zip" -d "$SITE/wp-content/plugins"
  fi
  wp plugin activate wp-core-web-vitals   # default settings: page cache and advanced-cache dropin on
  # The theme is built right, so the plugin only does what a theme can't: the page cache (served by its
  # advanced-cache dropin) and the speculation rules, set to "Custom", prerender, eager. The plugin already leaves out
  # WooCommerce's cart and checkout; the search page is excluded too (site.js prerenders /search/ itself when the
  # header search gets focus). The page cache keeps one copy of /search/: ?q= is a parameter it doesn't know, so
  # /search/?q=... is served from that copy (the HTML is the same for every query) and never written as a page of its
  # own; on such a hit WordPress doesn't run, so the preload of the query comes from Caddy (server/Caddyfile), not the
  # theme. Every front-end optimisation is off: the theme orders the head, links its CSS, defers
  # its one script and sets lazy/eager/fetchpriority itself. Then the page cache is cleared.
  wp eval '$s = get_option("wpcwv_settings");
    $s["cwv_combine_css"] = 0; // an int since plugin 8 (0 off, 1 smart bundles): false would read as the default, on
    foreach (["cwv_combine_inline_css","cwv_lazy_load_images","cwv_lazy_load_bg_images","cwv_async_render_images","cwv_img_width_height","cwv_lcp_auto","cwv_defer_scripts","cwv_footer_scripts","cwv_delay_analytics","cwv_bfcache","cwv_page_minify","cwv_page_remove_dns_prefetch","cwv_page_remove_preconnect","cwv_page_remove_prefetch","cwv_page_remove_preload","cwv_lazy_load_iframes","cwv_video_facades","cwv_text_rendering","cwv_lazy_load_icons"] as $k) { $s[$k] = false; }
    $s["cwv_speculation"] = 3; $s["cwv_speculation_mode"] = 2; $s["cwv_speculation_eagerness"] = 3;
    $s["cwv_speculation_exclude"] = "/search/*";
    update_option("wpcwv_settings", $s); do_action("switch_theme");'
fi
echo "WordPress ready: $FN_PUBLIC_URL/wordpress/ (admin password in wordpress/.admin-password)"
