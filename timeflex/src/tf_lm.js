// ===== tf_lm.js : v1.10.2 시대 지형물 (팀장 12/4 "블룬스 TD는 지도도 엄청 다양", 제미나이 그림) =====
// 2x2 큰 장애물('C')을 장마다 그 시대 지형물 그림으로 그림(1장 매머드 뼈, 선돌 / 2장 계단 피라미드, 파라오 석상 ...)
// 그림은 tf_lm_data.js(TF_LM, tools/tf_lm.py). 판 번호가 홀수면 a, 짝수면 b. 그림이 없으면 예전 바위 그림
var TF_LMI = {};
(function () {
  if (typeof TF_LM === 'undefined') return;
  for (var k in TF_LM) { var im = new Image(); im.src = TF_LM[k]; TF_LMI[k] = im; }
  var prep0 = rdPrepare;
  rdPrepare = function (g) {
    var key0 = RD.bgKey; prep0(g);
    if (RD.bgKey === key0 && RD.lmDone === key0) return;   // 같은 화면이면 다시 만들지 않음
    RD.lmDone = RD.bgKey;
    var M = g.M || {}, S = RD.view.S, ch = M.ch, no = M.no || 1;
    if (!ch) return;
    var im = TF_LMI['lm' + ch + (no % 2 ? 'a' : 'b')] || TF_LMI['lm' + ch + 'a'];
    if (!im || !im.complete || !im.naturalWidth) { RD.lmDone = null; RD.bgKey = null; return; }   // 아직 못 읽었으면 다음 그림 때 다시
    g.obs.forEach(function (o) {
      if (o.ch !== 'C' || o.chest) return;
      var w = Math.round(S * 2.25), h = Math.round(w * im.naturalHeight / im.naturalWidth), c = document.createElement('canvas');
      c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h);
      // 받침 마름모의 아래 꼭짓점이 2x2 칸 아래쪽에 오게
      o.spr = { c: c, ax: w / 2, ay: h - S * 0.35, w: w, h: h };
    });
  };
})();
