// 고급 연출: 고도리 새 떼, 단 띠 휘날림, 광 금빛 (index.html, common.js 둘 다에서 씀)
(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  // 화투풍 새 한 마리(몸, 머리, 부리, 꼬리, 날개 두 장). 날개는 .w 로 따로 퍼덕임
  const BIRDS = {
    ggoe: { body: '#3f9a3a', belly: '#f2d43a', wing: '#2f7a2c', tip: '#1d4f1c', beak: '#e8a020' }, // 2월 꾀꼬리
    dugyeon: { body: '#e8962f', belly: '#f6c46a', wing: '#d8312a', tip: '#7a1410', beak: '#3a2a1a' }, // 4월 두견새
    gireogi: { body: '#e9a23b', belly: '#f8d27a', wing: '#d23a2a', tip: '#5a1a10', beak: '#e9a23b' } // 8월 기러기
  };
  function birdSVG(c, size) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-60 -40 120 80'); s.setAttribute('width', size); s.setAttribute('height', size * 2 / 3);
    s.innerHTML =
      `<g stroke="#1a0e06" stroke-width="2.2" stroke-linejoin="round">
        <path class="w2" d="M-4,-4 C-14,-30 -2,-38 14,-36 C8,-26 6,-14 6,-4 Z" fill="${c.tip}"/>
        <path d="M-46,4 L-30,-2 L-26,10 Z" fill="${c.wing}"/>
        <path d="M-30,0 C-18,-12 14,-14 28,-6 C36,-2 36,8 26,12 C10,18 -16,16 -30,6 Z" fill="${c.body}"/>
        <path d="M-18,8 C-4,16 16,14 26,10 C18,18 -8,20 -18,8 Z" fill="${c.belly}"/>
        <circle cx="30" cy="-4" r="9" fill="${c.body}"/>
        <path d="M38,-6 L50,-2 L38,1 Z" fill="${c.beak}"/>
        <circle cx="32" cy="-6" r="2.2" fill="#1a0e06" stroke="none"/>
        <path class="w1" d="M-8,-2 C-22,-34 -4,-44 18,-40 C10,-28 10,-14 8,-2 Z" fill="${c.wing}"/>
        <path class="w1" d="M-6,-14 C-12,-28 -2,-34 10,-34" fill="none" stroke="${c.tip}" stroke-width="2"/>
      </g>`;
    return s;
  }
  function layer() { return document.getElementById('fx') || document.body; }
  // 짧은 합성 소리: 날갯짓과 새소리
  function ctx() { try { return (typeof audio === 'function' && audio()) || null; } catch (e) { return null; } }
  function out(ac) { return (typeof master !== 'undefined' && master) || ac.destination; }
  function flutter(t0, n) {
    const ac = ctx(); if (!ac || (window.save && !save.sound)) return;
    const len = 0.05, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    for (let k = 0; k < n; k++) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 0.8;
      g.gain.value = 0.5 * (1 - k / n * 0.6); s.connect(f); f.connect(g); g.connect(out(ac));
      s.start(ac.currentTime + t0 + k * (0.075 + Math.random() * 0.02));
    }
  }
  function chirp(t0, base) {
    const ac = ctx(); if (!ac || (window.save && !save.sound)) return;
    for (let k = 0; k < 3; k++) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0 + k * 0.11;
      o.type = 'sine'; o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.7, t + 0.05); o.frequency.exponentialRampToValueAtTime(base * 1.2, t + 0.09);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g); g.connect(out(ac)); o.start(t); o.stop(t + 0.12);
    }
  }
  // 고도리: 화투 속 새 다섯 마리(꾀꼬리, 두견새, 기러기 셋)가 패에서 빠져나와 왼쪽 위로 날아감(그림이 모두 왼쪽을 봄)
  const ART = [['oriole', '#3f9a3a', 0.30], ['swallow', '#d8312a', 0.33], ['goose0', '#e9a23b', 0.2], ['goose1', '#d23a2a', 0.21], ['goose2', '#e9a23b', 0.2]];
  ART.forEach(a => { const i = new Image(); i.src = 'art/' + a[0] + '.webp'; });
  function birds(from) {
    const L0 = layer(), W = innerWidth, H = innerHeight, U = Math.min(W, 520);
    const fx0 = from && from.x != null ? from.x : W / 2, fy0 = from && from.y != null ? from.y : H * 0.75;
    ART.forEach(([name, col, rel], n) => {
      const el = document.createElement('div'); el.className = 'lbird';
      const im = document.createElement('img'); im.src = 'art/' + name + '.webp'; const w = U * rel * 1.25; im.style.width = w + 'px';
      el.appendChild(im); L0.appendChild(el);
      const delay = n < 2 ? n * 180 : 420 + (n - 2) * 110;
      const x0 = fx0 - w / 2 + (n - 2) * 24, y0 = fy0 - w * 0.3;
      const lane = n < 2 ? n : 2 + (n - 2) * 0.45;
      const x1 = W * (0.62 - 0.12 * lane) - w / 2, y1 = H * (0.42 - 0.05 * lane) + (n > 2 ? (n - 2) * 30 : 0);
      const x2 = -w * 1.4 - n * 30, y2 = -w * 0.8 + n * 26;
      const dur = 2600 + n * 140;
      el.animate([
        { transform: `translate(${x0}px,${y0}px) scale(.35)`, opacity: 0 },
        { transform: `translate(${x0}px,${y0 - 50}px) scale(.9) rotate(8deg)`, opacity: 1, offset: .12 },
        { transform: `translate(${x1}px,${y1}px) scale(1) rotate(-4deg)`, opacity: 1, offset: .55 },
        { transform: `translate(${x2}px,${y2}px) scale(.8) rotate(6deg)`, opacity: 1 }
      ], { duration: dur, delay, easing: 'cubic-bezier(.35,.05,.45,1)', fill: 'both' }).onfinish = () => el.remove();
      // 날갯짓: 위아래로 출렁 + 살짝 눌림
      im.animate([{ transform: 'translateY(0) scaleY(1)' }, { transform: 'translateY(-7px) scaleY(.9) rotate(-2deg)' }, { transform: 'translateY(0) scaleY(1)' }],
        { duration: 260 + n * 20, iterations: Infinity, easing: 'ease-in-out' });
      setTimeout(() => el.remove(), dur + delay + 600);
      setTimeout(() => feathers(x1 + w / 2, y1 + w / 4, col), delay + dur * 0.45);
    });
    flutter(0, 18); chirp(0.35, 2200); chirp(0.9, 2700); chirp(1.4, 1900);
  }
  function feathers(x, y, col) {
    const L0 = layer();
    for (let i = 0; i < 4; i++) {
      const f = document.createElement('div'); f.className = 'lfeather'; f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.background = col;
      L0.appendChild(f);
      const dx = (Math.random() - .5) * 120, dy = 120 + Math.random() * 160;
      f.animate([{ transform: 'translate(0,0) rotate(0)', opacity: .95 }, { transform: `translate(${dx * .5}px,${dy * .5}px) rotate(${(Math.random() - .5) * 200}deg)`, offset: .5 },
        { transform: `translate(${dx}px,${dy}px) rotate(${(Math.random() - .5) * 400}deg)`, opacity: 0 }], { duration: 1600 + Math.random() * 600, easing: 'ease-in' }).onfinish = () => f.remove();
    }
  }
  // 홍단/청단/초단: 띠가 위에서 하늘하늘 떨어짐
  function ribbons(kind) {
    const L0 = layer(), W = innerWidth, H = innerHeight;
    const col = { red: ['#d8231e', '#a3110e'], blue: ['#2a5fd0', '#183a8a'], cho: ['#c9302a', '#2f7a2c'] }[kind] || ['#d8231e', '#a3110e'];
    for (let i = 0; i < 9; i++) {
      const r = document.createElement('div'); r.className = 'lribbon';
      r.style.background = `linear-gradient(90deg,${col[1]},${col[0]} 40%,${col[1]})`;
      r.style.left = (W * (0.08 + Math.random() * 0.84)) + 'px';
      L0.appendChild(r);
      const sway = (Math.random() - .5) * 120, rot = (Math.random() - .5) * 60;
      r.animate([{ transform: `translate(0,-80px) rotate(${rot}deg) skewX(0)`, opacity: 0 }, { transform: `translate(${sway * .4}px,${H * .3}px) rotate(${rot + 25}deg) skewX(12deg)`, opacity: 1, offset: .25 },
        { transform: `translate(${sway}px,${H * .65}px) rotate(${rot - 20}deg) skewX(-12deg)`, opacity: 1, offset: .7 }, { transform: `translate(${sway * .7}px,${H + 40}px) rotate(${rot}deg)`, opacity: 0 }],
        { duration: 2200 + Math.random() * 900, delay: i * 90, easing: 'ease-in', fill: 'both' }).onfinish = () => r.remove();
    }
  }
  // 광: 금빛 가루가 위로 반짝이며 오름
  function gold(n) {
    const L0 = layer(), W = innerWidth, H = innerHeight;
    for (let i = 0; i < (n || 26); i++) {
      const g = document.createElement('div'); g.className = 'lgold';
      g.style.left = (W * Math.random()) + 'px'; g.style.top = (H * (0.5 + Math.random() * 0.45)) + 'px';
      L0.appendChild(g);
      g.animate([{ transform: 'translateY(0) scale(.4)', opacity: 0 }, { transform: 'translateY(-60px) scale(1)', opacity: 1, offset: .3 }, { transform: `translateY(-${180 + Math.random() * 160}px) scale(.3)`, opacity: 0 }],
        { duration: 1500 + Math.random() * 900, delay: Math.random() * 500, easing: 'ease-out', fill: 'both' }).onfinish = () => g.remove();
    }
  }
  window.LUX = { birds, ribbons, gold, birdSVG };
})();
