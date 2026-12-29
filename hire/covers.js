// The covers on /hire, drawn live so they can move. Each one sits on top of its still picture and ends looking the same as it,
// so without this file (or with reduced motion, when it is not loaded) the page simply shows the pictures.
(() => {
  const OUT = 'cubic-bezier(.23,1,.32,1)';
  const CSS = `:host{all:initial;position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict}
*{margin:0;box-sizing:border-box}
.stage{position:absolute;left:0;top:0;overflow:hidden;transform-origin:0 0;font:500 24px/1.2 Onest,ui-sans-serif,system-ui,sans-serif;color:#fff;-webkit-font-smoothing:antialiased;user-select:none}
svg{display:block}b{font-weight:600}.a{position:absolute}
h1{position:absolute;left:24px;top:22px;font-size:43px;font-weight:600;letter-spacing:-.035em;line-height:1;white-space:nowrap}
.s{position:absolute;left:25px;top:72px;font-size:27px;letter-spacing:-.015em;color:rgba(255,255,255,.86);white-space:nowrap}
.c{position:absolute;left:24px;right:24px;top:122px;height:170px;border-radius:18px;background:#F7F4F0;color:#1A1818;padding:16px 20px;overflow:hidden}
.r{display:flex;align-items:center;gap:12px;font-size:25px;letter-spacing:-.02em;height:45px;white-space:nowrap}
.t{font-size:21px;font-weight:600;width:112px;text-align:center;padding:4px 0;border-radius:8px;letter-spacing:-.01em}
.n{font-variant-numeric:tabular-nums}
.up{animation:up .55s ${OUT} var(--d,0s) both}.pop{animation:pop .5s ${OUT} var(--d,0s) both}
.draw{stroke-dasharray:var(--len,1) 9;animation:draw var(--t,.9s) cubic-bezier(.77,0,.175,1) var(--d,0s) both}
.wipe{animation:wipe var(--t,1s) cubic-bezier(.77,0,.175,1) var(--d,0s) both}
.wake{animation:wake .4s ease var(--d,0s) both}
:host(:not([data-go])) *{animation-play-state:paused!important}
@keyframes up{from{opacity:0;transform:translateY(18px)}}
@keyframes pop{0%{opacity:0;transform:scale(.8)}55%{opacity:1;transform:scale(1.07)}100%{transform:none}}
@keyframes draw{0%{opacity:0;stroke-dashoffset:var(--len,1)}1%{opacity:1}100%{stroke-dashoffset:0}}
@keyframes wipe{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes wake{from{opacity:.3}}
@keyframes needle{0%{transform:rotate(-124deg)}62%{transform:rotate(9deg)}82%{transform:rotate(-3deg)}100%{transform:none}}
@keyframes orb{0%{transform:scale(.9) rotate(-150deg);opacity:.55}45%{opacity:1}100%{transform:none}}
@keyframes halo{0%,100%{opacity:0;transform:scale(.8)}40%{opacity:.75;transform:scale(1.15)}}
@keyframes caret{0%,88%{opacity:1}100%{opacity:0}}
@keyframes build{from{opacity:0;transform:translateY(90px) scale(.94)}}
@keyframes tabs{0%,8%{transform:translateX(0)}20%,28%{transform:translateX(100%)}40%,48%{transform:translateX(200%)}60%,66%{transform:translateX(300%)}76%,82%{transform:translateX(400%)}100%{transform:translateX(100%)}}
@keyframes on{0%,100%{color:#1A1818}35%,65%{color:#1D4FC4}}
@keyframes stay{0%{color:#1A1818}100%{color:#1D4FC4}}
@keyframes strike{from{transform:scaleX(0)}}
@keyframes fade{from{color:#1A1818}}
@keyframes send{from{opacity:0;transform:translateY(26px) scale(.92)}}
@keyframes star{0%{transform:rotate(0) scale(1)}50%{transform:rotate(100deg) scale(1.25)}100%{transform:rotate(180deg) scale(1)}}
@keyframes gleam{0%{transform:translateX(-160px) skewX(-18deg)}100%{transform:translateX(1050px) skewX(-18deg)}}`;

  const tick = (d, on) => `<svg width="52" height="52" viewBox="0 0 24 24" overflow="visible"><circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#CFD6CF" stroke-width="1.6"/>${on ? `<g class="pop" style="--d:${d}s;transform-origin:12px 12px"><circle cx="12" cy="12" r="11.3" fill="#3FA652"/><path class="draw" pathLength="1" style="--d:${d + .1}s;--t:.3s" d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}</svg>`;
  const habit = (name, days, n, d) => `<div style="border-top:2px solid #ECEFEC;padding:15px 0 16px"><p style="display:flex;justify-content:space-between;font-size:29px;font-weight:600;letter-spacing:-.02em">${name}<span class="pop" style="--d:${d + n * .1 + .1}s;color:#B8470C;font-size:26px"><span style="margin-right:.2em">🔥</span> ${days}</span></p><div style="display:flex;justify-content:space-between;margin-top:12px">${[0, 1, 2, 3, 4, 5, 6].map(i => tick(d + (i - 7 + n) * .1, i >= 7 - n)).join('')}</div></div>`;
  const ring = (r, c, part, d) => { const l = 2 * Math.PI * r; return `<circle cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-opacity=".16" stroke-width="13"/><circle class="draw" style="--len:${l * part};--d:${d}s;stroke-dasharray:${l * part} 999" cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round" transform="rotate(-90 80 80)"/>`; };
  const key = (c, t, d) => `<p class="up" style="--d:${d}s;display:flex;align-items:center;gap:11px"><i style="width:17px;height:17px;border-radius:5px;background:${c}"></i>${t}</p>`;
  const stop = (x, y, e, d) => `<div class="a pop" style="--d:${d}s;left:${x}px;top:${y}px;width:58px;height:58px;border-radius:15px;background:#fff;box-shadow:0 8px 18px -6px rgba(0,0,0,.45);display:grid;place-items:center;font-size:35px;line-height:1">${e}</div>`;
  const rated = (bg, c, t, name, d) => `<div class="r"><span class="t pop" style="--d:${d + .12}s;background:${bg};color:${c}">${t}</span><b class="up" style="--d:${d}s">${name}</b></div>`;
  const done = (t, d) => `<div class="r"><svg width="31" height="31" viewBox="0 0 24 24"><rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5" fill="#fff" stroke="#B9B0AA" stroke-width="2.4"/><g class="pop" style="--d:${d}s;transform-origin:12px 12px"><rect width="24" height="24" rx="6" fill="#A4552C"/><path class="draw" pathLength="1" style="--d:${d + .08}s;--t:.3s" d="M6.5 12.5l3.6 3.6L17.5 8.5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></g></svg><b style="position:relative;color:#6b6461;animation:fade .4s ease ${d + .2}s both">${t}<i style="position:absolute;left:0;right:0;top:54%;height:2px;background:currentColor;transform-origin:0 50%;animation:strike .45s ${OUT} ${d + .2}s both"></i></b></div>`;
  const tab = (t, svg, i) => `<div style="position:relative;flex:1;display:grid;justify-items:center;align-content:center;gap:12px;font-size:37px;font-weight:600;letter-spacing:-.025em;${i === 1 ? 'color:#1D4FC4;' : ''}animation:${i === 1 ? 'stay .3s ease 3.2s both,on .75s ease .5s' : `on .75s ease ${[0, 0, 1.2, 1.95, 2.55][i]}s`}"><svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>${t}</div>`;
  const stat = (t, n, i, d) => `<div style="flex:1;padding:18px 36px;${i ? 'border-left:2px solid #E1DAD4' : ''}"><p style="font-size:36px;letter-spacing:-.02em;color:#5d5653">${t}</p><p class="n" data-n data-at="${d}" style="font-size:96px;line-height:1.1;font-weight:700;letter-spacing:-.04em">${n}</p></div>`;
  const fact = (t, n, grow, d, c = '') => `<div class="up" style="--d:${d}s;flex:${grow};height:148px;border-radius:20px;background:#fff;color:#1A1818;padding:18px 22px"><p style="font-size:32px;letter-spacing:-.02em;color:#5d5653">${t}</p><p class="n" data-n data-at="${d + .1}" style="font-size:68px;line-height:1.1;font-weight:700;letter-spacing:-.04em;${c}">${n}</p></div>`;
  const small = (bg, h, s, body) => [480, 270, bg, `<h1>${h}</h1><p class="s">${s}</p>${body}`];

  const COVERS = {
    'cover-xenio': [720, 1280, 'radial-gradient(620px 420px at 50% 8%,#2A3F86 0,transparent 75%),#070A14', `
<div class="a" style="left:180px;top:-50px;width:360px;height:360px;border-radius:50%;background:radial-gradient(closest-side,rgba(110,140,255,.55),transparent);animation:halo 3.4s ease-in-out both"></div>
<img class="a" alt="" src="/images/hire/xenio-orb.webp" width="250" height="250" style="left:235px;top:4px;mix-blend-mode:screen;-webkit-mask:radial-gradient(closest-side,#000 72%,transparent 96%);mask:radial-gradient(closest-side,#000 72%,transparent 96%);animation:orb 3.4s ${OUT} both">
<h1 style="left:44px;top:262px;font-size:62px;line-height:1.02">An AI that uses<br>your computer for you</h1>
<div class="a" style="left:44px;right:44px;top:420px;border-radius:22px;background:#141A2C;border:2px solid #33406B;padding:18px 24px 20px"><p style="font-size:26px;color:#A9B8EE">You type</p><p style="font-size:38px;font-weight:600;letter-spacing:-.03em;margin-top:2px;white-space:nowrap;min-height:46px"><span data-type data-at=".25" data-for="1.05">build a habit tracker web app</span><i style="display:inline-block;width:4px;height:36px;margin-left:4px;vertical-align:-5px;border-radius:2px;background:#7F97F2;animation:caret 1.6s linear both"></i></p></div>
<div class="a up" style="--d:1.3s;left:44px;right:44px;top:562px;display:flex;align-items:center;gap:16px;font-size:30px;letter-spacing:-.02em;color:#DCE3FB"><svg width="34" height="40" viewBox="0 0 24 28" fill="none" stroke="#7F97F2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path class="draw" pathLength="1" style="--d:1.35s;--t:.45s" d="M12 2v22"/><path class="draw" pathLength="1" style="--d:1.6s;--t:.3s" d="M4 16.5l8 8 8-8"/></svg><span>Its agents <span class="wake" style="--d:1.5s">plan,</span> <span class="wake" style="--d:1.68s">code</span> <span class="wake" style="--d:1.85s">and test it</span></span></div>
<div class="a" style="left:44px;right:44px;top:626px;border-radius:24px;background:#fff;color:#16201A;padding:18px 28px 6px;animation:build .7s ${OUT} 1.95s both"><p style="display:flex;justify-content:space-between;align-items:center;font-size:36px;font-weight:700;letter-spacing:-.03em;padding-bottom:14px"><span><span style="margin-right:.12em">🌱</span> Habit Tracker</span><span class="pop" style="--d:2.4s;font-size:25px;font-weight:600;letter-spacing:-.01em;color:#136B36;background:#D9F3DE;border-radius:10px;padding:6px 14px">It's running</span></p>${habit('Read 20 pages', '4 days', 4, 2.55)}${habit('Morning run', '2 days', 2, 2.85)}${habit('Drink water', '1 day', 1, 3.1)}</div>`],
    'cover-crm': [1280, 720, '#22304A', `<h1 style="left:60px;top:44px;font-size:90px">A CRM for financial advisors</h1>
<div class="a" style="left:60px;right:60px;top:166px;height:332px;border-radius:30px;background:#F7F4F0;color:#1A1818;overflow:hidden"><div class="a" style="left:0;top:0;width:20%;height:152px;background:#E3EAFB;transform:translateX(100%);animation:tabs 3.6s cubic-bezier(.77,0,.175,1) both"></div><div style="display:flex;height:152px">
${tab('Leads', '<circle cx="10" cy="8" r="4"/><path d="M3 20c0-4 3-6 7-6s7 2 7 6M18 6v6M15 9h6"/>', 0)}${tab('Clients', '<circle cx="9" cy="8" r="4"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6M16 4.5a4 4 0 0 1 0 7M18 14.5c2.5.7 4 2.5 4 5.5"/>', 1)}${tab('Goals', '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>', 2)}${tab('Proposals', '<path d="M6 2.5h8l5 5V21.500H6zM14 2.5v5h5M9 13h7M9 17h5"/>', 3)}${tab('Tasks', '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 12.5l3 3 5.5-6.5"/>', 4)}</div>
<div style="display:flex;border-top:2px solid #E1DAD4;height:180px">${stat('Meetings today', 3, 0, .3)}${stat('Renewals due', 5, 1, .55)}${stat('Tasks due today', 4, 2, .75)}</div></div>`],
    'part-dashboard': small('#22304A', 'Business Overview', 'The whole practice, at a glance', `<div class="c"><div style="display:flex;gap:18px"><div><p style="font-size:22px;color:#5d5653">Net SIP</p><p class="n" data-n style="font-size:38px;font-weight:700;letter-spacing:-.04em">₹3.06 L</p><p class="up" style="--d:.8s;font-size:21px;font-weight:600;color:#15803D">▲ ₹1.92 L</p></div><div style="border-left:2px solid #E1DAD4;padding-left:18px"><p style="font-size:22px;color:#5d5653">Insurance</p><p class="n" data-n data-at=".15" style="font-size:38px;font-weight:700;letter-spacing:-.04em">₹3.82 L</p><p class="up" style="--d:.95s;font-size:21px;font-weight:600;color:#15803D">▲ ₹3.19 L</p></div></div></div>`),
    'part-portfolio': small('#4F5F47', 'Portfolio X-Ray', 'See inside any fund portfolio', `<div class="c"><div class="a" style="left:18px;top:16px"><svg width="184" height="104" viewBox="0 0 184 104"><g fill="none" stroke-width="20"><path class="draw" pathLength="1" style="--t:.4s" d="M16 94A76 76 0 0 1 54 28" stroke="#3B9C64"/><path class="draw" pathLength="1" style="--t:.4s;--d:.2s" d="M57 26A76 76 0 0 1 127 26" stroke="#E0AE3A"/><path class="draw" pathLength="1" style="--t:.4s;--d:.4s" d="M130 28A76 76 0 0 1 168 94" stroke="#CF4238"/></g><path style="transform-origin:92px 94px;animation:needle 1.3s cubic-bezier(.77,0,.175,1) .25s both" d="M92 94L124 47" stroke="#1A1818" stroke-width="6" stroke-linecap="round"/><circle cx="92" cy="94" r="9" fill="#1A1818"/></svg></div><div class="a" style="left:212px;top:14px"><p style="font-size:22px;color:#5d5653">Risk score</p><p class="n" data-n data-at=".3" style="font-size:50px;line-height:1.1;font-weight:700;letter-spacing:-.04em">6.8</p><p class="up" style="--d:1s;font-size:21px;letter-spacing:-.02em;font-weight:600">Equity 90.8%</p></div></div>`),
    'part-goals': small('#A4552C', 'Goal Planner', 'From a dream to a monthly number', `<svg class="a" style="left:0;top:110px" width="480" height="160"><path class="draw" pathLength="1" style="--t:1.5s" d="M0 148C60 146 70 116 120 112S190 104 226 84S300 62 330 40S420 22 480 -14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>${stop(26, 202, '✈️', .4)}${stop(122, 190, '🚗', .6)}${stop(218, 160, '🏠', .78)}${stop(314, 126, '🎓', .95)}`),
    'part-allocation': small('#533A48', 'Wealth Allocation', 'All they own, in one picture', `<div class="c"><svg class="a" style="left:22px;top:11px" width="126" height="126" viewBox="0 0 160 160">${ring(70, '#4338CA', .79, 0)}${ring(53, '#D9820F', .63, .15)}${ring(36, '#0E9BB8', .52, .28)}${ring(19, '#159447', .4, .4)}</svg><div class="a" style="left:180px;top:10px;font-size:24px;line-height:32px;font-weight:600">${key('#4338CA', 'Equity', .25)}${key('#D9820F', 'Real estate', .42)}${key('#0E9BB8', 'Debt', .56)}${key('#159447', 'Gold', .68)}</div></div>`),
    'part-funds': small('#533A48', 'Mutual Fund Screener', 'Every scheme, rated', `<div class="c" style="padding:11px 16px">${rated('#D5F2DF', '#136B36', 'Top', 'Northstar Large Cap', .05)}${rated('#FBE7BE', '#7A4B00', 'Neutral', 'Meridian Flexi Cap', .3)}${rated('#FBD9D9', '#A01F2C', 'Below', 'Bluepeak Mid Cap', .5)}</div>`),
    'part-calculators': small('#22304A', 'Planning Toolkit', '12 calculators for client goals', `<div class="c"><p style="font-size:23px;color:#5d5653">₹10,000 a month, 15 years</p><p class="n" data-n data-for="1.4" style="font-size:53px;line-height:1.15;font-weight:700;letter-spacing:-.04em;color:#1D4FC4">₹50,45,760</p><svg class="a wipe" style="--t:1.4s;left:0;top:88px" width="432" height="82"><path d="M0 60C150 56 280 44 432 4V82H0Z" fill="#1D4FC4" fill-opacity=".16"/><path d="M0 60C150 56 280 44 432 4" fill="none" stroke="#1D4FC4" stroke-width="5"/></svg></div>`),
    'part-whatsapp': small('#4F5F47', 'Smart Connect', 'WhatsApp, on autopilot', `<div class="c" style="background:#EFE7DC;padding:14px"><div style="width:max-content;background:#D3F8C6;border-radius:4px 14px 14px 14px;padding:10px 14px;font-size:24px;letter-spacing:-.02em;white-space:nowrap;transform-origin:0 100%;animation:send .5s ${OUT} .1s both">Your policy is due on 5 January <svg style="display:inline;vertical-align:-3px" width="28" height="20" viewBox="0 0 28 20" fill="none" stroke="#1D9BD8" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path class="draw" pathLength="1" style="--d:.55s;--t:.3s" d="M2 11l5 5L18 4"/><path class="draw" pathLength="1" style="--d:.75s;--t:.3s" d="M12 14l2 2L25 4"/></svg></div><div style="width:max-content;margin:12px 0 0 0;background:#fff;border-radius:14px;padding:10px 14px;font-size:24px;letter-spacing:-.02em;transform-origin:0 100%;animation:send .5s ${OUT} 1.25s both">Thanks, please renew it 👍</div></div>`),
    'part-tasks': small('#A4552C', 'Task Tracker', 'Nothing forgotten, nothing late', `<div class="c" style="padding:11px 18px">${done('Collect KYC documents', .3)}${done('Follow up on the claim', .85)}<div class="r"><svg width="31" height="31" viewBox="0 0 24 24"><rect x="1.2" y="1.2" width="21.6" height="21.6" rx="5" fill="#fff" stroke="#B9B0AA" stroke-width="2.4"/></svg><b>Share the tax statement</b></div></div>`),
    'cover-smart-edu': [960, 480, '#533A48', `<h1 style="left:44px;top:40px;font-size:67px">Runs a whole school</h1><p class="s" style="left:46px;top:120px;font-size:36px;letter-spacing:-.02em;color:rgba(255,255,255,.88)">Attendance, marks, timetable and fees</p>
<div class="a" style="left:44px;right:44px;top:196px;display:flex;gap:16px">${fact('Students', '30', 1, .05)}${fact('Attendance', '88.8%', 1.25, .2)}${fact('At risk', '7', 1, .32, 'color:#C2362B')}</div>
<div class="a up" style="--d:.55s;left:44px;right:44px;top:360px;height:78px;border-radius:20px;overflow:hidden;background:#5046D8;display:flex;align-items:center;gap:18px;padding:0 24px;font-size:34px;font-weight:600;letter-spacing:-.02em"><i class="a" style="left:0;top:0;width:110px;height:100%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);transform:translateX(1050px);animation:gleam 1.1s cubic-bezier(.77,0,.175,1) 1s both"></i><svg width="42" height="42" viewBox="0 0 24 24" fill="#fff" style="animation:star 1.1s cubic-bezier(.77,0,.175,1) 1s both"><path d="M11 2l2.2 6.3L19.5 10.5l-6.300 2.200L11 19l-2.200-6.300L2.5 10.5l6.300-2.200zM19 15l1 2.800 2.800 1-2.800 1-1 2.800-1-2.800-2.800-1 2.800-1z"/></svg>An AI assistant for every role</div>`],
    'cover-ascend-ai': [960, 480, '#A4552C', `<h1 style="left:44px;top:38px;font-size:63px;line-height:1.03">Hit your goals, with an AI<br>that holds you to account</h1>
<div class="a" style="left:44px;right:44px;top:196px;height:320px;border-radius:26px 26px 0 0;background:#0A0D1A"><svg class="a" style="left:34px;top:34px" width="216" height="216" viewBox="0 0 160 160"><circle cx="80" cy="80" r="68" fill="none" stroke="#7C74FF" stroke-opacity=".16" stroke-width="15"/><circle class="draw" style="--len:277.7;--t:1.3s;stroke-dasharray:277.7 999;animation-timing-function:cubic-bezier(.165,.84,.44,1)" cx="80" cy="80" r="68" fill="none" stroke="#7C74FF" stroke-width="15" stroke-linecap="round" transform="rotate(-90 80 80)"/><text class="n" data-n data-for="1.3" x="80" y="93" text-anchor="middle" font-weight="700" font-size="42" letter-spacing="-2" fill="#fff">65%</text></svg>
<div class="a" style="left:290px;right:30px;top:34px"><p style="font-size:30px;font-weight:600;color:#A9A3FF;letter-spacing:-.01em">AI Summary</p><p style="margin-top:8px;font-size:37px;line-height:1.24;letter-spacing:-.025em;font-weight:600">${'Trim the list. Pick the 3 tasks that truly move the needle today.'.split(' ').map((w, i) => `<span style="animation:wake .3s ease ${(.4 + i * .075).toFixed(2)}s both;--n:${i}">${w}</span>`).join(' ')}</p><p class="up" style="--d:1.45s;margin-top:18px;font-size:31px;letter-spacing:-.02em;color:#F2B63C;font-weight:600"><i style="display:inline-block;width:13px;height:13px;margin-right:11px;vertical-align:3px;border-radius:50%;background:currentColor"></i>Burnout risk: moderate</p></div></div>`],
  };

  // numbers count up to what they say, and typed text types itself; both always end on the exact words of the drawing
  const run = (el, go) => {
    const full = el.full ??= el.textContent, type = 'type' in el.dataset, at = (el.dataset.at || 0) * 1000, long = (el.dataset.for || .9) * 1000;
    const [, a, num, z] = full.match(/^(\D*)([\d,.]+)(.*)$/s) || [, '', '0', ''], to = +num.replace(/,/g, ''), dec = (num.split('.')[1] || '').length;
    const at01 = k => type ? full.slice(0, Math.round(full.length * k))
      : a + (to * (1 - (1 - k) ** 4)).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + z;
    const t0 = performance.now() + at, mine = go.id;
    el.textContent = at01(0);
    const step = t => {
      if (go.id !== mine) return;
      const k = Math.max(0, Math.min(1, (t - t0) / long));
      el.textContent = k === 1 ? full : at01(k);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const make = (box, name) => {
    const [w, h, bg, html] = COVERS[name], host = document.createElement('div'), root = host.attachShadow({ mode: 'open' }), go = { id: 0 };
    host.className = 'live'; host.setAttribute('aria-hidden', 'true');
    root.innerHTML = `<style>${CSS}</style><div class="stage" style="width:${w}px;height:${h}px;background:${bg}">${html}</div>`;
    const stage = root.lastElementChild, moving = root.querySelectorAll('[data-n],[data-type]');
    moving.forEach(el => { el.full = el.textContent; if ('type' in el.dataset) el.textContent = ''; else run(el, go), go.id++; });
    const fit = () => { const W = box.clientWidth, H = box.clientHeight, s = Math.max(W / w, H / h); stage.style.transform = `translate(${(W - w * s) / 2}px,${(H - h * s) * .42}px) scale(${s})`; };
    box.append(host); fit(); new ResizeObserver(fit).observe(box);
    let busy = 0;
    const play = () => {
      if (busy) return;
      busy = setTimeout(() => { busy = 0; }, name === 'cover-xenio' ? 4100 : name === 'cover-crm' ? 3900 : 2100);
      go.id++;
      if ('go' in host.dataset) root.getAnimations().forEach(a => { a.currentTime = 0; a.play(); });
      else host.dataset.go = '';
      moving.forEach(el => run(el, go));
    };
    return { host, play };
  };

  // made just before it is reached; plays when it is properly in view, again each time it comes back, and under a mouse
  const all = [...document.querySelectorAll('[data-cover]')].map(box => ({ box, wait: 0, live: null, seen: false }));
  const of = new Map(all.map(c => [c.box, c]));
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    const c = of.get(e.target); c.live = make(c.box, c.box.dataset.cover);
    view.observe(c.box);
  }), { rootMargin: '500px 500px' });
  let last = 0;
  const view = new IntersectionObserver(es => es.forEach(e => {
    const c = of.get(e.target);
    clearTimeout(c.wait);
    if (e.intersectionRatio < .4) { if (!e.isIntersecting) c.seen = false; return; }
    if (c.seen) return;
    c.seen = true;
    // several at once go off as a wave, not as one block
    const now = performance.now(), at = last = Math.max(now + (+c.box.dataset.wait || 0), last + 85);
    c.box.dataset.wait = 0;
    c.wait = setTimeout(c.live.play, at - now);
  }), { threshold: [0, .4] });
  all.forEach(c => {
    near.observe(c.box);
    c.box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && c.live && !c.box.classList.contains('on')) c.live.play(); });
  });
})();
