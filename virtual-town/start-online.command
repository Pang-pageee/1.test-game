#!/bin/sh
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then echo "Node.js가 없습니다. https://nodejs.org 에서 LTS 버전을 설치한 뒤 다시 실행하세요."; exit 1; fi
if ! command -v cloudflared >/dev/null && [ ! -f cloudflared ]; then echo "cloudflared가 없습니다. 터미널에서 brew install cloudflared 를 실행한 뒤 다시 켜세요."; exit 1; fi
if [ ! -f node_modules/ws/package.json ] || [ ! -f node_modules/qrcode/package.json ]; then echo "필요한 파일을 설치합니다. 처음 한 번만, 인터넷이 필요합니다."; npm ci --omit=dev --no-audit --no-fund || { echo "설치하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 실행하세요."; exit 1; }; fi
node server.js --open --online
