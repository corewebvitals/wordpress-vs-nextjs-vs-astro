#!/usr/bin/env bash
# Sets up the WordPress build in wordpress/site: WordPress on SQLite, the Fieldnote theme,
# the content, and the Core Web Vitals plugin with its default settings (speculation: prerender, eager).
#
#   FN_PUBLIC_URL=https://example.com wordpress/setup.sh
#
# The Core Web Vitals plugin is downloaded from corewebvitals.io (version CWV_PLUGIN_VERSION),
# or copied from CWV_PLUGIN_DIR if you have it unpacked. CWV_PLUGIN=none builds the site without it.
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd .. && pwd)
SITE="$PWD/site"
: "${FN_PUBLIC_URL:?set FN_PUBLIC_URL, e.g. https://localhost:8100}"
WP_VERSION=${WP_VERSION:-7.1.5}

[ -f wp-cli.phar ] || curl -sSLo wp-cli.phar https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar
wp() { php -d error_reporting=E_ERROR wp-cli.phar --path="$SITE" "$@"; }

rm -rf "$SITE"
mkdir -p "$SITE"
wp core download --version="$WP_VERSION" --skip-content --quiet
mkdir -p "$SITE/wp-content/plugins" "$SITE/wp-content/themes" "$SITE/wp-content/uploads"

# SQLite instead of MySQL: the same everywhere, nothing to install.
curl -sSLo /tmp/sqlite.zip https://downloads.wordpress.org/plugin/sqlite-database-integration.latest-stable.zip
unzip -qo /tmp/sqlite.zip -d "$SITE/wp-content/plugins"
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
wp rewrite structure '/%postname%/' --quiet

# Theme: the template files plus the shared CSS, JS and font.
cp -R theme/fieldnote "$SITE/wp-content/themes/"
cp "$ROOT/shared/site.css" "$ROOT/shared/site.js" "$ROOT/shared/fonts/inter-latin-var.woff2" "$SITE/wp-content/themes/fieldnote/assets/"
wp theme activate fieldnote --quiet

wp eval-file import.php "$ROOT"

CWV_PLUGIN_VERSION=${CWV_PLUGIN_VERSION:-8.0.0}
if [ "${CWV_PLUGIN:-}" = "none" ]; then
  echo "CWV_PLUGIN=none: the WordPress build runs without the plugin and its page cache."
else
  if [ -n "${CWV_PLUGIN_DIR:-}" ]; then
    cp -R "$CWV_PLUGIN_DIR" "$SITE/wp-content/plugins/wp-core-web-vitals"
  else
    curl -sSLo /tmp/wp-core-web-vitals.zip "https://www.corewebvitals.io/plugin/wp-core-web-vitals-$CWV_PLUGIN_VERSION.zip"
    unzip -qo /tmp/wp-core-web-vitals.zip -d "$SITE/wp-content/plugins"
  fi
  wp plugin activate wp-core-web-vitals   # default settings: page cache and advanced-cache dropin on
  # One change from the defaults: speculation "Custom", prerender, eager (the default, Adaptive, prefetches and
  # prerenders on hover). Astro prints the same rules. Then the page cache is cleared.
  wp eval '$s = get_option("wpcwv_settings"); $s["cwv_speculation"] = 3; $s["cwv_speculation_mode"] = 2; $s["cwv_speculation_eagerness"] = 3; update_option("wpcwv_settings", $s); do_action("switch_theme");'
fi
echo "WordPress ready: $FN_PUBLIC_URL/wordpress/ (admin password in wordpress/.admin-password)"
