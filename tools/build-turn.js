'use strict';
/* 턴제판(turn/)을 따로 열 수 있는 폴더로 묶는다. 쓰는 소리만 골라 함께 담는다.
   실행: node tools/build-turn.js <출력 폴더(저장소 밖, 비어 있어야 함)> [컷신 폴더(기본 cutscene/, 없으면 컷신 없이)] */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] && path.resolve(process.argv[2]);
if (!OUT || OUT === ROOT || OUT.startsWith(ROOT + path.sep)) { console.error('저장소 밖의 출력 폴더를 주세요'); process.exit(1); }
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length) { console.error('출력 폴더가 비어 있지 않습니다'); process.exit(1); }
fs.cpSync(path.join(ROOT, 'turn'), OUT, { recursive: true });
const html = path.join(OUT, 'index.html'); fs.writeFileSync(html, fs.readFileSync(html, 'utf8').replace('<html lang="ko">', '<html lang="ko" data-audio="audio/" data-cut="cutscene/">'));
const cut = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, 'cutscene'), film = fs.existsSync(cut); if (film) fs.cpSync(cut, path.join(OUT, 'cutscene'), { recursive: true, filter: f => !/index\.html$|README\.md$/.test(f) });
const src = fs.readdirSync(path.join(OUT, 'js')).map(f => fs.readFileSync(path.join(OUT, 'js', f), 'utf8')).join('\n');
const names = [...new Set(fs.readdirSync(path.join(ROOT, 'audio')).map(f => f.replace(/\.mp3$/, '')).filter(n => src.includes(`'${n}'`)))];
fs.mkdirSync(path.join(OUT, 'audio'), { recursive: true }); for (const n of names) fs.copyFileSync(path.join(ROOT, 'audio', n + '.mp3'), path.join(OUT, 'audio', n + '.mp3'));
console.log(`소리 ${names.length}개와 함께 ${OUT}에 묶었습니다${film ? '' : ' (컷신 폴더가 없어 컷신은 빠졌습니다)'}`);
