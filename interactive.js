/* =====================================================
   interactive.js —— 新增互动层(完全独立,不修改原有 JS)
   ===================================================== */
(function () {
    'use strict';

    /* ================= 可自由修改的内容配置 ================= */
    const CONFIG = {
        // 星际来信正文(\n 为换行)
        letter:
            '亲爱的宝宝:\n\n' +
            '在无数个宇宙里,我选择了这一个;\n' +
            '在无数个人群里,我遇见了你。\n\n' +
            '谢谢你把平凡的日子过成了星光,\n' +
            '也谢谢你一直在我的宇宙中心发光。\n\n' +
            '往后的每一天,我都想牵着你的手,\n' +
            '把这封信,一直写下去。',
        letterSign: '— 永远爱你的我',
        // 点击太阳时随机出现的话
        sunNotes: [
            '你就是我宇宙里唯一的恒星 ☀️',
            '今天也要记得:我超级喜欢你 💗',
            '想你这件事,比光速还快 ✨',
            '有你在的地方,就是我的家 🏡',
            '被你偏爱,是我的宇宙级幸运 🌌'
        ],
        // 美食轮盘
        dinners: ['🍲 火锅', '🍢 烧烤', '🍣 寿司', '🍜 日式拉面', '🍕 披萨', '🍗 韩式炸鸡', '🥩 烤肉', '🥟 饺子', '🍛 咖喱饭', '🧋 奶茶配小蛋糕', '👨‍🍳 我亲自下厨'],
        // 每日爱的签
        fortunes: [
            { lv: '大吉', t: '今天的你,被全宇宙偏爱着。' },
            { lv: '大吉', t: '想要的拥抱,会在转角准时出现。' },
            { lv: '中吉', t: '今天适合撒娇,不管提什么要求都会被答应。' },
            { lv: '中吉', t: '你笑起来的时候,星星会悄悄多亮一颗。' },
            { lv: '小吉', t: '一杯热饮,会让今天变得刚刚好。' },
            { lv: '小吉', t: '有人正在偷偷想你,猜猜是谁?' },
            { lv: '心动吉', t: '今天会有一个让你心跳加速的小惊喜。' },
            { lv: '爱满吉', t: '爱你这件事,今天又比昨天多了一点。' }
        ],
        luckyColors: ['星空紫', '日落橙', '奶油白', '樱花粉', '薄荷绿', '海盐蓝'],
        luckyThings: ['一个拥抱', '一顿好吃的', '一首情歌', '一张合照', '一条晚安消息', '一次牵手'],
        // 里程碑(天)
        milestones: [100, 200, 300, 365, 520, 666, 730, 1000, 1314, 1500, 2000, 3000]
    };

    /* ================= 工具函数 ================= */
    const $ = (s, r) => (r || document).querySelector(s);
    const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
    const rand = (a, b) => Math.random() * (b - a) + a;
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const store = {
        get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
        set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 忽略 */ } }
    };
    function h(tag, cls, html) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (html != null) e.innerHTML = html;
        return e;
    }
    const pad = n => String(n).padStart(2, '0');
    const fmtDate = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const DAY = 86400000;

    /* ================= 1. 特效画布:光标拖尾 + 点击爱心爆裂 ================= */
    const fx = h('canvas'); fx.id = 'mx-fx';
    document.body.appendChild(fx);
    const fctx = fx.getContext('2d');
    let FW, FH, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function fxResize() {
        FW = window.innerWidth; FH = window.innerHeight;
        fx.width = FW * dpr; fx.height = FH * dpr;
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fxResize();
    window.addEventListener('resize', fxResize);

    const parts = [];
    let fxRunning = false, fxLast = 0;
    function spawn(p) {
        parts.push(p);
        if (!fxRunning) { fxRunning = true; fxLast = performance.now(); requestAnimationFrame(fxTick); }
    }
    function fxTick(t) {
        const dt = Math.min(32, t - fxLast) / 16.67; fxLast = t;
        fctx.clearRect(0, 0, FW, FH);
        for (let i = parts.length - 1; i >= 0; i--) {
            const p = parts[i];
            p.life -= dt;
            if (p.life <= 0) { parts.splice(i, 1); continue; }
            p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            fctx.globalAlpha = Math.max(0, p.life / p.max);
            if (p.ch) {
                fctx.save();
                fctx.translate(p.x, p.y); fctx.rotate(p.rot);
                fctx.font = p.size + 'px serif'; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
                fctx.fillStyle = p.color; fctx.fillText(p.ch, 0, 0);
                fctx.restore();
            } else {
                fctx.beginPath(); fctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                fctx.fillStyle = p.color; fctx.fill();
            }
        }
        fctx.globalAlpha = 1;
        if (parts.length) requestAnimationFrame(fxTick);
        else { fxRunning = false; fctx.clearRect(0, 0, FW, FH); }
    }
    const GLYPHS = ['❤', '♥', '✦', '✧', '★'];
    const COLORS = ['#ff6fae', '#ff9ad5', '#c471ed', '#f9d423', '#ffffff'];
    function burst(x, y, n) {
        if (reduceMotion) return;
        n = n || 18;
        for (let i = 0; i < n; i++) {
            const a = rand(0, Math.PI * 2), s = rand(1.5, 6);
            spawn({
                x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, g: 0.09,
                life: rand(40, 70), max: 70, size: rand(12, 24), ch: pick(GLYPHS), color: pick(COLORS),
                rot: rand(0, 6), vr: rand(-.1, .1)
            });
        }
    }
    let lastTrail = 0;
    window.addEventListener('pointermove', e => {
        if (reduceMotion || e.pointerType !== 'mouse') return;
        const now = performance.now();
        if (now - lastTrail < 35) return;
        lastTrail = now;
        spawn({
            x: e.clientX, y: e.clientY, vx: rand(-.3, .3), vy: rand(.2, .8), g: 0.01,
            life: 32, max: 32, size: rand(1.5, 3.5), color: Math.random() > .5 ? '#c471ed' : '#ffffff', rot: 0, vr: 0
        });
    });
    document.addEventListener('click', e => {
        if (e.target.closest('.mx-no-burst')) return;
        burst(e.clientX, e.clientY, 12);
    });
    // 爱心雨
    function heartRain(n) {
        if (reduceMotion) return;
        n = n || 45;
        for (let i = 0; i < n; i++) {
            const d = h('div', 'mx-rain', pick(['💗', '💖', '✨', '❤️', '🌟']));
            d.style.left = rand(0, 100) + 'vw';
            d.style.fontSize = rand(16, 34) + 'px';
            d.style.animationDuration = rand(2.5, 5) + 's';
            d.style.animationDelay = rand(0, 1.8) + 's';
            document.body.appendChild(d);
            setTimeout(() => d.remove(), 8000);
        }
    }

    /* ================= 2. Toast ================= */
    const toastEl = h('div'); toastEl.id = 'mx-toast';
    document.body.appendChild(toastEl);
    let toastTimer;
    function toast(msg) {
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
    }

    /* ================= 3. 滚动进度条 / 回到顶部 / 浮现动画 ================= */
    const bar = h('div'); bar.id = 'mx-progress';
    document.body.appendChild(bar);
    const fabs = h('div', 'mx-fab-group');
    const topBtn = h('button', 'mx-fab mx-no-burst', '↑'); topBtn.id = 'mx-top'; topBtn.title = '回到顶部';
    const musicBtn = h('button', 'mx-fab mx-no-burst', '<span>♫</span>'); musicBtn.id = 'mx-music'; musicBtn.title = '星空氛围音乐';
    fabs.append(topBtn, musicBtn);
    document.body.appendChild(fabs);
    function onScroll() {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
        topBtn.classList.toggle('show', window.scrollY > 600);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    /* ================= 4. 氛围音乐(Web Audio 合成,无需音频文件) ================= */
    const music = { ctx: null, master: null, timer: null, on: false, step: 0 };
    const CHORDS = [
        [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 261.63, 329.63], [196, 246.94, 293.66]
    ];
    const BELLS = [523.25, 587.33, 659.25, 783.99, 880, 987.77];
    function tone(freq, when, dur, vol, type) {
        const c = music.ctx, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = freq;
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(vol, when + dur * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        o.connect(g); g.connect(music.master);
        o.start(when); o.stop(when + dur + .1);
    }
    function playBar() {
        const c = music.ctx, now = c.currentTime, chord = CHORDS[music.step % CHORDS.length];
        chord.forEach(f => tone(f, now, 4.6, 0.07, 'sine'));
        tone(chord[0] / 2, now, 4.6, 0.09, 'triangle');
        for (let i = 0; i < 3; i++) {
            if (Math.random() > .25) tone(pick(BELLS), now + i * 1.2 + rand(0, .4), 2.4, 0.045, 'sine');
        }
        music.step++;
    }
    function toggleMusic() {
        if (!music.on) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) { toast('当前浏览器不支持音频'); return; }
            if (!music.ctx) {
                music.ctx = new AC();
                music.master = music.ctx.createGain();
                music.master.connect(music.ctx.destination);
            }
            music.ctx.resume();
            music.master.gain.cancelScheduledValues(music.ctx.currentTime);
            music.master.gain.setTargetAtTime(1, music.ctx.currentTime, .6);
            playBar(); music.timer = setInterval(playBar, 4000);
            music.on = true; musicBtn.classList.add('is-on'); toast('🎵 星空氛围音乐已开启');
        } else {
            clearInterval(music.timer);
            music.master.gain.setTargetAtTime(0, music.ctx.currentTime, .4);
            music.on = false; musicBtn.classList.remove('is-on'); toast('音乐已关闭');
        }
    }
    musicBtn.addEventListener('click', toggleMusic);

    /* ================= 5. 倒计时增强:天数 / 里程碑 / 下一个纪念日 ================= */
    function initLoveInfo() {
        const card = $('#countdown .glass-card');
        if (!card || typeof startDate === 'undefined') return;
        const wrap = h('div', 'mx-love-info');
        const line = h('div', 'mx-love-line');
        const chips = h('div', 'mx-chips');
        const hint = h('div', 'mx-hint', '点击徽章,查看里程碑的日期');
        hint.style.marginTop = '.8rem';
        wrap.append(line, chips, hint);
        card.appendChild(wrap);

        const chipEls = CONFIG.milestones.map(m => {
            const c = h('button', 'mx-chip mx-no-burst', m + ' 天');
            c.addEventListener('click', e => {
                const d = new Date(startDate + m * DAY);
                const reached = Date.now() >= d.getTime();
                toast(reached ? '🎉 第 ' + m + ' 天 · ' + fmtDate(d) + ' 已抵达' : '⏳ 第 ' + m + ' 天 · 将在 ' + fmtDate(d) + ' 抵达');
                if (reached) burst(e.clientX, e.clientY, 26);
            });
            chips.appendChild(c);
            return c;
        });

        function update() {
            const dist = Date.now() - startDate;
            if (dist < 0) {
                line.innerHTML = '距离故事开始还有 <b>' + Math.ceil(-dist / DAY) + '</b> 天';
                chipEls.forEach(c => c.classList.remove('on'));
                return;
            }
            const days = Math.floor(dist / DAY);
            const next = CONFIG.milestones.find(m => m > days);
            let txt = '我们已经相爱 <b>' + days + '</b> 天';
            if (next) txt += ' · 距离「' + next + ' 天」还有 <b>' + (next - days) + '</b> 天';
            line.innerHTML = txt;
            CONFIG.milestones.forEach((m, i) => chipEls[i].classList.toggle('on', days >= m));
        }
        update(); setInterval(update, 60000);

        // 双击标题:爱心雨彩蛋
        const title = $('#countdown h1');
        if (title) {
            title.style.cursor = 'pointer';
            title.addEventListener('dblclick', () => { heartRain(); toast('💗 双击彩蛋:爱心雨来啦'); });
        }
    }

    /* ================= 6. 相册:点击放大 + 点赞 + 键盘切换 ================= */
    function initLightbox() {
        const items = $$('.flip-container');
        if (!items.length) return;
        const sub = $('#gallery .text-center p');
        if (sub) sub.insertAdjacentHTML('afterend', '<p class="mx-hint" style="margin-top:.6rem">💡 点击照片可放大 · 在大图里可以为它点赞</p>');

        const lb = h('div'); lb.id = 'mx-lightbox';
        lb.innerHTML =
            '<button class="mx-lb-btn mx-no-burst" id="mx-lb-close">&times;</button>' +
            '<div class="mx-lb-inner mx-no-burst"><img id="mx-lb-img" alt="">' +
            '<div class="mx-lb-cap"><h3 id="mx-lb-title"></h3><p id="mx-lb-text"></p></div>' +
            '<div class="mx-lb-bar"><button class="mx-lb-btn" id="mx-lb-prev">‹</button>' +
            '<button class="mx-lb-btn" id="mx-lb-like">♥</button>' +
            '<button class="mx-lb-btn" id="mx-lb-next">›</button></div>' +
            '<p class="mx-hint" id="mx-lb-count" style="margin-top:.8rem"></p></div>';
        document.body.appendChild(lb);

        const data = items.map(it => {
            const img = $('img', it);
            return {
                src: img ? img.getAttribute('src') : '',
                alt: img ? img.alt : '',
                title: ($('.flip-back h3', it) || {}).textContent || '',
                text: ($('.flip-back p', it) || {}).textContent || ''
            };
        });
        let cur = 0, likes = store.get('mx_likes', {});
        function render() {
            const d = data[cur];
            $('#mx-lb-img').src = d.src; $('#mx-lb-img').alt = d.alt;
            $('#mx-lb-title').textContent = d.title; $('#mx-lb-text').textContent = d.text;
            $('#mx-lb-like').classList.toggle('liked', !!likes[d.src]);
            $('#mx-lb-count').textContent = (cur + 1) + ' / ' + data.length + (likes[d.src] ? ' · 已收藏进心里 💗' : '');
        }
        function open(i) { cur = i; render(); lb.classList.add('active'); }
        function close() { lb.classList.remove('active'); }
        function go(dn) { cur = (cur + dn + data.length) % data.length; render(); }
        items.forEach((it, i) => { it.style.cursor = 'pointer'; it.addEventListener('click', () => open(i)); });
        lb.addEventListener('click', e => { if (e.target === lb) close(); });
        $('#mx-lb-close').addEventListener('click', close);
        $('#mx-lb-prev').addEventListener('click', e => { e.stopPropagation(); go(-1); });
        $('#mx-lb-next').addEventListener('click', e => { e.stopPropagation(); go(1); });
        $('#mx-lb-like').addEventListener('click', e => {
            const d = data[cur];
            likes[d.src] = !likes[d.src]; store.set('mx_likes', likes); render();
            if (likes[d.src]) { burst(e.clientX, e.clientY, 28); toast('💗 已为这张照片点赞'); }
        });
        document.addEventListener('keydown', e => {
            if (!lb.classList.contains('active')) return;
            if (e.key === 'Escape') close();
            if (e.key === 'ArrowLeft') go(-1);
            if (e.key === 'ArrowRight') go(1);
        });
        // 触摸滑动切换
        let sx = null;
        lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        lb.addEventListener('touchend', e => {
            if (sx == null) return;
            const dx = e.changedTouches[0].clientX - sx;
            if (Math.abs(dx) > 50) go(dx > 0 ? -1 : 1);
            sx = null;
        });
    }

    /* ================= 7. 星系:点击太阳 + 新增「悄悄话」行星 ================= */
    function initUniverse() {
        const sys = $('#solar-system');
        if (!sys) return;
        const sun = $('.sun', sys);
        if (sun) {
            sun.addEventListener('click', e => {
                sun.classList.remove('mx-pulse'); void sun.offsetWidth; sun.classList.add('mx-pulse');
                burst(e.clientX, e.clientY, 34);
                toast(pick(CONFIG.sunNotes));
            });
        }
        const box = $('#universe-container');
        if (box) box.insertAdjacentHTML('afterend',
            '<p class="mx-hint mx-universe-hint">💡 试试点击中央的太阳 · 还有一颗粉色的小行星藏着今日的签</p>');

        // 新行星轨道
        const orbit = h('div', 'orbit',
            '<div class="planet" style="width:28px;height:28px;margin-left:-14px;margin-top:-14px;">' +
            '<div class="planet-inner" style="background:linear-gradient(135deg,#ff9a9e,#fad0c4);position:relative;">' +
            '<span class="planet-label">悄悄话</span></div></div>');
        orbit.style.cssText = 'width:370px;height:370px;margin-top:-185px;margin-left:-185px;animation:spin 42s linear infinite reverse;';
        sys.appendChild(orbit);
        $('.planet', orbit).addEventListener('click', () => openModal('fortune'));

        // 与原逻辑一致:让新行星始终正对屏幕
        const inner = $('.planet-inner', orbit);
        (function fix() {
            const tr = getComputedStyle(orbit).transform;
            let ang = 0;
            if (tr && tr !== 'none') {
                const v = tr.split('(')[1].split(')')[0].split(',');
                ang = Math.round(Math.atan2(parseFloat(v[1]), parseFloat(v[0])) * 180 / Math.PI);
            }
            inner.style.transform = 'rotateZ(' + (-ang) + 'deg) rotateX(-75deg)';
            requestAnimationFrame(fix);
        })();

        // 注册新行星的弹窗内容(复用原有 modalData / openModal)
        if (typeof modalData !== 'undefined') {
            modalData.fortune = {
                title: '悄悄话 · 今日爱的签',
                content:
                    '<div class="text-center mx-fortune">' +
                    '<div class="mx-tube" id="mx-tube">🎋</div>' +
                    '<p class="mx-hint" style="margin:.6rem 0 1rem">闭上眼睛,想着我,然后摇一摇签筒</p>' +
                    '<button class="btn-glow mx-btn mx-no-burst" data-mx="draw">抽一支签</button>' +
                    '<div class="mx-fort-out"></div></div>'
            };
        }
    }

    /* ================= 8. 弹窗内互动:美食轮盘 / 愿望清单 / 抽签 ================= */
    function todayKey() { return 'mx_fortune_' + fmtDate(new Date()); }
    function fortuneHTML(f) {
        return '<div class="mx-fort-card"><div class="mx-fort-lv">' + f.lv + '</div>' +
            '<div class="mx-fort-txt">' + f.t + '</div>' +
            '<div class="mx-fort-lucky">幸运色:' + f.color + ' · 幸运事:' + f.thing + '</div></div>';
    }
    function drawFortune(body, btn) {
        const out = $('.mx-fort-out', body), tube = $('#mx-tube', body);
        const saved = store.get(todayKey(), null);
        if (saved) { out.innerHTML = fortuneHTML(saved); toast('今天已经抽过啦,明天再来吧 🌙'); return; }
        btn.disabled = true; tube.classList.add('shake'); out.innerHTML = '';
        setTimeout(() => {
            tube.classList.remove('shake'); btn.disabled = false;
            const f = Object.assign({}, pick(CONFIG.fortunes), { color: pick(CONFIG.luckyColors), thing: pick(CONFIG.luckyThings) });
            store.set(todayKey(), f);
            out.innerHTML = fortuneHTML(f);
            const r = btn.getBoundingClientRect();
            burst(r.left + r.width / 2, r.top, 36);
            btn.textContent = '今日已签 ✓';
        }, 1200);
    }
    function rollDinner(body, btn) {
        let box = $('.mx-roll-box', body);
        if (!box) { box = h('div', 'mx-roll-box'); body.appendChild(box); }
        if (btn.dataset.busy) return;
        btn.dataset.busy = '1';
        let delay = 60, count = 0;
        const total = 22 + Math.floor(rand(0, 8));
        box.classList.remove('final'); box.classList.add('rolling');
        (function step() {
            box.textContent = pick(CONFIG.dinners);
            count++;
            if (count < total) { delay += 8; setTimeout(step, delay); }
            else {
                box.classList.remove('rolling'); void box.offsetWidth; box.classList.add('final');
                delete btn.dataset.busy;
                btn.textContent = '再抽一次';
                const r = box.getBoundingClientRect();
                burst(r.left + r.width / 2, r.top + r.height / 2, 30);
                toast('今晚就吃它!' + box.textContent);
            }
        })();
    }
    function enhanceWishes(body) {
        const ul = $('ul', body);
        if (!ul) return;
        ul.classList.add('mx-wish-list');
        const doneSet = store.get('mx_wish_done', {});
        const custom = store.get('mx_wish_custom', []);
        function mark(li, text) { li.classList.toggle('mx-done', !!doneSet[text]); }
        function refresh() {
            const lis = $$('li', ul), n = lis.filter(l => l.classList.contains('mx-done')).length;
            prog.textContent = '已实现 ' + n + ' / ' + lis.length + ' 个愿望' + (n === lis.length && lis.length ? ' 🎉 全部达成!' : '');
        }
        function bind(li, text, deletable, idx) {
            li.dataset.text = text; mark(li, text);
            li.addEventListener('click', e => {
                if (e.target.classList.contains('mx-del')) return;
                doneSet[text] = !doneSet[text]; store.set('mx_wish_done', doneSet); mark(li, text); refresh();
                if (doneSet[text]) { burst(e.clientX, e.clientY, 26); toast('✨ 愿望达成:' + text); }
            });
            if (deletable) {
                const x = h('span', 'mx-del', '✕'); x.title = '删除';
                x.addEventListener('click', () => {
                    custom.splice(custom.indexOf(text), 1); store.set('mx_wish_custom', custom);
                    li.remove(); refresh();
                });
                li.appendChild(x);
            }
        }
        const wrap = h('div', 'mx-enh');
        wrap.innerHTML = '<p class="mx-hint" style="margin-top:1rem">点击愿望,实现了就把它划掉 ★</p>' +
            '<div class="mx-wish-add"><input class="mx-input mx-no-burst" maxlength="30" placeholder="添加我们的新愿望…">' +
            '<button class="btn-glow mx-btn mx-no-burst">添加</button></div><div class="mx-progress-txt"></div>';
        body.appendChild(wrap);
        const prog = $('.mx-progress-txt', wrap), input = $('input', wrap);
        $$('li', ul).forEach(li => bind(li, li.textContent, false));
        custom.forEach(t => { const li = h('li'); li.textContent = t; ul.appendChild(li); bind(li, t, true); });
        function add() {
            const t = input.value.trim();
            if (!t) return;
            if (custom.indexOf(t) > -1) { toast('这个愿望已经在清单里啦'); return; }
            custom.push(t); store.set('mx_wish_custom', custom);
            const li = h('li'); li.textContent = t; ul.appendChild(li); bind(li, t, true);
            input.value = ''; refresh(); toast('🌠 新愿望已加入清单');
        }
        $('button', wrap).addEventListener('click', add);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
        refresh();
    }
    function initModalEnhance() {
        const body = $('#modal-body'), title = $('#modal-title');
        if (!body || !title) return;
        body.addEventListener('click', e => {
            const btn = e.target.closest('button');
            if (!btn) return;
            if (btn.dataset.mx === 'draw') drawFortune(body, btn);
            else if (/随机抽取|再抽一次/.test(btn.textContent)) rollDinner(body, btn);
        });
        new MutationObserver(() => {
            if (body.querySelector('.mx-enh')) return; // 已增强过
            const t = title.textContent;
            if (/未来/.test(t)) enhanceWishes(body);
            else if (/悄悄话/.test(t)) {
                const saved = store.get(todayKey(), null);
                if (saved) { $('.mx-fort-out', body).innerHTML = fortuneHTML(saved); $('[data-mx=draw]', body).textContent = '今日已签 ✓'; }
            }
        }).observe(body, { childList: true });
    }

    /* ================= 9. 新增板块(插在页脚之前) ================= */
    function buildSections() {
        const footer = $('footer');
        const html =
            /* 星际来信 */
            '<section id="mx-letter" class="mx-section mx-reveal">' +
            '<h2>星际来信</h2><p class="mx-sub">有一封信,穿越了光年,只写给你</p>' +
            '<div class="mx-env-wrap">' +
            '<div class="mx-env mx-no-burst" id="mx-env"><div class="mx-env-body"></div><div class="mx-env-flap"></div><div class="mx-env-seal">💌</div></div>' +
            '<p class="mx-hint" id="mx-env-hint">点击信封拆开</p>' +
            '<div class="mx-paper" id="mx-paper"><div class="mx-paper-text" id="mx-paper-text"></div>' +
            '<div class="mx-paper-sign" id="mx-paper-sign"></div>' +
            '<div class="mx-paper-actions"><button class="mx-btn ghost mx-no-burst" id="mx-reopen" style="color:#7A1C79;border-color:#7A1C79">重新拆开</button></div></div>' +
            '</div></section>' +
            /* 摘星游戏 */
            '<section id="mx-game" class="mx-section mx-reveal">' +
            '<h2>摘星小游戏</h2><p class="mx-sub">30 秒内点中 ⭐ +1、💖 +3,小心 ☄️ 陨石 −2</p>' +
            '<div class="glass-card mx-card mx-game-box mx-no-burst">' +
            '<div class="mx-hud"><span>SCORE <b id="mx-score">0</b></span><span>BEST <b id="mx-best">0</b></span><span>TIME <b id="mx-time">30</b></span></div>' +
            '<canvas id="mx-canvas" width="720" height="420"></canvas>' +
            '<div class="mx-game-overlay" id="mx-over"><h3 class="font-title" id="mx-over-t">准备好了吗?</h3>' +
            '<p class="mx-hint" id="mx-over-p" style="font-size:.9rem">用手指或鼠标,摘下夜空里的星星</p>' +
            '<button class="btn-glow mx-btn" id="mx-start">开始摘星</button></div>' +
            '</div></section>' +
            /* 星愿留言板 */
            '<section id="mx-wall" class="mx-section mx-reveal">' +
            '<h2>星愿留言板</h2><p class="mx-sub">写下一句悄悄话,它会变成夜空里的一颗星</p>' +
            '<div class="mx-wish-form"><input class="mx-input mx-no-burst" id="mx-wish-in" maxlength="80" placeholder="想对 TA 说的话…">' +
            '<button class="btn-glow mx-btn mx-no-burst" id="mx-wish-send">放飞星愿</button></div>' +
            '<div class="glass-card mx-card mx-sky mx-no-burst" id="mx-sky"></div>' +
            '<div class="glass-card mx-bubble mx-no-burst" id="mx-bubble"><span class="mx-hint">点击任意一颗星,查看它藏着的话</span></div>' +
            '</section>';
        const tmp = h('div', null, html);
        while (tmp.firstChild) footer.parentNode.insertBefore(tmp.firstChild, footer);

        // 导航栏追加链接(沿用原有样式)
        const nav = $('nav .hidden.md\\:flex') || $('nav div:nth-child(2)');
        if (nav) {
            [['#mx-letter', '星际来信'], ['#mx-game', '摘星游戏'], ['#mx-wall', '星愿留言']].forEach(l => {
                const a = h('a', 'hover:text-[#7A1C79] transition-colors', l[1]);
                a.href = l[0]; nav.appendChild(a);
            });
        }
        initLetter(); initGame(); initWall();
    }

    /* ---- 星际来信 ---- */
    function initLetter() {
        const env = $('#mx-env'), paper = $('#mx-paper'), text = $('#mx-paper-text'),
            sign = $('#mx-paper-sign'), hint = $('#mx-env-hint');
        let token = 0;
        function typeLetter() {
            const my = ++token; text.textContent = ''; text.classList.remove('done'); sign.textContent = '';
            const s = CONFIG.letter; let i = 0;
            (function next() {
                if (my !== token) return;
                if (i >= s.length) { text.classList.add('done'); sign.textContent = CONFIG.letterSign; return; }
                text.textContent += s[i];
                const ch = s[i++];
                setTimeout(next, /[,。;:!?\n]/.test(ch) ? 260 : 55);
            })();
        }
        text.addEventListener('click', () => { // 点击纸张:直接显示全文
            token++; text.textContent = CONFIG.letter; text.classList.add('done'); sign.textContent = CONFIG.letterSign;
        });
        env.addEventListener('click', e => {
            if (env.classList.contains('open')) return;
            env.classList.add('open'); hint.style.visibility = 'hidden';
            burst(e.clientX, e.clientY, 22);
            setTimeout(() => {
                env.classList.add('gone');
                setTimeout(() => {
                    env.style.display = 'none';
                    paper.classList.add('show');
                    requestAnimationFrame(() => requestAnimationFrame(() => paper.classList.add('in')));
                    typeLetter();
                }, 600);
            }, 900);
        });
        $('#mx-reopen').addEventListener('click', () => {
            token++; paper.classList.remove('in', 'show');
            env.style.display = ''; env.classList.remove('open', 'gone'); hint.style.visibility = 'visible';
        });
    }

    /* ---- 摘星游戏 ---- */
    function initGame() {
        const cv = $('#mx-canvas'), g = cv.getContext('2d'), CW = cv.width, CH = cv.height;
        const over = $('#mx-over'), startBtn = $('#mx-start');
        const elScore = $('#mx-score'), elTime = $('#mx-time'), elBest = $('#mx-best');
        let best = store.get('mx_best', 0); elBest.textContent = best;
        let items = [], floaters = [], score = 0, left = 30, running = false, last = 0, spawnT = 0, elapsed = 0;
        const TYPES = { star: { ch: '⭐', pts: 1, r: 26 }, heart: { ch: '💖', pts: 3, r: 28 }, meteor: { ch: '☄️', pts: -2, r: 30 } };

        function spawnItem() {
            const r = Math.random(), type = r < .62 ? 'star' : r < .82 ? 'heart' : 'meteor';
            items.push({ type: type, x: rand(40, CW - 40), y: -40, vy: rand(90, 160) + elapsed * 3.5, rot: rand(0, 6), vr: rand(-1.5, 1.5) });
        }
        function draw() {
            g.clearRect(0, 0, CW, CH);
            g.textAlign = 'center'; g.textBaseline = 'middle';
            items.forEach(it => {
                g.save(); g.translate(it.x, it.y); g.rotate(it.rot);
                g.font = '44px serif'; g.fillText(TYPES[it.type].ch, 0, 0); g.restore();
            });
            floaters.forEach(f => {
                g.globalAlpha = Math.max(0, f.life); g.fillStyle = f.color; g.font = 'bold 26px Inter, sans-serif';
                g.fillText(f.txt, f.x, f.y); g.globalAlpha = 1;
            });
        }
        function loop(t) {
            if (!running) return;
            const dt = Math.min(.05, (t - last) / 1000); last = t;
            elapsed += dt; left -= dt; spawnT -= dt;
            if (spawnT <= 0) { spawnItem(); spawnT = Math.max(.28, .75 - elapsed * .015); }
            items.forEach(it => { it.y += it.vy * dt; it.rot += it.vr * dt; });
            items = items.filter(it => it.y < CH + 50);
            floaters.forEach(f => { f.y -= 40 * dt; f.life -= dt * 1.4; });
            floaters = floaters.filter(f => f.life > 0);
            elTime.textContent = Math.max(0, Math.ceil(left));
            draw();
            if (left <= 0) return finish();
            requestAnimationFrame(loop);
        }
        function start() {
            items = []; floaters = []; score = 0; left = 30; elapsed = 0; spawnT = 0;
            elScore.textContent = 0; elTime.textContent = 30;
            over.classList.add('hide'); running = true; last = performance.now();
            requestAnimationFrame(loop);
        }
        function finish() {
            running = false; draw();
            const isBest = score > best;
            if (isBest) { best = score; store.set('mx_best', best); elBest.textContent = best; }
            let msg = score >= 60 ? '你简直是摘星大师,整片银河都是你的!' : score >= 35 ? '太棒了,夜空因为你更亮了 ✨' : score >= 15 ? '不错哦,再来一次会更好!' : '星星们躲起来了,再试试吧~';
            $('#mx-over-t').textContent = '得分 ' + score + (isBest && score > 0 ? ' 🏆 新纪录' : '');
            $('#mx-over-p').textContent = msg;
            startBtn.textContent = '再玩一次';
            over.classList.remove('hide');
            if (score >= 35) heartRain(30);
        }
        cv.addEventListener('pointerdown', e => {
            if (!running) return;
            const rc = cv.getBoundingClientRect(), sx = CW / rc.width;
            const x = (e.clientX - rc.left) * sx, y = (e.clientY - rc.top) * sx;
            for (let i = items.length - 1; i >= 0; i--) {
                const it = items[i], T = TYPES[it.type];
                if (Math.hypot(it.x - x, it.y - y) <= T.r + 12) {
                    score = Math.max(0, score + T.pts); elScore.textContent = score;
                    floaters.push({ x: it.x, y: it.y, txt: (T.pts > 0 ? '+' : '') + T.pts, color: T.pts > 0 ? '#f9d423' : '#ff6b6b', life: 1 });
                    if (T.pts > 0) burst(e.clientX, e.clientY, it.type === 'heart' ? 14 : 8);
                    items.splice(i, 1);
                    break;
                }
            }
        });
        startBtn.addEventListener('click', start);
    }

    /* ---- 星愿留言板 ---- */
    function initWall() {
        const sky = $('#mx-sky'), bubble = $('#mx-bubble'), input = $('#mx-wish-in');
        let stars = store.get('mx_stars', []);
        let selected = null;
        function save() { store.set('mx_stars', stars); }
        function showBubble(s) {
            bubble.innerHTML = '';
            if (!s) { bubble.innerHTML = '<span class="mx-hint">点击任意一颗星,查看它藏着的话</span>'; return; }
            const left = h('div'); const p = h('span'); p.textContent = s.text;
            const small = h('small'); small.textContent = new Date(s.t).toLocaleString();
            left.append(p, small);
            const del = h('button', null, '收回这颗星');
            del.addEventListener('click', () => {
                stars = stars.filter(x => x.id !== s.id); save(); selected = null; render(); showBubble(null);
            });
            bubble.append(left, del);
        }
        function render(newId) {
            sky.innerHTML = '';
            if (!stars.length) { sky.innerHTML = '<div class="mx-sky-empty">夜空还空空的,放飞第一颗星愿吧 ✨</div>'; return; }
            stars.forEach(s => {
                const b = h('button', 'mx-star' + (selected === s.id ? ' sel' : ''), s.id % 3 === 0 ? '✦' : '★');
                b.style.left = s.x + '%'; b.style.top = s.y + '%';
                b.style.animationDelay = (s.id % 7) * .4 + 's, 0s';
                b.title = '点击查看';
                b.addEventListener('click', () => { selected = s.id; $$('.mx-star', sky).forEach(n => n.classList.remove('sel')); b.classList.add('sel'); showBubble(s); });
                sky.appendChild(b);
            });
        }
        function send() {
            const t = input.value.trim();
            if (!t) { toast('先写下一句想说的话吧'); return; }
            const s = { id: Date.now(), text: t, t: Date.now(), x: rand(8, 92), y: rand(12, 88) };
            stars.push(s); if (stars.length > 40) stars.shift();
            save(); input.value = ''; selected = s.id; render(); showBubble(s);
            const r = sky.getBoundingClientRect();
            burst(r.left + r.width * s.x / 100, r.top + r.height * s.y / 100, 24);
            toast('🌠 星愿已放飞,它会一直留在夜空里');
        }
        $('#mx-wish-send').addEventListener('click', send);
        input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
        render();
    }

    /* ================= 10. 流星(点击许愿)+ 滚动浮现 + 键盘彩蛋 ================= */
    function initShootingStars() {
        if (reduceMotion) return;
        (function schedule() {
            setTimeout(() => {
                if (!document.hidden) {
                    const s = h('div', 'mx-shooting mx-no-burst');
                    s.style.left = rand(45, 95) + 'vw'; s.style.top = rand(3, 40) + 'vh';
                    s.title = '点击许愿';
                    s.addEventListener('click', e => {
                        burst(e.clientX, e.clientY, 36);
                        toast(pick(['🌠 愿望已收到,宇宙会听见的', '🌠 许下的愿,一定会实现', '🌠 我也在偷偷许愿:和你永远']));
                        s.remove();
                    });
                    document.body.appendChild(s);
                    setTimeout(() => s.remove(), 2400);
                }
                schedule();
            }, rand(6000, 11000));
        })();
    }
    function initReveal() {
        if (!('IntersectionObserver' in window)) return;
        const targets = $$('#gallery > div:first-child, .flip-container, #universe > *, .mx-reveal');
        const io = new IntersectionObserver(es => {
            es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('mx-in'); io.unobserve(en.target); } });
        }, { threshold: .12 });
        targets.forEach((t, i) => {
            if (!t.classList.contains('mx-reveal')) {
                t.classList.add('mx-reveal');
                if (t.classList.contains('flip-container')) t.style.transitionDelay = (i % 3) * .12 + 's';
            }
            io.observe(t);
        });
    }
    function initKeyEgg() {
        let buf = '';
        window.addEventListener('keydown', e => {
            if (/input|textarea/i.test((e.target.tagName || ''))) return;
            buf = (buf + e.key.toLowerCase()).slice(-9);
            if (buf.endsWith('iloveyou') || buf.endsWith('love')) {
                heartRain(60); toast('💖 I Love You —— 彩蛋触发!'); buf = '';
            }
        });
    }

    /* ================= 启动 ================= */
    function boot() {
        initLoveInfo();
        initLightbox();
        initUniverse();
        initModalEnhance();
        buildSections();
        initShootingStars();
        initKeyEgg();
        initReveal();   // 必须放在最后,以便包含新增板块
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
