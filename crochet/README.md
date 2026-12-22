# 코바늘 도안 메이커

글로 적은 코바늘 도안을 기호도안으로 그려 주는 도구. 게임이 아니고 따로 쓰는 앱이다.

- 링크: https://jjuni5885-commits.github.io/Tower-test/crochet/
- 빌드 없음. `index.html`이 `css/app.css`와 `js/*.js`를 그대로 불러 쓴다
- 저장 키 `crochet.v1`(localStorage). 바꾸면 쓰는 사람의 도안이 사라진다
- 시험용 손잡이 `window.__cr`

## 파일

| 파일 | 하는 일 |
|---|---|
| `js/stitches.js` | 기호 정의, 이름(한글, 줄임말, 영문), 기호 그리기 |
| `js/parser.js` | 글 도안 해석(한글, 줄임말, 영문 약어, 괄호 반복, 끝까지, 단 범위, 색) |
| `js/model.js` | 반복 풀기, 앞 단과 잇기, 코수 검산, 글 도안으로 풀어 쓰기 |
| `js/layout.js` | 자동 배치(원형과 타원, 왕복, 원통 펼침, 같은 단 접기) |
| `js/draw.js` | 그리기 목록을 화면(canvas)과 SVG로 |
| `js/sheet.js` | 도안지 한 장 꾸미기(제목, 사진, 차트, 메모, 글 도안, 기호 설명, 서명) |
| `js/grid.js` | 배색 도안, 방안뜨기(칸 그림, 사진에서 만들기, 방안뜨기를 기호 그림으로) |
| `js/shapes.js` | 모양 만들기(원판, 공, 원통, 원뿔, 타원 바닥)와 예시 도안 |
| `js/pdf.js` | A4 쪽 나눔과 PDF 파일 만들기 |
| `js/store.js` | 저장 형식 |
| `js/app.js` | 화면 뼈대(입력 칸, 미리보기, 저장) |
| `js/tools.js` | 창과 부가 기능(기호 목록, 보기 설정, 내 도안, 내보내기, 도안 링크, 칸 도구, 말로 입력) |

## 고칠 때

1. `js`나 `css`를 고치면 `index.html`의 `?v=` 숫자를 모두 같은 값으로 올린다(브라우저에 남은 옛 파일과 섞이지 않게). `js/tools.js`의 `A.version`도 올린다
2. `node crochet/test/parser-test.js`, `node crochet/test/roundtrip-test.js`, `node crochet/test/fuzz-test.js`가 통과하는지 본다(roundtrip은 만들어 준 글 도안을 다시 붙여 넣어도 같은 코수로 읽히는지)
3. main에 커밋, 푸시하면 1~3분 뒤 링크에 반영된다. `sw.js`가 열 때마다 서버에 새 판을 확인한다

## 일부러 넣지 않은 것

- 기호를 손으로 하나씩 놓는 비정형 도안, 네모로 그리는 그래니 스퀘어(지금은 원형으로 그려짐)
