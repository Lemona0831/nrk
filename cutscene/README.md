# 컷신

보스 "검은 수도원장" 등장 컷신입니다. 어느 판에서나 불러 쓸 수 있게 이 폴더만으로 돌아갑니다. `index.html`을 열면 컷신만 볼 수 있습니다.

## 불러오기

```html
<script src="../cutscene/cutscene.js"></script>
```

```js
Cutscene.preload('abbot');       // 보스 방 앞에서 미리 받기 (약 0.5MB)
await Cutscene.play('abbot');    // 끝나거나 건너뛰면 이어진다
await Cutscene.play('abbot', { short: true }); // 두 번째부터: 이름이 나오는 마지막 장면만
```

- 재생하는 동안 게임의 시간과 음악은 부르는 쪽에서 멈춥니다. 보스 음악은 `await` 뒤에 켜면 됩니다.
- 재생 중의 `keydown`은 컷신이 가로챕니다. `keyup`은 게임에도 갑니다.
- 그림을 못 받으면 경고만 남기고 `{ skipped: true, error }`로 바로 끝납니다. 게임은 멈추지 않습니다.
- 옵션: `volume`(0~1, 기본 0.6, 0이면 소리 없음), `short`, `name`(보스 이름), `lines`(장면 번호 → 대사, 예 `{ 1: '…' }`), `parent`, `wait`(기다리는 시간 ms).
- 조작: 누르기 · Enter · Space · J · K · L · Z · X · 패드 A는 다음 장면, Esc · 패드 Start · "건너뛰기"는 끝내기.

## 파일

- `cutscene.js`: 카메라, 불빛, 안개, 재, 대사, 종소리. 장면 길이와 대사는 맨 위 `SCENES`
- `abbot/`: 배경 · 마검사 · 수도원장 겹 그림, 불빛 자리(`light.png`), 흔들리는 자리(`mask.png`)
- `SongMyung.woff2`: 송명체(OFL, `SongMyung-OFL.txt`)
