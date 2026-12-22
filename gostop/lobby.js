// 같이 하기 방 화면(고스톱, 나이롱뽕 공용). 페이지가 LOBBY = { game, max, ns:[인원..], start(), title(), playing() } 를 정하고 부른다
// 필요: common.js(save, persist, toast, sfx), net.js, 페이지의 #ov/#panel
// 더 정할 수 있는 것: LOBBY.cancelAsk() 내게 묻던 창 닫기(컴퓨터가 대신 골랐을 때), LOBBY.pump() 장부에 와 있는 내 행동을 판에 넣기,
//   LOBBY.abort() 방이 닫혀 치던 판 버리기, LOBBY.names() 자리 주인이 바뀌어 이름표 다시 그리기
// 페이지는 판 결과가 뜰 때 netGameEnd()를 부르고, 돈처럼 한 번만 해야 하는 일은 netOnce(key)로 감싼다(다시 들어와 판을 다시 돌려도 두 번 안 되게)
function overlay(html, low) { $('panel').innerHTML = html; $('ov').classList.toggle('low', !!low); $('ov').classList.remove('hide'); }
function closeOv() { $('ov').classList.add('hide'); }
let ON = null, MY = 0; var LOBBY = null;
function netName() { if (!save.netName) { save.netName = '손님' + Math.floor(10 + Math.random() * 90); persist(); } return NET.cleanName(save.netName); }
// 가족방: 번호는 늘 8145(놀이마다 따로), 방장은 인원만 고르고 나머지는 바로 들어감
const FAM = '8145';
function famCode() { return FAM + (LOBBY.game === 'gostop' ? '' : '-' + LOBBY.game); }
// ---- 하던 판 기억: 새로고침하거나 화면이 닫혔다 열려도 같은 사람으로 다시 들어오게(20분 동안) ----
function netSaved() { const s = save.net; return s && s.c === famCode() && s.game === LOBBY.game && Date.now() - s.t < 20 * 60000 ? s : null; }
function netKeep() { if (!NET.code) return; save.net = { c: NET.code, id: NET.id, game: LOBBY.game, host: NET.host ? 1 : 0, t: Date.now() }; persist(); }
function netForget() { if (save.net || save.netAuto) { save.net = null; save.netAuto = null; persist(); } }
setInterval(() => { if (ON && NET.code) netKeep(); }, 60000);
// 이번 판에서 한 번만: 돈 주고받기, 승패 세기, 누계
function netOnce(key) {
  if (!ON) return true;
  let P = save.netPaid; if (!P || P.g !== ON.gameNo) P = save.netPaid = { g: ON.gameNo, k: {} };
  if (P.k[key]) return false; P.k[key] = 1; persist(); return true;
}
// ---- 빨리 돌리기: 다시 들어왔거나 많이 밀렸을 때 장부를 순식간에 따라 쳐서 판을 맞춘다(그동안 소리, 연출은 끄고 화면은 가림) ----
let FF = null;
const FF_OFF = ['sfx', 'say', 'react', 'buzz', 'confetti', 'puff', 'ring', 'flash', 'shakeScreen', 'toast', 'hurryVoice', 'bubble'];
function ffOn() {
  if (FF) return; FF = { w: {}, lux: {} };
  FF_OFF.concat(['sp', 'banner']).forEach(k => { FF.w[k] = window[k]; });
  FF_OFF.forEach(k => { if (typeof window[k] === 'function') window[k] = () => {}; });
  window.sp = () => 0; window.banner = () => Promise.resolve();
  if (window.LUX) for (const k in LUX) if (typeof LUX[k] === 'function') { FF.lux[k] = LUX[k]; LUX[k] = () => {}; }
  const c = document.createElement('div'); c.id = 'ffCover';
  c.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(8,58,40,.97);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;font-weight:800';
  c.innerHTML = '<div style="font-size:26px">판을 맞추는 중...</div><div style="font-size:17px;opacity:.85">잠깐이면 돼요</div>';
  document.body.appendChild(c);
  FF.t = setTimeout(ffOff, 25000); // 무슨 일이 있어도 화면이 가려진 채 남지 않게
}
function ffOff() {
  if (!FF) return; clearTimeout(FF.t);
  for (const k in FF.w) window[k] = FF.w[k];
  if (window.LUX) for (const k in FF.lux) LUX[k] = FF.lux[k];
  FF = null; const c = $('ffCover'); if (c) c.remove();
}
// 위쪽 알림 띠(방장 연결이 끊겼을 때)
function netWarn(t) {
  let b = $('netWarn');
  if (!t) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'netWarn'; document.body.appendChild(b);
    b.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);z-index:9400;width:max-content;max-width:94vw;background:#b3261e;color:#fff;border:2px solid #fff;border-radius:14px;padding:8px 10px 8px 14px;font-size:16px;font-weight:800;line-height:1.3;display:flex;gap:10px;align-items:center;box-shadow:0 6px 18px rgba(0,0,0,.4)'; }
  b.innerHTML = `<span>${t}</span><button style="flex:none;font:inherit;font-size:15px;color:#b3261e;background:#fff;border:0;border-radius:10px;padding:7px 10px">나가기</button>`;
  b.querySelector('button').onclick = () => { closeOv(); netLeave(); };
}
// 방 창을 닫고 놀이의 처음 화면으로(나이롱뽕은 처음 화면이 창이라 다시 띄워야 함)
function netBackOut() { closeOv(); if (!ON) LOBBY.title(); }
function netMenu() {
  overlay(`<h2>👥 가족방 ${FAM}</h2><p style="font-size:17px">방 번호는 늘 <b>${FAM}</b>이에요.<br>빈 자리는 컴퓨터가 채워요.</p>
    <p style="margin:4px 0">내 이름 <input id="nmIn" maxlength="8" value="${netName()}" style="font-size:20px;width:9em;padding:6px 8px;border-radius:10px;border:2px solid #c9a45c;text-align:center;-webkit-user-select:text;user-select:text"></p>
    <button class="big b-red" id="mk">방 만들기<small>내가 방장, 인원만 고르면 돼요</small></button>
    <button class="big b-blue" id="jn">방 들어가기<small>가족방 ${FAM}에 바로 들어가요</small></button>
    <button class="big b-gray" id="cx" style="font-size:19px;padding:10px">닫기</button>`);
  const keep = () => { const v = $('nmIn').value.trim(); if (v) { save.netName = NET.cleanName(v); persist(); } };
  const make = async () => { overlay('<h2>방 만드는 중...</h2><p>중계 서버에 붙고 있어요</p>'); netForget();
    try { await NET.make(LOBBY.game, LOBBY.max, save.netName, famCode()); NET.room.n = LOBBY.ns[0]; NET.update({}); hostRoom(); } catch (e) { netFail(); } };
  $('mk').onclick = async () => { keep(); overlay('<h2>확인하는 중...</h2><p>가족방이 이미 열려 있는지 봐요</p>');
    if (await resumeP) return; // 하던 판을 찾는 중이었고 찾았으면 그쪽 물음이 먼저
    let r = null; try { r = await NET.peek(famCode()); } catch (e) { return netFail(); }
    if (r && r.v === NET.V) { // 누가 이미 열어 둠(방장이 대답함): 들어갈지, 새로 열지
      overlay(`<h2>방이 열려 있어요</h2><p>${(r.players && r.players[0] && r.players[0].name) || '누군가'}님 방이 있어요${r.started ? ' (게임 중)' : ''}</p><button class="big b-blue" id="j2">그 방에 들어가기</button><button class="big b-red" id="m2">새로 열기<small>열려 있던 방은 닫혀요</small></button><button class="big b-gray" id="cx">닫기</button>`);
      $('j2').onclick = () => { NET.leave(); netJoin(make); }; $('m2').onclick = () => { NET.leave(); make(); }; $('cx').onclick = () => { NET.leave(); netBackOut(); }; return; }
    NET.leave(); make(); };
  $('jn').onclick = async () => { keep(); overlay('<h2>들어가는 중...</h2><p>가족방을 찾고 있어요</p>'); if (await resumeP) return; netJoin(make); };
  $('cx').onclick = netBackOut;
}
// 방 들어가기. 방 글이 남아 있어도 방장이 대답하지 않으면 죽은 방이라 "열린 방이 없어요"
async function netJoin(make) {
  overlay('<h2>들어가는 중...</h2><p>가족방을 찾고 있어요</p>'); const v = famCode(), s = netSaved();
  if (s && !s.host) NET.id = s.id; // 조금 전까지 이 방에서 치던 사람이면 그 자리로
  try { await NET.join(v, save.netName); } catch (e) { return netFail(); }
  setTimeout(() => {
    if (NET.code !== v || NET.live || NET.host || ON) return;
    NET.leave(); netForget(); // 옛 판 방장이 살아 있으면 "판이 달라요" 답이 바로 온다. 아무 답이 없으면 남아 있던 죽은 방
    overlay(`<h2>열린 방이 없어요</h2><p>방장이 먼저 <b>방 만들기</b>를 눌러야 해요</p>${make ? '<button class="big b-red" id="mk2">내가 방 만들기</button>' : ''}<button class="big b-gray" id="cx">닫기</button>`);
    if (make) $('mk2').onclick = make; $('cx').onclick = netBackOut;
  }, 6500);
}
function netFail() { overlay('<h2>연결이 안 돼요</h2><p>인터넷을 확인하고 다시 해 보세요.<br>(무료 공개 중계라 가끔 안 될 수 있어요)</p><button class="big b-gray" id="cx">닫기</button>'); $('cx').onclick = () => { NET.leave(); netBackOut(); }; }
function seatList(r) { return r.players.map((x, i) => `<div class="res-line"><span>${i === 0 ? '👑 ' : ''}${x.name}${x.id === NET.id ? ' (나)' : ''}</span><span>${i === 0 ? '방장' : '들어옴'}</span></div>`).join(''); }
function hostRoom() {
  const r = NET.room; const humans = r.players.length;
  if (r.n < humans) r.n = humans;
  overlay(`<h2>가족방 ${NET.code.slice(0, 4)}</h2>
    <p style="font-size:16px">가족은 <b>방 들어가기</b>만 누르면 돼요</p>${seatList(r)}
    <p style="margin:10px 0 4px">몇 명이서?</p><div class="ppl" style="width:100%;display:flex;gap:6px;flex-wrap:wrap">${LOBBY.ns.map(k => `<button class="big ${k === r.n ? 'b-red on' : 'b-gray'}" data-n="${k}" ${k < humans ? 'disabled' : ''} style="flex:1;min-width:0;margin-top:0;font-size:20px;padding:10px 0">${k}명</button>`).join('')}</div>
    <p style="font-size:15px;margin:6px 0">${r.n - humans > 0 ? '빈 ' + (r.n - humans) + '자리는 컴퓨터가 해요' : '자리가 다 찼어요'}</p>${LOBBY.modes ? `<div class="ppl mrow" style="width:100%;display:flex;gap:6px">${[['one', '한 판씩'], ['m12', '📅 열두 달 12판']].map(([k, t]) => `<button class="big ${k === (r.mode || 'one') ? 'b-red on' : 'b-gray'}" data-m="${k}" style="flex:1;min-width:0;margin-top:0;font-size:18px;padding:9px 0">${t}</button>`).join('')}</div>${r.mode === 'm12' ? '<p style="font-size:15px;margin:6px 0">1월부터 12월까지 12판, 그 판의 달 4장 먹으면 2배</p>' : ''}` : ''}
    <button class="big b-red" id="go">시작하기</button><button class="big b-gray" id="out" style="font-size:19px;padding:10px">방 닫기</button>`);
  $('panel').querySelectorAll('.ppl button[data-n]').forEach(b => b.onclick = () => { NET.update({ n: +b.dataset.n }); hostRoom(); });
  $('panel').querySelectorAll('.ppl button[data-m]').forEach(b => b.onclick = () => { sfx('tick'); NET.update({ mode: b.dataset.m }); hostRoom(); });
  $('go').onclick = () => { // 판 번호는 아무 수에서 시작: 방 번호가 늘 8145라 지난번 방의 남은 장부(같은 판 번호)가 섞이지 않게
    const seats = r.players.map(x => x.id); while (seats.length < r.n) seats.push('AI');
    // seats = 지금 그 자리를 두는 사람(끊기면 'AI'로 바뀜), own = 원래 자리 주인(안 바뀜)
    NET.update({ started: true, seats, own: seats.slice(), left: [], seed: Math.floor(Math.random() * 1e9), first: 0, gameNo: 1 + Math.floor(Math.random() * 9e6) * 10, big: save.nyBig || 66, rate: save.rate || 1000, rule: save.rule || null, month: LOBBY.modes && r.mode === 'm12' ? 1 : 0, mid: Math.floor(Math.random() * 1e9) });
  };
  $('out').onclick = () => { netForget(); NET.leave(); netBackOut(); };
}
function guestWait() {
  const r = NET.room;
  overlay(`<h2>가족방 ${NET.code.slice(0, 4)}</h2>${r ? seatList(r) : '<p>방 정보를 받는 중...</p>'}${r && r.mode === 'm12' ? '<p><b>📅 열두 달 12판</b><br><span style="font-size:15px">1월부터 12월까지, 그 판의 달 4장 먹으면 2배</span></p>' : ''}<p>방장이 시작하면 바로 시작해요</p><button class="big b-gray" id="out" style="font-size:19px;padding:10px">나가기</button>`);
  $('out').onclick = () => { netWarn(''); hostQuiet = false; netForget(); NET.leave(); netBackOut(); };
}
// ---- 방 소식 ----
let PLAYING = false, pendStart = null, pendT = 0, resuming = false, hostQuiet = false;
function netDrop() { // 치던 판과 방 상태를 버림(방이 닫힘, 나감)
  if (ON && LOBBY.abort) LOBBY.abort();
  ON = null; PLAYING = false; pendStart = null; clearTimeout(pendT); hostQuiet = false; ffOff(); netWarn('');
}
function netBegin(r, ff) { // 판 시작(ff: 다시 들어와 장부를 따라 치는 중)
  ON = JSON.parse(JSON.stringify(r)); PLAYING = true; pendStart = null; clearTimeout(pendT);
  closeOv(); netKeep(); if (ff) ffOn(); LOBBY.start();
}
async function netResume(r) { // 치는 중인 방에 다시 들어옴: 방장 장부를 받은 뒤 처음부터 빨리 돌림
  resuming = true; overlay('<h2>다시 들어가는 중...</h2><p>하던 판을 맞추고 있어요</p>');
  await NET.waitLog(r.gameNo, 1500); resuming = false;
  if (!NET.code) return;
  netBegin(NET.room && NET.room.started ? NET.room : r, true);
}
NET.onRoom = r => {
  if (!r || r.closed) {
    if (ON || NET.code || r === null) { netDrop(); netForget(); NET.leave(); closeOv(); LOBBY.title(); toast('방이 닫혔어요', 2500); }
    return;
  }
  if (!NET.host && r.v !== NET.V) { NET.onOld(); return; }
  const own = r.own || r.seats;
  if (ON && r.players[0].id !== ON.players[0].id) { // 다른 사람이 방을 새로 엶: 하던 판은 끝
    const wasPlaying = LOBBY.playing(); netDrop(); if (wasPlaying) LOBBY.title(); toast('방이 새로 열렸어요', 2500);
  }
  if (r.started && own && own.includes(NET.id)) {
    if (!ON || ON.gameNo !== r.gameNo) {
      if (resuming) return;
      if (ON && PLAYING && !NET.host) { // 앞 판 연출이 아직 안 끝남: 끝나면 새 판으로(너무 오래 걸리면 새로 맞춤)
        if (!pendStart) pendT = setTimeout(() => { if (pendStart) netReload(); }, 8000);
        pendStart = r; return;
      }
      if (!NET.host && NET.fresh) { NET.fresh = false; netResume(r); return; }
      netBegin(r);
    } else { // 같은 판: 자리를 누가 두는지만 바뀜(끊김, 돌아옴, 나감, 늦게 들어옴)
      const was = ON.seats, wasOwn = ON.own || was, wasLeft = (ON.left || []).join();
      ON.seats = r.seats.slice(); ON.own = own.slice(); ON.players = r.players.slice(); ON.left = (r.left || []).slice(); // 방장 화면에서는 r이 살아 있는 방 글이라 베껴 둠
      was.forEach((x, i) => { if (x === r.seats[i]) return;
        const id = own[i], nm = id === NET.id ? '' : ((r.players.find(p => p.id === id) || {}).name || '손님');
        if (r.seats[i] === 'AI') { if (nm) toast(nm + ((r.left || []).includes(id) ? '님이 나가서' : '님 연결이 끊겨') + ' 컴퓨터가 대신 쳐요', 2800); }
        else if (wasOwn[i] !== id) { if (nm) toast(nm + '님이 들어왔어요', 2600); }
        else toast(nm ? nm + '님이 돌아왔어요' : '돌아왔어요. 그동안은 컴퓨터가 대신 쳤어요', 2600); });
      if (LOBBY.names && (wasOwn.join() !== own.join() || wasLeft !== (r.left || []).join())) LOBBY.names(); // 자리 이름표 다시
    }
    return;
  }
  if (r.started) return; // 내 자리가 아직 없는 판: 방장이 자리를 주면 그때 판을 맞춰 들어가고, 없으면 자리 없음 알림이 옴
  NET.fresh = false;
  if (NET.host) hostRoom(); else guestWait();
};
// 페이지가 판 결과를 띄울 때 부름
function netGameEnd() {
  PLAYING = false; ffOff(); netKeep();
  if (!pendStart) return;
  pendStart = null; clearTimeout(pendT);
  setTimeout(() => { if (NET.code && NET.room && ON && !PLAYING && ON.gameNo !== NET.room.gameNo) NET.onRoom(NET.room); }, 1200); // 방장은 벌써 다음 판: 결과를 잠깐 보여 주고 따라감
}
// 내 판이 방장 장부와 어긋남: 새로고침해서 장부대로 다시 맞춘다(한 판에 두 번까지)
let reloading = false;
function netReload() {
  if (reloading || !ON) return;
  const A = save.netAuto && save.netAuto.g === ON.gameNo ? save.netAuto : { g: ON.gameNo, n: 0 };
  if (A.n >= 2) { ffOff(); overlay('<h2>판이 어긋났어요</h2><p>방장 화면과 판이 맞지 않아요.<br>방에서 나갔다가 다시 들어와 주세요.</p><button class="big b-gray" id="cx">처음 화면</button>'); $('cx').onclick = () => { closeOv(); netLeave(); }; return; }
  reloading = true; A.n++; A.t = Date.now(); netKeep(); save.netAuto = A; persist(); location.reload();
}
NET.onDesync = netReload;
NET.onStatus = t => toast(t, 2200);
NET.onOld = () => { NET.leave(); overlay('<h2>판이 서로 달라요</h2><p>방장 화면과 내 화면의 판이 달라요.<br>모두 새로고침한 뒤 방을 다시 만들어 주세요.</p><button class="big b-red" id="rl">새로고침</button>'); $('rl').onclick = () => location.reload(); };
NET.onHost = quiet => { // 손님: 방장 소식이 끊김, 돌아옴
  if (NET.host || quiet === hostQuiet) return; hostQuiet = quiet;
  if (quiet) netWarn('방장 연결이 끊겼어요.<br>돌아오기를 기다려요'); else { netWarn(''); toast('방장이 돌아왔어요', 2000); }
};
addEventListener('pagehide', () => {
  if (!NET.code) return;
  if (ON && NET.room && NET.room.started) { if (!reloading) NET.away(); netKeep(); } // 치는 중: 자리는 지킴(새로고침이면 다시 들어옴). 잠깐 비운다고만 알림
  else { netForget(); NET.leave(); }
});
NET.onFull = () => { NET.leave(); netForget(); overlay('<h2>자리가 없어요</h2><p>이미 시작했거나 꽉 찬 방이에요</p><button class="big b-gray" id="cx">닫기</button>'); $('cx').onclick = netBackOut; };
NET.onLost = () => { if (ON) { ffOff(); netWarn(''); overlay('<h2>연결이 끊겼어요</h2><p>인터넷을 확인해 주세요. 이번 판은 여기까지예요.</p><button class="big b-gray" id="cx">처음 화면</button>'); $('cx').onclick = () => { closeOv(); netLeave(); }; } };
function netLeave() { netForget(); netDrop(); NET.leave(); MY = 0; LOBBY.title(); }
// 행동 받기: 장부에 이미 있으면 그것부터(다시 들어와 따라잡는 중, 컴퓨터가 대신 둠). 없으면 내 차례는 내가 고르고 알림,
// 컴퓨터 자리는 방장이 대신, 남의 차례는 알림을 기다림. p는 내 화면 자리, N은 자리 수
const netHalt = () => new Promise(() => {});
async function netAct(kind, p, N, localFn, aiFn, sendMine) {
  if (!ON) return p === 0 ? localFn() : aiFn();
  const g = (p + MY) % N, gno = ON.gameNo;
  while (true) {
    if (!ON || ON.gameNo !== gno) return netHalt(); // 판이 바뀜: 옛 판 흐름은 여기서 멈춤
    if (!FF && NET.lag() >= 8) ffOn(); // 많이 밀림: 빨리 따라잡기
    if (NET.has()) {
      const a = NET.take();
      if (a.a !== kind || a.s !== g) { console.warn('순서 어긋남', a, kind, g); if (NET.host) { NET.bad(); continue; } netReload(); return netHalt(); }
      return a.v;
    }
    ffOff();
    if (p === 0) { // 내가 고르는 동안 컴퓨터가 대신 골라 장부에 오르면 그쪽을 따름
      const w = await Promise.race([localFn().then(v => ({ v })), NET.wait().then(() => null)]);
      if (!ON || ON.gameNo !== gno) return netHalt();
      if (!w || NET.has()) { if (LOBBY.cancelAsk) LOBBY.cancelAsk(); continue; }
      NET.unwait();
      if (sendMine !== false) NET.act({ a: kind, s: g, v: w.v });
      return w.v;
    }
    if (ON.seats[g] === 'AI' && NET.host) {
      const v = await aiFn();
      if (!ON || ON.gameNo !== gno) return netHalt();
      if (ON.seats[g] !== 'AI' || NET.has()) continue; // 그 사이 주인이 돌아옴
      NET.act({ a: kind, s: g, v }); return v;
    }
    const a = await NET.next();
    if (a.a === '_re') continue;
    if (a.a !== kind || a.s !== g) { console.warn('순서 어긋남', a, kind, g); if (NET.host) { NET.bad(); continue; } netReload(); return netHalt(); }
    return a.v;
  }
}
// 장부에 내 자리 행동이 와 있는데(컴퓨터가 대신 둠) 화면이 내 입력만 기다리고 있으면 판에 넣는다
NET.onAhead = () => { if (ON && LOBBY.pump) LOBBY.pump(); };
setInterval(() => { if (ON && LOBBY.pump && NET.has()) LOBBY.pump(); }, 1500);
// 이름 뒤 조사: josa('손님', '이', '가') → 손님이, josa('엄마', '이', '가') → 엄마가
function josa(w, a, b) { w = w == null ? '' : String(w); const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : /[013678]$/.test(w)) ? a : b); }
// 자리 이름(내 화면 기준 0번이 나). 스스로 나간 사람 자리는 컴퓨터로 보여 줌
function netSeatId(g) { const id = (ON.own || ON.seats)[g]; return (ON.left || []).includes(id) ? 'AI' : id; }
function netNames(N, aiName) { let ai = 0; const r = []; MY = Math.max(0, (ON.own || ON.seats).indexOf(NET.id));
  for (let i = 0; i < N; i++) { const g = (i + MY) % N, id = netSeatId(g); r.push(i === 0 ? '나' : id === 'AI' ? aiName(++ai) : ((ON.players.find(x => x.id === id) || {}).name || '손님')); } return r; }
// ---- 처음 열었을 때: 조금 전까지 치던 판이 살아 있으면 다시 들어갈지 묻는다 ----
// 돌려주는 값: 다시 들어갈지 묻는 창을 띄웠거나 바로 다시 들어가기 시작했으면 true
let resumeP = Promise.resolve(false);
async function netResumeCheck() {
  const s = netSaved(); if (!s || NET.code) return false;
  const auto = !!(save.netAuto && Date.now() - save.netAuto.t < 20000); // 판을 맞추려고 방금 스스로 새로고침함: 묻지 않고 바로
  if (auto) overlay('<h2>판을 다시 맞추는 중...</h2><p>잠깐만 기다려 주세요</p>');
  const stop = why => { netForget(); NET.leave(); if (auto) { closeOv(); LOBBY.title(); if (why) toast(why, 2500); } return false; };
  let pk = null; try { pk = await NET.peek(s.c, true); } catch (e) { if (auto) { closeOv(); LOBBY.title(); } return false; }
  const r = pk.room, mine = r && r.started && r.v === NET.V && (r.own || []).includes(s.id);
  const asHost = !!(mine && s.host && r.players[0].id === s.id && !pk.alive); // 내가 방장이던 방: 대답하는 방장이 없어야 맞음
  if (!mine || (s.host ? !asHost : !pk.alive)) return stop('방이 닫혔어요');
  if (NET.code || ON || (LOBBY.playing() && !auto)) { if (!NET.code) NET.leave(); return false; } // 그 사이 혼자 치기 시작함
  const go = async () => {
    NET.id = s.id; overlay('<h2>다시 들어가는 중...</h2><p>하던 판을 맞추고 있어요</p>');
    try {
      if (asHost) { await NET.rehost(s.c, r); await NET.waitLog(r.gameNo, 1500); NET.rehosting = false; netBegin(r, true); return; }
      await NET.join(s.c, save.netName);
    } catch (e) { return netFail(); }
    setTimeout(() => { if (NET.code === s.c && !ON && !resuming) { NET.leave(); netForget(); overlay('<h2>다시 들어가지 못했어요</h2><p>방이 닫혔거나 연결이 좋지 않아요</p><button class="big b-gray" id="cx">닫기</button>'); $('cx').onclick = () => { closeOv(); LOBBY.title(); }; } }, 8000);
  };
  if (auto) { go(); return true; }
  overlay(`<h2>하던 판이 있어요</h2><p>가족방 ${FAM}에서 치던 판이 아직 있어요.<br>다시 들어갈까요?</p><button class="big b-red" id="rj">다시 들어가기</button><button class="big b-gray" id="rn" style="font-size:19px;padding:10px">그만두기</button>`);
  $('rj').onclick = go;
  $('rn').onclick = () => { netForget();
    if (asHost) { NET.id = s.id; NET.host = true; NET.code = s.c; NET.room = r; } // 내 방이었으면 닫는다고 알림
    NET.leave(); closeOv(); LOBBY.title(); };
  return true;
}
addEventListener('load', () => setTimeout(() => { if (LOBBY) resumeP = netResumeCheck().catch(() => false).then(v => { resumeP = Promise.resolve(false); return v; }); }, 400));
