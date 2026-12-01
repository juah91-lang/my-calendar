#!/bin/sh
# 원장님 달력 배포 스크립트
# 사용법: sh deploy.sh
# 하는 일: main 브랜치와 gh-pages 브랜치를 GitHub에 올리고, Pages 상태를 확인합니다.
set -e
cd "$(dirname "$0")"

REMOTE=origin
BRANCH=main

echo "== 1) 저장소 확인 =="
gh repo view juah91-lang/my-calendar --json name,visibility,url >/dev/null && echo "저장소 OK"

echo "== 2) main push =="
git remote get-url $REMOTE >/dev/null 2>&1 || git remote add $REMOTE https://github.com/juah91-lang/my-calendar.git
git push -u $REMOTE $BRANCH

echo "== 3) gh-pages 브랜치 push (Pages 자동 활성화 시도) =="
git push $REMOTE $BRANCH:gh-pages --force || echo "gh-pages push 실패(무시 가능)"

echo "== 4) Pages 상태 =="
gh api repos/juah91-lang/my-calendar/pages --jq '.html_url, .status' 2>/dev/null || \
  echo "Pages API 권한 없음 → 저장소 Settings > Pages 에서 Branch: main / (root) 로 한 번 설정 필요"

echo "== 5) 응답 확인 =="
for i in 1 2 3 4 5 6; do
  code=$(curl -s -o /dev/null -w '%{http_code}' -m 20 https://juah91-lang.github.io/my-calendar/)
  echo "index.html -> $code"
  [ "$code" = "200" ] && break
  sleep 20
done
curl -s -m 20 https://juah91-lang.github.io/my-calendar/events.json | head -c 200
echo
