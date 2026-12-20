// 같이 하기 방 화면(고스톱, 나이롱뽕 공용). 페이지가 LOBBY = { game, max, ns:[인원..], start(), title(), playing() } 를 정하고 부른다
// 필요: common.js(save, persist, toast, sfx), net.js, 페이지의 #ov/#panel
function overlay(html, low) { $('panel').innerHTML = html; $('ov').classList.toggle('low', !!low); $('ov').classList.remove('hide'); }
function closeOv() { $('ov').classList.add('hide'); }
let ON = null, MY = 0; var LOBBY = null;
function netName() { if (!save.netName) { save.netName = '손님' + Math.floor(10 + Math.random() * 90); persist(); } return save.netName; }
// 가족방: 번호는 늘 8145(놀이마다 따로), 방장은 인원만 고르고 나머지는 바로 들어감
const FAM = '8145';
function famCode() { return FAM + (LOBBY.game === 'gostop' ? '' : '-' + LOBBY.game); }
function netMenu() {
  overlay(`<h2>👥 가족방 ${FAM}</h2><p style="font-size:17px">방 번호는 늘 <b>${FAM}</b>이에요.<br>빈 자리는 컴퓨터가 채워요.</p>
    <p style="margin:4px 0">내 이름 <input id="nmIn" maxlength="8" value="${netName()}" style="font-size:20px;width:9em;padding:6px 8px;border-radius:10px;border:2px solid #c9a45c;text-align:center;-webkit-user-select:text;user-select:text"></p>
    <button class="big b-red" id="mk">방 만들기<small>내가 방장, 인원만 고르면 돼요</small></button>
    <button class="big b-blue" id="jn">방 들어가기<small>가족방 ${FAM}에 바로 들어가요</small></button>
    <button class="big b-gray" id="cx" style="font-size:19px;padding:10px">닫기</button>`);
  const keep = () => { const v = $('nmIn').value.trim(); if (v) { save.netName = v.slice(0, 8); persist(); } };
  const make = async () => { overlay('<h2>방 만드는 중...</h2><p>중계 서버에 붙고 있어요</p>');
    try { await NET.make(LOBBY.game, LOBBY.max, save.netName, famCode()); NET.room.n = LOBBY.ns[0]; NET.update({}); hostRoom(); } catch (e) { netFail(); } };
  const join = async () => { overlay('<h2>들어가는 중...</h2>'); const v = famCode();
    try { await NET.join(v, save.netName); guestWait(); setTimeout(() => { if (!NET.room && NET.code === v) { overlay(`<h2>열린 방이 없어요</h2><p>방장이 먼저 <b>방 만들기</b>를 눌러야 해요</p><button class="big b-red" id="mk2">내가 방 만들기</button><button class="big b-gray" id="cx">닫기</button>`); $('mk2').onclick = () => { NET.leave(); make(); }; $('cx').onclick = () => { NET.leave(); closeOv(); }; } }, 6000); }
    catch (e) { netFail(); } };
  $('mk').onclick = async () => { keep(); overlay('<h2>확인하는 중...</h2><p>가족방이 이미 열려 있는지 봐요</p>');
    let r = null; try { r = await NET.peek(famCode()); } catch (e) { return netFail(); }
    if (r && !r.closed && r.v === NET.V) { // 누가 이미 열어 둠: 들어갈지, 새로 열지
      overlay(`<h2>방이 열려 있어요</h2><p>${(r.players && r.players[0] && r.players[0].name) || '누군가'}님 방이 있어요${r.started ? ' (게임 중)' : ''}</p><button class="big b-blue" id="j2">그 방에 들어가기</button><button class="big b-red" id="m2">새로 열기<small>열려 있던 방은 닫혀요</small></button><button class="big b-gray" id="cx">닫기</button>`);
      $('j2').onclick = () => { NET.leave(); join(); }; $('m2').onclick = () => { NET.leave(); make(); }; $('cx').onclick = () => { NET.leave(); closeOv(); }; return; }
    NET.leave(); make(); };
  $('jn').onclick = () => { keep(); join(); };
  $('cx').onclick = closeOv;
}
function netFail() { overlay('<h2>연결이 안 돼요</h2><p>인터넷을 확인하고 다시 해 보세요.<br>(무료 공개 중계라 가끔 안 될 수 있어요)</p><button class="big b-gray" id="cx">닫기</button>'); $('cx').onclick = () => { NET.leave(); closeOv(); }; }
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
    NET.update({ started: true, seats, seed: Math.floor(Math.random() * 1e9), first: 0, gameNo: 1 + Math.floor(Math.random() * 9e6) * 10, big: save.nyBig || 66, rate: save.rate || 1000, rule: save.rule || null, month: LOBBY.modes && r.mode === 'm12' ? 1 : 0, mid: Math.floor(Math.random() * 1e9) });
  };
  $('out').onclick = () => { NET.leave(); closeOv(); };
}
function keypad(v) {
  overlay(`<h2>방 번호 4자리</h2><div style="font-size:56px;font-weight:900;letter-spacing:12px;min-height:70px;color:#1251a8">${v.padEnd(4, '_')}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '지움', 0, '확인'].map(k => `<button class="big ${k === '확인' ? 'b-red' : 'b-gray'}" data-k="${k}" style="margin:0;font-size:28px;padding:12px 0">${k}</button>`).join('')}</div>
    <button class="big b-gray" id="cx" style="font-size:19px;padding:10px">닫기</button>`);
  $('panel').querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    const k = b.dataset.k; sfx('tick');
    if (k === '지움') return keypad(v.slice(0, -1));
    if (k === '확인') { if (v.length !== 4) return toast('번호 4자리를 눌러 주세요'); overlay('<h2>들어가는 중...</h2>');
      try { await NET.join(v, save.netName); guestWait(); setTimeout(() => { if (!NET.room && NET.code === v) overlay('<h2>방을 못 찾았어요</h2><p>번호를 다시 확인해 주세요</p><button class="big b-gray" id="cx">닫기</button>'), $('cx').onclick = () => { NET.leave(); closeOv(); }; }, 6000); }
      catch (e) { netFail(); } return; }
    if (v.length < 4) keypad(v + k);
  });
  $('cx').onclick = closeOv;
}
function guestWait() {
  const r = NET.room;
  overlay(`<h2>가족방 ${NET.code.slice(0, 4)}</h2>${r ? seatList(r) : '<p>방 정보를 받는 중...</p>'}${r && r.mode === 'm12' ? '<p><b>📅 열두 달 12판</b><br><span style="font-size:15px">1월부터 12월까지, 그 판의 달 4장 먹으면 2배</span></p>' : ''}<p>방장이 시작하면 바로 시작해요</p><button class="big b-gray" id="out" style="font-size:19px;padding:10px">나가기</button>`);
  $('out').onclick = () => { NET.leave(); closeOv(); };
}
NET.onRoom = r => {
  if (!r || r.closed) { if (ON || NET.code) { ON = null; toast('방이 닫혔어요', 2500); NET.leave(); if (!LOBBY.playing()) closeOv(); else LOBBY.title(); } return; }
  if (!NET.host && r.v !== NET.V) { NET.onOld(); return; }
  if (r.started && r.seats && r.seats.includes(NET.id)) {
    if (!ON || ON.gameNo !== r.gameNo) { ON = JSON.parse(JSON.stringify(r)); closeOv(); LOBBY.start(); }
    else { const gone = ON.seats.filter((x, i) => x !== r.seats[i]); ON.seats = r.seats.slice(); ON.players = r.players; if (gone.length) toast('한 분이 나가서 그 자리는 컴퓨터가 해요', 2500); }
    return;
  }
  if (NET.host) hostRoom(); else guestWait();
};
NET.onStatus = t => toast(t, 2200);
NET.onOld = () => { overlay('<h2>새 판이 나왔어요</h2><p>방장 화면과 판이 달라요.<br>아래 단추로 새로고침한 뒤 다시 들어와 주세요.</p><button class="big b-red" id="rl">새로고침</button>'); $('rl').onclick = () => location.reload(); };
addEventListener('pagehide', () => { if (NET.code) NET.leave(); });

NET.onFull = () => { overlay('<h2>자리가 없어요</h2><p>이미 시작했거나 꽉 찬 방이에요</p><button class="big b-gray" id="cx">닫기</button>'); $('cx').onclick = () => { NET.leave(); closeOv(); }; };
NET.onLost = () => { if (ON) { overlay('<h2>연결이 끊겼어요</h2><p>인터넷을 확인해 주세요. 이번 판은 여기까지예요.</p><button class="big b-gray" id="cx">처음 화면</button>'); $('cx').onclick = () => { closeOv(); netLeave(); }; } };
function netLeave() { NET.leave(); ON = null; MY = 0; LOBBY.title(); }
// 행동 받기: 내 차례면 내가 고르고 알림, 컴퓨터 자리는 방장이 대신, 남의 차례는 알림을 기다림. p는 내 화면 자리, N은 자리 수
async function netAct(kind, p, N, localFn, aiFn, sendMine) {
  if (!ON) return p === 0 ? localFn() : aiFn();
  const g = (p + MY) % N;
  if (p === 0) { const v = await localFn(); if (sendMine !== false) NET.act({ a: kind, s: g, v }); return v; }
  while (true) {
    if (ON.seats[g] === 'AI' && NET.host) { const v = await aiFn(); NET.act({ a: kind, s: g, v }); return v; }
    const a = await NET.next();
    if (a.a === '_re') continue;
    if (a.a !== kind || a.s !== g) console.warn('순서 어긋남', a, kind, g);
    return a.v;
  }
}
NET.onGone = () => toast('한 분이 나가서 그 자리는 컴퓨터가 해요', 2500);
// 자리 이름(내 화면 기준 0번이 나)
function netNames(N, aiName) { let ai = 0; const r = []; MY = ON.seats.indexOf(NET.id);
  for (let i = 0; i < N; i++) { const g = (i + MY) % N, id = ON.seats[g]; r.push(i === 0 ? '나' : id === 'AI' ? aiName(++ai) : ((ON.players.find(x => x.id === id) || {}).name || '손님')); } return r; }
