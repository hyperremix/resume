#!/bin/sh
# Fetches the sources, builds Fredrik and his daughter in Blender and packs them for the site. See README.md.
set -e
cd "$(dirname "$0")"
mkdir -p sources

if [ ! -d sources/makehuman ]; then
  git clone --filter=blob:none --no-checkout https://github.com/makehumancommunity/makehuman.git sources/makehuman
  git -C sources/makehuman sparse-checkout set makehuman/data/3dobjs makehuman/data/targets makehuman/data/rigs
  git -C sources/makehuman checkout -q a8bc2d54ff0ac92e78ff71431b1023eda42bf482
fi

if [ ! -d sources/system ]; then
  curl -fo sources/system.zip http://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip
  echo "b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107  sources/system.zip" | shasum -a 256 -c
  unzip -q sources/system.zip -d sources/system
fi

blender -b --factory-startup --python-exit-code 1 -P build.py
blender -b --factory-startup --python-exit-code 1 -P daughter.py
npx --yes gltfpack@1.3.0 -i sources/figure.glb -o ../public/figure.glb -cc -kn -vp 14 -vt 12 -vn 8
npx --yes gltfpack@1.3.0 -i sources/daughter.glb -o ../public/daughter.glb -cc -kn -vp 14 -vt 12 -vn 8
