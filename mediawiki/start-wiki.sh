#!/bin/sh
set -eu
data=/var/lib/srd-wiki
cd /var/www/html
mkdir -p "$data"
if [ ! -f "$data/LocalSettings.php" ]; then
    php maintenance/run.php install --dbtype sqlite --dbname srd --dbpath "$data" \
        --confpath "$data" --server http://localhost:8080 --scriptpath= \
        --skins Vector --passfile /proc/self/fd/3 'D&D SRD 5.1' Admin 3<<EOF
${WIKI_ADMIN_PASSWORD}
EOF
fi
ln -sfn "$data/LocalSettings.php" LocalSettings.php
if ! grep -Fq "'vector'; // SRD classic skin" "$data/LocalSettings.php"; then
    cat >> "$data/LocalSettings.php" <<'EOF'

$wgDefaultSkin = 'vector'; // SRD classic skin
$wgLogos = [ '1x' => "$wgScriptPath/dice-d20.svg", 'icon' => "$wgScriptPath/dice-d20.svg" ];
$wgFavicon = "$wgScriptPath/dice-d20.svg";
$wgRightsPage = 'Legal';
$wgRightsText = 'Creative Commons Attribution 4.0 International';
$wgGroupPermissions['*']['edit'] = false;
$wgGroupPermissions['*']['createaccount'] = false;
EOF
fi
chown -R www-data:www-data "$data"
chmod 640 "$data/LocalSettings.php"
if [ ! -f "$data/.srd-imported" ]; then
    su -s /bin/sh www-data -c 'php maintenance/run.php importDump /opt/srd/srd.xml'
    su -s /bin/sh www-data -c 'php maintenance/run.php runJobs --quiet'
    touch "$data/.srd-imported"
fi
exec apache2-foreground
