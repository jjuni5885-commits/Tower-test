// cover.py가 게임 첫 화면 위에서 실행: 제목 로고만 남기고 젤리 그림을 앞에 크게 얹는다(글자는 제목뿐)
async ([W, H]) => {
  if (window.__jt) for (const e of window.__jt.ents) e.name = '';
  const land = W > H * 1.2, sq = !land && H < W * 1.2;
  for (const el of document.querySelectorAll('#title > *')) if (el.id !== 'logo') el.style.display = 'none';
  document.querySelectorAll('#hud,#toast,#hint,#mini').forEach(e => e.style.display = 'none');
  const t = document.getElementById('title');
  Object.assign(t.style, {zoom: 1, background: 'transparent', justifyContent: 'flex-start', paddingTop: (land ? H * .08 : H * .07) + 'px'});
  const lg = document.getElementById('logo');
  lg.querySelector('.sub').remove();
  lg.style.fontSize = (land ? H * .2 : W * .2) + 'px';
  lg.querySelectorAll('span').forEach(s => s.style.animation = 'none');
  const img = new Image(); img.src = 'art/jellies.webp'; await img.decode();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  Object.assign(c.style, {position: 'fixed', left: 0, top: 0, width: W + 'px', height: H + 'px', zIndex: 5, pointerEvents: 'none'});
  document.body.appendChild(c); t.style.zIndex = 6;
  const g = c.getContext('2d');
  // 아래쪽을 살짝 어둡게 해 젤리가 뜨게
  const gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(60,20,140,0)'); gr.addColorStop(1, 'rgba(60,20,140,.35)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const U = land ? H : W * 1.05;
  // [칸, x(0~1), 아래 y(0~1), 크기(U 비율), 기울기]
  const L = land
    ? [[4, .17, .9, .3, -.08], [3, .83, .92, .32, .07], [1, .31, 1.02, .26, .05], [6, .7, 1.04, .26, -.06], [0, .5, .97, .42, 0]]
    : sq ? [[4, .15, .97, .32, -.08], [3, .86, .98, .32, .07], [0, .5, 1.0, .55, 0]]
    : [[4, .17, .78, .3, -.08], [3, .84, .8, .3, .07], [1, .25, .99, .32, .05], [6, .78, 1.0, .32, -.06], [0, .5, .93, .52, 0]];
  for (const [k, x, y, s, a] of L) {
    const w = U * s, h = w * 160 / 180, X = W * x, Y = H * y;
    g.save(); g.translate(X, Y); g.rotate(a);
    g.fillStyle = 'rgba(40,10,110,.3)'; g.beginPath(); g.ellipse(0, -h * .02, w * .42, h * .09, 0, 0, 7); g.fill();
    g.drawImage(img, k * 180, 0, 180, 160, -w / 2, -h, w, h);
    g.restore();
  }
}
