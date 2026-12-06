# 타임플렉스 포털판 (CrazyGames 등 게임 포털 제출용)

원본은 하나다: `timeflex/src/`. 지인 링크 판과 포털판은 같은 원본에서 빌드만 다르게 한다(2026-11-28 합침).

## 빌드
```
cd timeflex/src
node tools/build.js          # 지인 링크 판 → timeflex/out/index.html → timeflex/index.html로 덮어써 올림
node tools/build.js portal   # 포털판 → timeflex/out_portal/index.html (커밋하지 않음) → zip으로 포털에 제출
```

## 두 판의 차이 (빌드가 알아서 나눔)
| | 지인 링크 판 | 포털판 |
|---|---|---|
| 틀 | `src/template.html`: 카카오톡에서 크롬으로 넘기기, 홈 화면 추가(manifest, 아이콘, 서비스 워커), 한국어 제목 | `src/template_portal.html`: 위 셋 없음, 영어 제목(포털 요건) |
| 관리자 모드 | `admin.js` 넣음 | 뺌 |
| 나머지 | 같음: 한국어/영어(`i18n.js`, `i18n_tf_en.js`), PC 가로 화면 가운데 기둥, 처음 온 사람 1-1 바로 시작(포털판은 읽는 동안 타이틀 대신 도는 표시만, v1.27.1), 광고 없음, 키보드(`portal.js`, `style_zportal.css`) | 같음 |

## 이 폴더
- `videos/`: 미리보기 영상 2개(가로 1920x1080, 세로 1080x1620, 18초, 30fps, 무음, 첫 0.7초 표지). 다시 만들기: 포털판 빌드 뒤 저장소 맨 위에서 `NODE_PATH=$(npm root -g) node timeflex/portal/tools/video.js <작업 폴더>` (ffmpeg, PIL 필요). 그림이나 기술 연출이 바뀌면 다시 만든다
- `CrazyGames_요건점검.md`: v1.5 요건 자체 점검(2026-11-28)
- `covers/`: 포털 표지 3장(1920x1080, 800x1200, 800x800)
- `tools/`: 영어 사전 만들기(gen.py, en_*.tsv), 번역 빠짐 검사(check.py), 화면 순회 시험(sweep*.py, flow.py, shots.py), 표지(cover.py). 작업 공간 경로가 박혀 있는 것이 있어 쓸 때 경로를 맞춘다

## 확인 (2026-11-28)
- `node tools/build.js portal` 결과가 PC2 `C:\Users\jjuni\AI수익사업\타임플렉스_포털판\index.html`(v1.5)과 바이트까지 같음
- 지인 판: 휴대폰 400x760, PC 1280x720에서 오류 0
