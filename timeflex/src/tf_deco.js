// ===== tf_deco.js : v1.9.5 땅 장식(제미나이 그림 TF_DECO, tools/tf_deco.py) =====
// 배경을 구울 때 바닥 질감(tfGroundTex) 바로 뒤에 풀, 꽃, 돌, 낙엽 같은 작은 장식을 뿌림. 길, 물, 장애물은 그 위에 그려짐
// 지을 수 있는 칸에서는 칸 모서리 쪽에 작게만(탑 자리는 비워 둠), 못 짓는 빈 칸에는 조금 큰 것도
// 판 id로 정해지는 난수라서 같은 판은 늘 같은 모습
var TF_DECO_SET = {   // 바닥 질감 → [묶음, 작은 장식 번호들, 큰 장식 번호들]
  meadow: ['green', [0, 0, 1, 2, 3, 4, 5, 6, 7, 10, 12, 14], [8, 11, 9]],
  forest: ['green', [0, 1, 2, 6, 6, 7, 9, 10, 10, 13, 14], [8, 11, 9]],
  farm: ['green', [0, 1, 3, 4, 5, 7, 10, 12], [11, 8]],
  yard: ['green', [0, 2, 3, 5, 7, 10, 14], [8, 11]],
  bamboo: ['green', [0, 1, 2, 6, 7, 14], [8, 11]],
  jungle: ['green', [1, 1, 2, 6, 6, 9, 13, 14], [11, 8]],
  nile: ['green', [0, 1, 2, 4, 7], [8]],
  canyon: ['dry', [0, 1, 4, 7, 14], [5, 10, 13]],
  sand: ['dry', [0, 1, 3, 4, 6, 7, 12], [5, 8, 13, 11]],
  hardpan: ['dry', [0, 1, 3, 4, 7], [2, 5, 10, 14]],
  ash: ['dry', [4, 7, 13], [5, 14]],
  mud: ['dry', [0, 1, 4, 7], [13, 14]],
  beach: ['dry', [0, 4, 9, 9, 13], [8, 13]],
  snow: ['snow', [0, 3, 5, 6, 7, 10, 11, 14], [1, 2, 8, 9, 12, 13]],
  moon: ['tech', [6, 8, 9, 14], [7, 8, 9]],
  concrete: ['tech', [0, 2, 4, 5, 6, 12], [1, 3, 13]],
  dock: ['tech', [2, 4, 6], [1, 10, 11]]
};
var TF_DECO_IMG = {};
function tfDecoImg(name) {
  if (typeof TF_DECO === 'undefined' || !TF_DECO[name]) return null;
  var o = TF_DECO_IMG[name];
  if (!o) { o = TF_DECO_IMG[name] = new Image(); o.onload = function () { o.ok = 1; }; o.src = TF_DECO[name].src; }
  return o.ok ? o : null;
}
function tfDecoDraw(x, g, view) {
  var gt = typeof TF_GT !== 'undefined' && TF_GT[g && g.M && g.M.theme], set = gt && TF_DECO_SET[gt[0]]; if (!set) return;
  var D = TF_DECO[set[0]], im = tfDecoImg(set[0]); if (!D || !im) return;
  var S = view.S, rnd = rngOf(hashStr((g.M.id || '') + 'deco')), n = D.n, s = D.s;
  var one = function (k, cx, cy, sz) {
    if (k >= n) return;
    var flip = rnd() < 0.5, w = sz, h = sz;
    x.save(); x.translate(cx, cy); if (flip) x.scale(-1, 1);
    x.drawImage(im, k * s, 0, s, s, -w / 2, -h, w, h); x.restore();
  };
  x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; if ('filter' in x) x.filter = 'saturate(1.2) brightness(1.06)';
  // 작은 그림자 한 겹 없이 바로(그림에 이미 테두리가 있음). 아래 줄부터 그려 위 칸 장식이 아래 칸을 덮지 않게
  for (var r = 0; r < g.rows; r++) for (var c = 0; c < g.cols; c++) {
    var i = r * g.cols + c, kd = g.kind[i];
    if (kd === 'p' || kd === 'water') { rnd(); continue; }
    if (g.obsAt && g.obsAt[i] >= 0) { rnd(); continue; }
    var X = view.ox + c * S, Y = view.oy + r * S;
    if (kd === 'g') {
      // 지을 칸: 모서리 쪽에 작은 것 0~1개
      if (rnd() < 0.55) {
        var cr = Math.floor(rnd() * 4), ox = cr & 1 ? 0.78 : 0.22, oy = cr & 2 ? 0.98 : 0.42;
        one(set[1][Math.floor(rnd() * set[1].length)], X + S * (ox + (rnd() - 0.5) * 0.1), Y + S * oy, S * (0.58 + rnd() * 0.14));
      }
    } else {
      // 못 짓는 빈 칸: 큰 것 하나 또는 작은 것 둘
      if (rnd() < 0.45) one(set[2][Math.floor(rnd() * set[2].length)], X + S * (0.5 + (rnd() - 0.5) * 0.3), Y + S * (0.85 + (rnd() - 0.5) * 0.1), S * (0.92 + rnd() * 0.22));
      else for (var j = 0; j < 2; j++) if (rnd() < 0.6) one(set[1][Math.floor(rnd() * set[1].length)], X + S * (0.2 + rnd() * 0.6), Y + S * (0.4 + rnd() * 0.55), S * (0.58 + rnd() * 0.16));
    }
  }
  x.restore();
}
if (typeof tfGroundTex === 'function') {
  var tfDecoGT0 = tfGroundTex;
  tfGroundTex = function (x, g, view) { var ok = tfDecoGT0(x, g, view); if (ok) { try { tfDecoDraw(x, g, view); } catch (e) { } } return ok; };
}
(function () { for (var k in TF_DECO_SET) tfDecoImg(TF_DECO_SET[k][0]); })();
