# 젤리 땅따먹기 포털 자료

- 표지 3장: `python3 jellyturf/portal/cover.py` (저장소 맨 위에서) → `covers/jellyturf_cover_{1920x1080,800x1200,800x800}.png`
  - 게임 첫 화면 데모를 9초 돌린 뒤 제목 로고만 남기고(이름표, 버튼, 부제 숨김) 젤리 그림(art/jellies.webp)을 앞에 크게 얹는다. 글자는 제목뿐.
  - 젤리 그림이나 제목이 바뀌면 다시 만든다.
- 포털판 빌드(manifest, 서비스 워커, window.__jt 빼기, 효과음/배경음 한 파일로 묶기)는 아직 없다.
