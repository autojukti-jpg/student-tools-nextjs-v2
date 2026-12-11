#!/bin/sh
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null || { echo "Node.js install koro: https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm ci || exit 1
echo "Browser-e kholo: http://localhost:3000/student-tools-nextjs/"
npm run dev
