/* 저장: 이 기기 브라우저(localStorage)에 넣는다. 저장 키 crochet.v1 은 바꾸지 않는다. */
(function (root) {
  'use strict';
  var DM = root.DM = root.DM || {};
  var KEY = 'crochet.v1';

  function read() {
    try {
      var raw = root.localStorage.getItem(KEY);
      if (!raw) return null;
      var d = JSON.parse(raw);
      return d && typeof d === 'object' ? d : null;
    } catch (e) { return null; }
  }
  // 저장에 실패하면(용량 초과, 사생활 보호 모드) false
  function write(data) {
    try { root.localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  function uid() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var OPT = { label: 'count', flat: 'auto', sym: 100, stroke: 100, labelSize: 100, ink: '#1d2321', plus: false,
    guides: true, collapse: true, legend: true, written: false, lang: 'ko', sign: '', mark: '', filetView: 'grid' };

  function newPattern(type) {
    var o = {}, k;
    for (k in OPT) o[k] = OPT[k];
    return { id: uid(), name: '', type: type || 'round', text: '', notes: '', opt: o, grid: null, photo: null, at: 0, updatedAt: Date.now() };
  }
  // 불러온 도안을 지금 형식에 맞춘다 (없는 값 채우기, 이상한 값 버리기)
  function normalize(p) {
    var n = newPattern(), k;
    if (!p || typeof p !== 'object') return n;
    if (typeof p.id === 'string' && /^[\w-]{1,40}$/.test(p.id)) n.id = p.id;
    n.name = String(p.name || '').slice(0, 60);
    n.type = ['round', 'oval', 'rows', 'color', 'filet'].indexOf(p.type) >= 0 ? p.type : 'round';
    n.text = String(p.text || '').slice(0, 20000);
    n.notes = String(p.notes || '').slice(0, 2000);
    n.at = Math.max(0, p.at | 0);
    n.updatedAt = +p.updatedAt || Date.now();
    if (p.opt && typeof p.opt === 'object') for (k in OPT) if (typeof p.opt[k] === typeof OPT[k] || (k === 'flat' && typeof p.opt[k] === 'number')) n.opt[k] = p.opt[k];
    if (!/^#[0-9a-f]{6}$/i.test(n.opt.ink)) n.opt.ink = OPT.ink;
    if (p.grid && DM.Grid) n.grid = DM.Grid.normalize(p.grid);
    if (p.photo && typeof p.photo.data === 'string' && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(p.photo.data) && p.photo.data.length < 900000 && p.photo.w > 0 && p.photo.h > 0) {
      n.photo = { data: p.photo.data, w: p.photo.w | 0, h: p.photo.h | 0 };
    }
    return n;
  }

  DM.Store = { KEY: KEY, read: read, write: write, uid: uid, newPattern: newPattern, normalize: normalize, OPT: OPT };
})(typeof window !== 'undefined' ? window : globalThis);
