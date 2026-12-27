#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
python3 ios/scripts/prepare.py .
mkdir -p ios/App/Assets.xcassets/AppIcon.appiconset
printf '{"info":{"author":"xcode","version":1}}\n' > ios/App/Assets.xcassets/Contents.json
sips -z 1024 1024 icon-512.png --out ios/App/Assets.xcassets/AppIcon.appiconset/AppIcon.png >/dev/null
printf '{"images":[{"filename":"AppIcon.png","idiom":"universal","platform":"ios","size":"1024x1024"}],"info":{"author":"xcode","version":1}}\n' > ios/App/Assets.xcassets/AppIcon.appiconset/Contents.json
cd ios
xcodegen generate
