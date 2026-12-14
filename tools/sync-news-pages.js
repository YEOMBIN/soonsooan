#!/usr/bin/env node
/* 2026-12-14~ 칼럼·공지사항 목록은 tools/build-board.js 가 data/board.json(게시판 전체 글 + 분류)으로 만듭니다.
   예전 명령을 그대로 써도 되도록 build-board.js 를 실행만 합니다. */
'use strict';
require('child_process').execFileSync(process.execPath, [require('path').join(__dirname, 'build-board.js')], { stdio: 'inherit' });
