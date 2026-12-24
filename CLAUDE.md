# Tower-test (타임플렉스 원본, 지인 게임 모음 첫 화면)

- 원본: timeflex/src. 빌드는 README.md "고치는 방법", 포털판은 timeflex/portal/README.md
- KNOCK ALLEY 원본: knockalley/index.html과 knockalley/art/(빌드 없음). 포털판은 knockalley/portal/README.md
- BOOMARC 원본: boomarc/game/(TS + Vite). `cd boomarc/game && npm run build` → boomarc/index.html, boomarc/art/. 포털판은 `npm run portal`(out_portal, 커밋하지 않음). 저장 키 boomarc.v1
- 슬라임 분열 전쟁(가제, 새 게임 4단계): slimesplit/game(TS + Vite). `cd slimesplit/game && npm run build` → slimesplit/index.html, slimesplit/snd/bgm.mp3. 포털판은 `npm run portal`(out_portal, 커밋하지 않음). 저장 키 slimesplit.v1(퍼즐 별이 판 번호에 붙어 있으니 판 순서를 바꾸지 않고 새 판은 뒤에만). 시험용 손잡이 window.__ss. 쓰는 법 slimesplit/game/README.md, 규칙 균형 기록 docs/BALANCE.md
- 고철 거인(JUNK COLOSSUS, 새 대작, 모바일 세로 액션 로그라이트): colossus/index.html(빌드 없음, 한 파일). 포털판은 `python3 colossus/portal/build.py <출력>`. 저장 키 colossus.v1. 시험용 손잡이 window.__jc. 기획안 https://claude.ai/artifact/6fGWJWvn7kXtfS28js7TUf
- 네뷸라 브릭샷(세로 공 쏘기 벽돌깨기): brickshot/index.html(빌드 없음, 한 파일). 저장 키 brickshot.v1. 시험용 손잡이 window.__bs. 포털판은 brickshot/portal/README.md
- 젤리 땅따먹기(JELLY TURF, 선 그어 둘러싸는 땅따먹기, 봇 상대, 모바일 세로): jellyturf/index.html(빌드 없음, 한 파일). 저장 키 jellyturf.v1. 시험용 손잡이 window.__jt
- 한판 고스톱(어르신도 쉬운 맞고, 컴퓨터와 2인): gostop/index.html + gostop/engine.js(규칙, 빌드 없음). 첫 화면에서 놀이 고르기: 섯다 sutda.html, 도리짓고땡 dori.html, 나이롱뽕 nylon.html(각 *-engine.js, test/*-test.js), 공용 common.js/common.css, 돈은 gostop.v1 하나로 함께 씀. 같이 하기(온라인 방): net.js(공개 MQTT 중계, ?mq=ws://.. 로 시험 서버), lobby.js(방 화면, netAct), 고스톱과 나이롱뽕에 붙음. 끊겨도 이어짐(v2.13.0: 새로고침 뒤 다시 들어오기, 사라진 사람 자리는 컴퓨터가 대신, 늦게 온 사람은 컴퓨터 자리에, 방장 장부가 정답). engine.js, net.js, lobby.js를 고치면 index.html, nylon.html의 `?v=` 숫자를 올린다(브라우저에 남은 옛 파일과 섞이면 멈춤). 재촉하기 멘트(HURRY, HURRY_AI)는 번호로 주고받고 목소리 파일(voice/h/h번호.mp3)도 번호로 찾으니 순서를 바꾸지 않고 뒤에만 더한다. 판을 보며 고르는 창(고/스톱, 흔들기, 국진)은 openDock()으로 아래 칸에 띄우고 판을 덮지 않는다. 바닥 두 장 중에 고르기(askPick)만 큰 화면이다(팀장 12/24). 상대 말 가운데 피 이야기는 정말로 피를 가져갈 때(tauntPi, sadPi)만 한다. 새 한글 문구를 넣으면 fonts/make.py로 글꼴을 다시 자른다. 별도 링크 https://jjuni5885-commits.github.io/Tower-test/gostop/ , 게임 모음 첫 화면에는 아직 넣지 않음. 저장 키 gostop.v1. 시험용 손잡이 window.__gs. 규칙 검증 `node gostop/test/sim.js`(자동 대국 2만 판). 화투 그림 gostop/cards(위키미디어 Spenĉjo, CC BY-SA 4.0, 출처 cards/README.md)
- 코드 기타(게임 아님, 기타 반주 앱): chordguitar/index.html(빌드 없음). 링크는 따로 https://jjuni5885-commits.github.io/Tower-test/chordguitar/ , 게임 모음 첫 화면에 넣지 않는다(팀장 12/5). 저장 키 chordguitar.v1. 노래책은 가사 없이 코드만
- 코바늘 도안 메이커(게임 아님, 글로 적은 뜨개 도안을 기호도안으로 그리는 도구): crochet/index.html + css/app.css + js/*.js(빌드 없음, 파일 설명은 crochet/README.md). js나 css를 고치면 index.html의 `?v=` 숫자와 js/tools.js의 A.version을 올린다. 링크는 따로 https://jjuni5885-commits.github.io/Tower-test/crochet/ , 게임 모음 첫 화면에 넣지 않는다. 저장 키 crochet.v1. 시험용 손잡이 window.__cr. 시험 `node crochet/test/parser-test.js`, `node crochet/test/rules-test.js`, `node crochet/test/roundtrip-test.js`, `node crochet/test/fuzz-test.js`. 포털 출시 기준(영어, 외부 글꼴 금지 등)은 게임용이라 이 도구에는 적용하지 않는다(구글 웹 글꼴 사용)
- 타워플렉스(towerflex/): 게임 모음 첫 화면에서 뺐다(팀장 12/13). 팀장이 따로 말할 때까지 원본도 지우거나 고치지 않는다
- 지인 판: `node tools/build.js` → out/index.html을 timeflex/index.html로 덮어써 올림
- 포털판: `node tools/build.js portal` → out_portal/index.html(커밋하지 않음)
- 저장 키(localStorage timeflex.v1)를 바꾸지 않는다(지인 진행이 사라짐)
- 게임 확인, 스프라이트 도구: gamekit/ (모든 게임 공용, 쓰는 법 .claude/skills/gamekit/SKILL.md). 애니메이션, 소리, 속도를 고친 뒤 contact.png, audio_check 그림으로 직접 확인한다

## 프로젝트 역할 (팀장 2026-11-28 정리)
- 게임 만들기, 고치기: Claude "게임 만들기" 프로젝트(Code). 이 저장소 원본만 고친다
- 어디에 내고 어떻게 돈을 벌지(포털 제출, 수익 실험): Claude "Lenovo_AI 자동화 수익사업" 프로젝트. 포털판은 이 저장소의 portal 빌드로 만들고, 원본을 따로 복사해 고치지 않는다
- 출시 길: 지금은 웹게임 포털(CrazyGames)부터. 앱 스토어(구글 플레이, 앱스토어) 출시는 하지 않는다(팀장 11/28 "앱스토어나 플레이스토어용은 아니야"). 출시 길을 바꾸는 결정은 수익사업 프로젝트에서 한다
- 지인 링크는 고칠 때마다 바로 올려도 된다(팀장 11/28). 지인에게는 모음 첫 화면 https://jjuni5885-commits.github.io/Tower-test/ 하나만 보낸다
- PC2(C:\Users\jjuni\AI수익사업 등)에 있는 사본은 원본이 아니다. 고친 것은 반드시 이 저장소에 커밋한다
- 공개 저장소다. 서명 키, 비밀번호, 계정 이메일, 광고 계정 ID 원본은 올리지 않는다

## 고치는 순서와 지인 링크 반영 (팀장 11/28 "합리적으로 정리해")
- 지도: "게임 운영 지도" https://claude.ai/artifact/NmaBEALPoR8VcQ5hTCxPkZ (팀장 사이드바 고정). 저장소, 링크, 프로젝트 역할이 바뀌면 지도도 같이 고친다
- 시작: main 최신을 받고 시작한다(git pull). 게임 만들기 프로젝트 파일(/mnt/project-files/...), 아티팩트, PC2 폴더에 있는 게임은 사본이다. 사본을 고쳐 저장소에 덮어쓰지 않는다. 사본이 필요하면 저장소에서 다시 만든다
- 끝: 시험 → main에 바로 커밋, 푸시(브랜치나 PR로 남기지 않는다. 지인 링크는 main만 보여 준다) → 1~3분 뒤 지인 링크에서 새 판이 열리는지 직접 확인 → 팀장에게 "올림, 지인 링크에서 확인"과 바뀐 점 한두 줄
- 커밋 메시지 첫 줄은 "<게임> <버전 또는 날짜>: 바뀐 점"(한글). 수익사업 프로젝트가 포털 재제출 때 이 기록을 모아 본다
- 지인 링크 첫 화면의 "업데이트" 시각은 깃허브 마지막 커밋 시각을 자동으로 읽는다. 따로 고칠 것 없음
- sw.js는 게임 페이지를 매번 서버에 확인한다(no-cache, 안 바뀌었으면 304). 캐시 우선으로 바꾸지 않는다(지인이 옛 판에 묶임)
- 대화(스레드) 이름은 [게임이름]으로 시작한다. 예: [몽글목장] 7판 난이도 낮추기
- CrazyGames에 낸 판은 자동으로 안 바뀐다. 포털 재제출은 수익사업 프로젝트가 한다

## 포털 출시 기준 (수익사업 프로젝트 요청, 2026-11-29)
게임을 만들거나 고칠 때 처음부터 지킨다. 근거: CrazyGames 공식 문서(docs.crazygames.com, 2026-11-28~29 확인)와 수익사업 프로젝트 판정표. 어기면 포털 심사에서 떨어지거나 포털판 빌드에서 따로 고쳐야 한다.

### 심사 요건 (꼭)
- 영어 필수. 브라우저 언어가 한국어면 한국어, 나머지는 영어. 영어 화면에 한글이 남지 않게(그림 속 글자 포함)
- PC 가로 화면에서 플레이 가능. 마우스, 키보드, 터치 모두 지원하고 키보드 조작은 화면에 안내
- 모바일 조작(가상 패드, 터치 단추)을 ontouchstart, maxTouchPoints로 판단해 띄우지 않는다. 실제로 화면을 눌렀을 때(또는 손가락 포인터일 때)만
- body에 user-select none. iOS 소리는 터치 때 AudioContext.resume
- 게임 속도와 물리는 주사율과 무관하게(고정 시간 간격 누적). 120Hz, 144Hz 화면에서 빨라지면 안 됨
- 게임 안 전체화면 단추 금지. 외부 링크 금지(지인 링크, 깃허브, 다른 게임, 앱스토어 홍보 포함)
- 외부 CDN, 웹 글꼴, 외부 이미지 금지. 필요한 것은 저장소 안 파일로(포털판은 한 파일로 묶음)
- 크기 총 20MB 미만, 첫 화면까지 10초 미만 목표(모바일 홈 노출 기준)
- 진행은 localStorage에 자동 저장하고 저장 키는 바꾸지 않는다(포털이 APS로 백업)
- PEGI 12: 피, 잔혹 표현, 실제 같은 폭력 금지. 만화풍 타격은 됨
- 이름, 그림, 캐릭터는 독창적으로. 유명 게임이나 캐릭터를 닮게 만들지 않는다
- 광고, 결제는 넣지 않는다(1단계는 광고 꺼짐. 광고는 나중에 수익사업 프로젝트가 포털 SDK로 붙인다)

### 승격 점수판 (1단계 3주 동안 이 숫자로 정식 출시와 광고 수익이 결정됨)
- 1회 평균 플레이 10분 이상, 첫날 재방문(D1) 10~15%, 들어온 사람 중 1분 이상 플레이 80% 이상, 표지 클릭률 분류 상위 20%
- 그래서 만들 때: 처음 온 사람은 설명 없이 1클릭 안에 바로 플레이, 첫 1분 안에 재미가 보이게, 한 판이 끝나도 계속할 이유(강화, 해금, 기록), 다음 날 다시 올 이유(영구 해금, 일일 도전 등), 진행이 절대 날아가지 않게
- 떨어지는 이유(공식 안내): 느리거나 헷갈리는 시작, 표지와 다른 내용, 진행 손실, 버그, 작게 보면 안 읽히는 표지

### 그림을 만들 때 (표지와 미리보기 영상용)
- 표지에는 게임 제목 말고 글자 금지. 글자 없는 배경 그림 1장 이상, 주인공 대표 동작, 제목 로고를 표지에 쓸 수 있게 만든다
- 배경을 좌우로 뒤집어 이어 붙이면 간판 글자가 거꾸로 보인다. 글자 있는 배경은 뒤집지 않는다

### 수익사업 프로젝트와 맞출 것
- 포털판은 원본에서 빌드만 한다: 타임플렉스 `node tools/build.js portal`, KNOCK ALLEY `python3 knockalley/portal/build.py <출력>`, BOOMARC `cd boomarc/game && npm run build && npm run portal`, 슬라임 분열 전쟁 `cd slimesplit/game && npm run portal`, 젤리 땅따먹기 `python3 jellyturf/portal/build.py <출력>`, 네뷸라 브릭샷 `python3 brickshot/portal/build.py <출력>`, 몽글목장 `portal/build.py`. 빌드 스크립트는 원본의 특정 줄(카카오 전환 스크립트, manifest, 서비스 워커 등록, 시험용 손잡이 등)을 찾아 뺀다. 그런 줄을 바꾸거나 옮기면 빌드 스크립트도 같이 고치고 한 번 돌려 확인한다
- 포털에 낼 만한 판이 되면 커밋 메시지 첫 줄 끝에 "(포털 후보)"를 붙인다. 수익사업 프로젝트는 이 표시가 붙은 판을 제출, 재제출한다
- 새 게임은 이 기준으로 시작하고 첫 판부터 영어, PC 키보드, 저장을 넣는다
- 포털 성적(플레이 시간, 재방문, 평점)에 따른 고칠 점은 수익사업 프로젝트가 "[게임이름] ... 고쳐서 올려" 요청문으로 넘긴다
