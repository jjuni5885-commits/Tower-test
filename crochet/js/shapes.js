/* 모양 만들기: 숫자만 고르면 단별 도안을 적어 준다 (원판, 공, 원통, 원뿔, 타원 바닥) */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};

  function sc(n) { return n > 1 ? '짧은뜨기 ' + n : n === 1 ? '짧은뜨기' : ''; }
  function join(parts) { return parts.filter(function (p) { return p; }).join(', '); }
  function rep(body, n) { return body.indexOf(',') >= 0 ? '(' + body + ')*' + n : (body + ' ' + n); }

  // k단: 한 조각에 짧은뜨기 k-2코와 늘려뜨기 1번. stagger면 짝수 단에서 늘리는 자리를 가운데로 옮긴다
  function incRound(k, S, stagger) {
    if (k === 1) return '짧은뜨기 ' + S;
    var plain = k - 2;
    if (plain === 0) return '늘려뜨기 ' + S;
    if (stagger && k % 2 === 0 && plain >= 2) {
      var a = Math.floor(plain / 2), b = plain - a;
      return '(' + join([sc(a), '늘려뜨기', sc(b)]) + ')*' + S;
    }
    return '(' + join([sc(plain), '늘려뜨기']) + ')*' + S;
  }
  function decRound(k, S, stagger) {
    var plain = k - 2;
    if (plain === 0) return '모아뜨기 ' + S;
    if (stagger && k % 2 === 0 && plain >= 2) {
      var a = Math.floor(plain / 2), b = plain - a;
      return '(' + join([sc(a), '모아뜨기', sc(b)]) + ')*' + S;
    }
    return '(' + join([sc(plain), '모아뜨기']) + ')*' + S;
  }
  function even(lines, from, count, body) {
    if (count <= 0) return;
    if (count === 1) lines.push(body);
    else lines.push(from + '~' + (from + count - 1) + '단: ' + body);
  }

  /* make(kind, p) → { type, text, rounds, last }
     p: { start: 첫 단 코수, inc: 늘리는 단수, even: 그대로 뜨는 단수, chain: 시작 사슬, stagger } */
  function make(kind, p) {
    var S = Math.max(4, Math.min(12, p.start | 0 || 6)), m = Math.max(1, Math.min(20, p.inc | 0 || 1));
    var ev = Math.max(0, Math.min(60, p.even | 0)), lines = [], k, type = 'round', n = 0, max = S * m;
    if (kind === 'disc') {
      for (k = 1; k <= m; k++) lines.push(incRound(k, S, p.stagger));
    } else if (kind === 'ball') {
      for (k = 1; k <= m; k++) lines.push(incRound(k, S, p.stagger));
      even(lines, m + 1, ev, '짧은뜨기 ' + max);
      for (k = m; k >= 2; k--) {
        if (k === 3 && m >= 3) lines.push('# 여기서 솜을 채웁니다');
        lines.push(decRound(k, S, p.stagger));
      }
    } else if (kind === 'tube') {
      for (k = 1; k <= m; k++) lines.push(incRound(k, S, p.stagger));
      if (ev > 0) {
        lines.push('짧은뜨기 이랑뜨기(뒤) ' + max);
        even(lines, m + 2, ev - 1, '짧은뜨기 ' + max);
      }
    } else if (kind === 'cone') {
      for (k = 1; k <= m; k++) {
        lines.push(incRound(k, S, false));
        if (k < m || ev > 0) lines.push('짧은뜨기 ' + (S * k));
      }
      if (ev > 1) even(lines, 2 * m + 1, ev - 1, '짧은뜨기 ' + max);
    } else if (kind === 'oval') {
      var C = Math.max(3, Math.min(60, p.chain | 0 || 8)), side = C - 3;
      type = 'oval';
      lines.push('사슬 ' + C);
      lines.push(join([sc(C - 2), '짧은뜨기 3코 늘려뜨기', sc(side), '늘려뜨기']));
      for (k = 2; k <= m; k++) {
        var plain = k - 2, unit = plain ? '(' + join([sc(plain), '늘려뜨기']) + ')' : '늘려뜨기';
        lines.push(join([unit, sc(side), plain ? unit + '*3' : '늘려뜨기 3', sc(side), plain ? unit + '*2' : '늘려뜨기 2']));
      }
    }
    var model = DM.Model.build(lines.join('\n'), type, {});
    return { type: type, text: lines.join('\n'), rounds: model.rounds.length, last: model.total, problems: model.problems };
  }

  var EXAMPLES = [
    { name: '인형 머리 (공 모양)', type: 'round', desc: '매직링에서 시작해 36코까지 늘리고 줄이는 기본 공',
      text: '짧은뜨기 6\n늘려뜨기 6\n(짧은뜨기, 늘려뜨기)*6\n(짧은뜨기 2, 늘려뜨기)*6\n(짧은뜨기 3, 늘려뜨기)*6\n(짧은뜨기 4, 늘려뜨기)*6\n7~11단: 짧은뜨기 36\n(짧은뜨기 4, 모아뜨기)*6\n(짧은뜨기 3, 모아뜨기)*6\n(짧은뜨기 2, 모아뜨기)*6',
      notes: '12단쯤에서 솜을 채웁니다.\n다 뜨면 남은 코를 돗바늘로 꿰어 조이고 실을 안으로 숨깁니다.' },
    { name: '컵받침 원판', type: 'round', desc: '평평한 원. 색을 바꿔 가며 뜨는 예시',
      text: '색: 갈색\n짧은뜨기 6\n늘려뜨기 6\n(짧은뜨기, 늘려뜨기)*6\n(짧은뜨기 2, 늘려뜨기)*6\n색: 연노랑\n(짧은뜨기 3, 늘려뜨기)*6\n(짧은뜨기 4, 늘려뜨기)*6\n(짧은뜨기 5, 늘려뜨기)*6', opt: { flat: 'off' } },
    { name: '타원 바닥 (가방, 신발)', type: 'oval', desc: '사슬 8코에서 양쪽을 돌아 뜨는 타원',
      text: '사슬 8\n짧은뜨기 6, 짧은뜨기 3코 늘려뜨기, 짧은뜨기 5, 늘려뜨기\n늘려뜨기, 짧은뜨기 5, 늘려뜨기 3, 짧은뜨기 5, 늘려뜨기 2\n(짧은뜨기, 늘려뜨기), 짧은뜨기 5, (짧은뜨기, 늘려뜨기)*3, 짧은뜨기 5, (짧은뜨기, 늘려뜨기)*2', opt: { flat: 'off' } },
    { name: '왕복 무늬 (목도리)', type: 'rows', desc: '짧은뜨기와 한길긴뜨기, 사슬 구멍이 섞인 왕복뜨기',
      text: '사슬 14\n짧은뜨기 13\n기둥코 1, 짧은뜨기 13\n기둥코 3, 한길긴뜨기 12\n기둥코 3, (사슬 1, 건너뛰기 1, 한길긴뜨기)*6\n기둥코 1, 짧은뜨기 끝까지' },
    { name: '그래니 모티프', type: 'round', desc: '사슬 고리에서 시작하는 한길긴뜨기 3코 무늬',
      text: '사슬 4, 빼뜨기\n기둥코 3, 한길긴뜨기 2, 사슬 2, (한길긴뜨기 3, 사슬 2)*3, 빼뜨기\n(건너뛰기 3, 한길긴뜨기 3코 늘려뜨기, 사슬 2, 한길긴뜨기 3코 늘려뜨기, 사슬 1)*4', opt: { flat: 'off' } },
    { name: '조개 무늬 꽃받침', type: 'round', desc: '기둥코와 같은 코에 뜨기, 한 코에 여러 코를 뜨는 조개 무늬',
      text: '매직링에 기둥코 3, 한길긴뜨기 11, 빼뜨기\n기둥코 3, 같은 코에 한길긴뜨기, 한길긴뜨기 2코 늘려뜨기 끝까지, 빼뜨기\n(짧은뜨기, 건너뛰기 1, 한 코에 (한길긴뜨기 2, 사슬 1, 한길긴뜨기 2), 건너뛰기 1)*6', opt: { flat: 'off' } },
    { name: '영문 도안 그대로', type: 'round', desc: '영어 약어로 적어도 똑같이 그려집니다',
      text: 'Rnd 1: 6 sc in MR (6)\nRnd 2: 2 sc in each st around (12)\nRnd 3: *sc, inc; rep from * around (18)\nRnd 4: (sc 2, inc) x6 (24)\nRnds 5-6: sc in each st around (24)\nRnd 7: (sc 2, dec) x6 (18)', opt: { written: true, lang: 'en' } },
    { name: '하트 배색', type: 'color', desc: '칸에 색을 칠하는 배색 도안', grid: 'heart' },
    { name: '방안뜨기 하트', type: 'filet', desc: '채운 칸과 빈 칸으로 그리는 방안뜨기', grid: 'heart' }
  ];

  DM.Shapes = { make: make, EXAMPLES: EXAMPLES };
})(typeof window !== 'undefined' ? window : globalThis);
