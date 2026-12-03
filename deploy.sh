#!/usr/bin/env bash
# 一键部署到 GitHub Pages
# 用法：bash deploy.sh <github用户名> <仓库名>
# 前置：已在 GitHub 网页创建空的 Public 仓库（不要勾 README）

set -e
OWNER="${1:?用法: bash deploy.sh <用户名> <仓库名>}"
REPO="${2:-valuation-kb}"
REMOTE="https://github.com/${OWNER}/${REPO}.git"

cd "$(dirname "$0")"

if [ ! -d .git ]; then
  git init -q
  git branch -M main
fi

git add -A
git -c user.name="$OWNER" -c user.email="${OWNER}@users.noreply.github.com" \
    commit -m "feat: 估值知识库站点" -q || echo "（无变更可提交）"

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REMOTE"
else
  git remote add origin "$REMOTE"
fi

git push -u origin main

echo ""
echo "✅ 已推送到 $REMOTE"
echo "👉 接下来：仓库 Settings → Pages → Source 选 main / (root) → Save"
echo "   约 1 分钟后访问 https://${OWNER}.github.io/${REPO}/"
