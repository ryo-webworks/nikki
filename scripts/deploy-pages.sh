#!/bin/sh
# GitHub Pages に置く：テスト → /nikki/ 用に作る → gh-pages ブランチに送る
set -eu
cd "$(dirname "$0")/.."
REPO_URL=$(git remote get-url origin)
NAME=$(basename "$REPO_URL" .git)

npm test
BASE_PATH="/$NAME/" npm run build
cp dist/index.html dist/404.html # 途中の画面を直接開いたときもアプリを返す
touch dist/.nojekyll

cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git commit -q -m "deploy $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$REPO_URL" gh-pages
rm -rf .git
echo "送りました：https://$(gh api user -q .login).github.io/$NAME/"
