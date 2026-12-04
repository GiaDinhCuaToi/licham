#!/usr/bin/env bash
# Bản quyền © 2026 Lê Đình Quý. Mọi quyền được bảo lưu.
# SAO LƯU TỰ ĐỘNG SANG NƠI THỨ HAI — xem .github/workflows/mirror-backup.yml.
# Chép nguyên repo này (đã mã hóa) + nhánh ảnh "anh" sang kho MIRROR_URL; các kho ảnh thêm (data/config.json →
# mediaRepos) chép sang kho CÙNG TÊN ở cùng chỗ với kho chính bên kia.
#   MIRROR_URL   = địa chỉ kho trống bên nơi sao lưu (nút Copy HTTPS), vd https://codeberg.org/ten-ban/licham.git
#   MIRROR_USER  = tên đăng nhập bên đó
#   MIRROR_TOKEN = token có quyền ghi kho
set -euo pipefail

BRANCH="${1:?Thiếu tên nhánh}"
SOURCE_HOST="${MIRROR_SOURCE_HOST:-https://github.com}"
if [ -z "${MIRROR_URL:-}" ] || [ -z "${MIRROR_TOKEN:-}" ]; then
  echo "Chưa đặt secret MIRROR_URL / MIRROR_USER / MIRROR_TOKEN — chưa sao lưu sang nơi thứ hai (xem trang Quản trị → Dung lượng & sao lưu)."
  exit 0
fi
clean="${MIRROR_URL#*://}"
clean="${clean#*@}"
URL="https://${MIRROR_USER:-oauth2}:${MIRROR_TOKEN}@${clean}"
case "$URL" in *.git) ;; *) URL="${URL%/}.git" ;; esac

git push --quiet --force "$URL" "HEAD:refs/heads/${BRANCH}"
echo "Đã chép dữ liệu (nhánh ${BRANCH}) sang nơi thứ hai."
MEDIA_BRANCH="${MIRROR_MEDIA_BRANCH:-anh}"
if git fetch --quiet origin "refs/heads/${MEDIA_BRANCH}:refs/remotes/origin/${MEDIA_BRANCH}" 2>/dev/null; then
  git push --quiet --force "$URL" "refs/remotes/origin/${MEDIA_BRANCH}:refs/heads/${MEDIA_BRANCH}"
  echo "Đã chép nhánh ảnh ${MEDIA_BRANCH}."
fi

[ -f data/config.json ] || exit 0
BASE="${URL%/*}"
REPOS="$(node -e 'const r=JSON.parse(require("fs").readFileSync("data/config.json","utf8")).mediaRepos;console.log((Array.isArray(r)?r:[]).filter(x=>/^[\w.-]+\/[\w.-]+$/.test(x)).join("\n"))')"
for repo in $REPOS; do
  name="${repo#*/}"
  src="${SOURCE_HOST}/${repo}.git"
  dst="${BASE}/${name}.git"
  here="$(git ls-remote "$src" "refs/heads/main" | cut -f1)"
  there="$(git ls-remote "$dst" "refs/heads/main" 2>/dev/null | cut -f1 || true)"
  if [ -n "$here" ] && [ "$here" = "$there" ]; then echo "Kho ảnh ${repo}: bên kia đã mới nhất."; continue; fi
  tmp="$(mktemp -d)"
  if git clone --quiet --bare --single-branch --branch main "$src" "$tmp/r.git" &&
     git -C "$tmp/r.git" push --quiet --force "$dst" "refs/heads/main:refs/heads/main"; then
    echo "Đã chép kho ảnh ${repo}."
  else
    echo "::warning::Chưa chép được kho ảnh ${repo} — kiểm tra đã tạo kho trống tên '${name}' bên nơi sao lưu chưa."
  fi
  rm -rf "$tmp"
done
