// ==UserScript==
// @name         Iwara 播放页优化（全屏+最高画质下载）
// @namespace    https://iwara.tv/
// @version      2.3
// @description  在 Iwara 视频页添加页面全屏按钮和最高画质下载按钮；下载文件自动命名为「作者 - 标题」，并显示可拖动的下载进度悬浮窗
// @match        https://www.iwara.tv/video/*
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      iwara.tv
// @connect      *.iwara.tv
// @icon         https://www.iwara.tv/logo.png
// @downloadURL https://update.greasyfork.org/scripts/555435/Iwara%20%E6%92%AD%E6%94%BE%E9%A1%B5%E4%BC%98%E5%8C%96%EF%BC%88%E5%85%A8%E5%B1%8F%2B%E6%9C%80%E9%AB%98%E7%94%BB%E8%B4%A8%E4%B8%8B%E8%BD%BD%EF%BC%89.user.js
// @updateURL https://update.greasyfork.org/scripts/555435/Iwara%20%E6%92%AD%E6%94%BE%E9%A1%B5%E4%BC%98%E5%8C%96%EF%BC%88%E5%85%A8%E5%B1%8F%2B%E6%9C%80%E9%AB%98%E7%94%BB%E8%B4%A8%E4%B8%8B%E8%BD%BD%EF%BC%89.meta.js
// ==/UserScript==

(function () {
    'use strict';

    // ============================================================
    // 通用工具
    // ============================================================

    function getVideoId() {
        const m = location.pathname.match(/^\/video\/([A-Za-z0-9]+)/);
        return m ? m[1] : null;
    }

    // Windows 非法字符替换为下划线；保留 emoji 与中日文
    function sanitizeFileName(s) {
        return String(s || '')
            .replace(/[\\/:*?"<>|]/g, '_')
            .replace(/[\u0000-\u001f\u007f]/g, '')
            .replace(/[\u200b-\u200f\u2060\ufeff]/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/[. ]+$/, '');
    }

    // 目标命名：作者 - 标题.ext
    function buildFileName(author, title, ext) {
        const suffix = '.' + (ext || 'mp4');
        const maxLen = 180;
        const a = sanitizeFileName(author) || 'unknown';
        let base = sanitizeFileName(a + ' - ' + String(title || ''));
        if (!base) base = a;
        if (base.length + suffix.length > maxLen) {
            const room = Math.max(10, maxLen - suffix.length - a.length - 3);
            base = sanitizeFileName(a + ' - ' + String(title || '').slice(0, room));
        }
        return base + suffix;
    }

    function pickBestQuality(list) {
        const rank = (f) => {
            const n = String(f.name || '').toLowerCase();
            if (n === 'source' || n === 'original') return 1e9;
            const m = n.match(/(\d{3,4})/);
            return m ? parseInt(m[1], 10) : 0;
        };
        const usable = list.filter((f) => f && f.src && (f.src.download || f.src.view));
        return usable.sort((a, b) => rank(b) - rank(a))[0] || null;
    }

    // 画质列表接口校验 X-Version 头：缺失时只返回 360 / preview 等低画质，
    // 带上后才会返回 540 / 720 / 1080 / Source 完整列表。
    const X_VERSION_SECRET = 'mSvL05GfEmeEmsEYfGCnVpEjYgTJraJN';

    async function buildFileListHeaders(fileUrl) {
        const u = new URL(fileUrl);
        const fileId = u.pathname.replace(/\/+$/, '').split('/').pop();
        const expires = u.searchParams.get('expires') || '';
        const digest = await crypto.subtle.digest(
            'SHA-1',
            new TextEncoder().encode(fileId + '_' + expires + '_' + X_VERSION_SECRET)
        );
        const hex = Array.from(new Uint8Array(digest))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
        return { 'X-Version': hex };
    }

    function resolveUrl(u) {
        if (!u) return null;
        return u.startsWith('//') ? 'https:' + u : u;
    }

    function extFromUrl(url) {
        const m = String(url || '').match(/filename=[^&]*?\.([a-z0-9]{2,5})(?:&|$)/i)
               || String(url || '').match(/\.([a-z0-9]{2,5})(?:\?|$)/i);
        return m ? m[1].toLowerCase() : 'mp4';
    }

    function fmtSize(n) {
        if (!n || n < 0) return '0 B';
        const u = ['B', 'KB', 'MB', 'GB'];
        let i = 0;
        while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
        return n.toFixed(i === 0 ? 0 : 1) + ' ' + u[i];
    }

    // ============================================================
    // 下载进度悬浮窗
    // ============================================================

    const PANEL_ID = 'iwara-dl-panel';
    const POS_KEY = 'iwara_dl_panel_pos';

    function ensurePanel() {
        let panel = document.getElementById(PANEL_ID);
        if (panel) return panel;

        panel = document.createElement('div');
        panel.id = PANEL_ID;
        panel.innerHTML = `
            <div class="iwara-dl-head">
                <span class="iwara-dl-title">Iwara 下载</span>
                <button class="iwara-dl-close" title="关闭">×</button>
            </div>
            <div class="iwara-dl-list"></div>
        `;
        document.body.appendChild(panel);

        if (!document.getElementById('iwara-dl-style')) {
            const style = document.createElement('style');
            style.id = 'iwara-dl-style';
            style.textContent = `
                #${PANEL_ID} {
                    position: fixed;
                    z-index: 2147483000;
                    width: 340px;
                    max-height: 60vh;
                    display: none;
                    flex-direction: column;
                    background: rgba(18,18,22,.96);
                    color: #e8e8ea;
                    border: 1px solid rgba(255,255,255,.12);
                    border-radius: 10px;
                    box-shadow: 0 10px 30px rgba(0,0,0,.5);
                    font: 12px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
                    overflow: hidden;
                    user-select: none;
                }
                #${PANEL_ID}.iwara-dl-open { display: flex; }
                #${PANEL_ID} .iwara-dl-head {
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 8px 10px; cursor: move;
                    background: rgba(255,255,255,.05);
                    border-bottom: 1px solid rgba(255,255,255,.08);
                }
                #${PANEL_ID} .iwara-dl-title { font-weight: 600; font-size: 12px; }
                #${PANEL_ID} .iwara-dl-close {
                    background: none; border: none; color: #aaa; font-size: 16px;
                    line-height: 1; cursor: pointer; padding: 0 2px;
                }
                #${PANEL_ID} .iwara-dl-close:hover { color: #fff; }
                #${PANEL_ID} .iwara-dl-list { overflow-y: auto; padding: 4px 10px 8px; }
                #${PANEL_ID} .iwara-dl-item { padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,.06); }
                #${PANEL_ID} .iwara-dl-item:last-child { border-bottom: none; }
                #${PANEL_ID} .iwara-dl-name {
                    font-size: 12px; margin-bottom: 4px; word-break: break-all;
                    display: flex; justify-content: space-between; gap: 8px;
                }
                #${PANEL_ID} .iwara-dl-fname { flex: 1 1 auto; }
                #${PANEL_ID} .iwara-dl-pct {
                    flex: none; color: #8ab4ff; font-variant-numeric: tabular-nums;
                }
                #${PANEL_ID} .iwara-dl-bar {
                    height: 5px; background: rgba(255,255,255,.1);
                    border-radius: 3px; overflow: hidden;
                }
                #${PANEL_ID} .iwara-dl-fill {
                    height: 100%; width: 0%;
                    background: linear-gradient(90deg,#4f8cff,#7c5cff);
                    transition: width .2s ease;
                }
                #${PANEL_ID} .iwara-dl-stats {
                    margin-top: 4px; color: #9a9aa2; font-size: 11px;
                    font-variant-numeric: tabular-nums;
                }
                #${PANEL_ID} .iwara-dl-item.is-done .iwara-dl-fill { background: #3ecf8e; }
                #${PANEL_ID} .iwara-dl-item.is-done .iwara-dl-pct { color: #3ecf8e; }
                #${PANEL_ID} .iwara-dl-item.is-error .iwara-dl-fill { background: #ff5c5c; }
                #${PANEL_ID} .iwara-dl-item.is-error .iwara-dl-pct { color: #ff5c5c; }
            `;
            document.head.appendChild(style);
        }

        // 恢复上次位置
        let pos = null;
        try { pos = GM_getValue(POS_KEY, null); } catch (e) { pos = null; }
        if (pos && typeof pos.left === 'number' && typeof pos.top === 'number') {
            panel.style.left = pos.left + 'px';
            panel.style.top = pos.top + 'px';
        } else {
            panel.style.right = '20px';
            panel.style.bottom = '20px';
        }

        makeDraggable(panel, panel.querySelector('.iwara-dl-head'));

        panel.querySelector('.iwara-dl-close').addEventListener('click', () => {
            panel.classList.remove('iwara-dl-open');
            panel.querySelector('.iwara-dl-list').innerHTML = '';
        });

        return panel;
    }

    function makeDraggable(panel, handle) {
        let dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;

        handle.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            const r = panel.getBoundingClientRect();
            dragging = true;
            sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
            panel.style.left = r.left + 'px';
            panel.style.top = r.top + 'px';
            panel.style.right = 'auto';
            panel.style.bottom = 'auto';
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            let left = ox + e.clientX - sx;
            let top = oy + e.clientY - sy;
            left = Math.max(0, Math.min(left, window.innerWidth - panel.offsetWidth));
            top = Math.max(0, Math.min(top, window.innerHeight - panel.offsetHeight));
            panel.style.left = left + 'px';
            panel.style.top = top + 'px';
        });

        window.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false;
            try {
                GM_setValue(POS_KEY, {
                    left: parseInt(panel.style.left, 10) || 0,
                    top: parseInt(panel.style.top, 10) || 0
                });
            } catch (e) { /* ignore */ }
        });

        window.addEventListener('resize', () => {
            if (!panel.style.left) return;
            let left = parseInt(panel.style.left, 10) || 0;
            let top = parseInt(panel.style.top, 10) || 0;
            left = Math.max(0, Math.min(left, window.innerWidth - panel.offsetWidth));
            top = Math.max(0, Math.min(top, window.innerHeight - panel.offsetHeight));
            panel.style.left = left + 'px';
            panel.style.top = top + 'px';
        });
    }

    function createTaskItem(panel, name) {
        const list = panel.querySelector('.iwara-dl-list');
        const item = document.createElement('div');
        item.className = 'iwara-dl-item';
        item.innerHTML = `
            <div class="iwara-dl-name">
                <span class="iwara-dl-fname"></span>
                <span class="iwara-dl-pct">0%</span>
            </div>
            <div class="iwara-dl-bar"><div class="iwara-dl-fill"></div></div>
            <div class="iwara-dl-stats">准备中…</div>
        `;
        item.querySelector('.iwara-dl-fname').textContent = name;
        list.appendChild(item);
        panel.classList.add('iwara-dl-open');
        return item;
    }

    function updateTaskItem(item, loaded, total, speed) {
        const pct = total > 0 ? Math.min(100, loaded / total * 100) : 0;
        item.querySelector('.iwara-dl-pct').textContent = total > 0 ? pct.toFixed(1) + '%' : fmtSize(loaded);
        item.querySelector('.iwara-dl-fill').style.width = (total > 0 ? pct : 0) + '%';
        item.querySelector('.iwara-dl-stats').textContent = total > 0
            ? fmtSize(loaded) + ' / ' + fmtSize(total) + ' · ' + fmtSize(speed) + '/s'
            : '已下载 ' + fmtSize(loaded) + ' · ' + fmtSize(speed) + '/s';
    }

    function finishTaskItem(item, size) {
        item.classList.add('is-done');
        item.querySelector('.iwara-dl-pct').textContent = '完成';
        item.querySelector('.iwara-dl-fill').style.width = '100%';
        item.querySelector('.iwara-dl-stats').textContent = '已保存 · ' + fmtSize(size);
    }

    function failTaskItem(item, msg) {
        item.classList.add('is-error');
        item.querySelector('.iwara-dl-pct').textContent = '失败';
        item.querySelector('.iwara-dl-stats').textContent = msg;
    }

    // ============================================================
    // 画质与命名信息获取
    // ============================================================

    // ============================================================
    // 登录态（媒体令牌）
    // ============================================================
    // 部分视频（敏感内容等）在未登录时视频信息接口直接返回 404，必须用登录态换取的
    // 媒体令牌才能读取。令牌由站点自身接口签发，有效期约 1 小时，过期后重新换取。

    let mediaTokenCache = { userToken: null, token: null, exp: 0 };

    function jwtExp(token) {
        try {
            const p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
            const json = JSON.parse(atob(p + '='.repeat((4 - p.length % 4) % 4)));
            return typeof json.exp === 'number' ? json.exp : 0;
        } catch (e) {
            return 0;
        }
    }

    async function getMediaToken() {
        let userToken = null;
        try { userToken = localStorage.getItem('token'); } catch (e) { userToken = null; }
        if (!userToken) return null;

        const now = Math.floor(Date.now() / 1000);
        const cached = mediaTokenCache;
        if (cached.userToken === userToken && cached.token && cached.exp - 60 > now) {
            return cached.token;
        }

        const res = await fetch('https://api.iwara.tv/user/token', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + userToken,
                'Content-Type': 'application/json',
                'X-Site': location.hostname
            },
            body: ''
        });
        if (!res.ok) return null;

        const data = await res.json().catch(() => null);
        const token = data && data.accessToken;
        if (!token) return null;

        mediaTokenCache = { userToken: userToken, token: token, exp: jwtExp(token) || (now + 3000) };
        return token;
    }

    async function getDownloadInfo() {
        const id = getVideoId();
        if (!id) throw new Error('无法识别当前视频 ID');

        const mediaToken = await getMediaToken();
        const authHeaders = mediaToken ? { 'Authorization': 'Bearer ' + mediaToken } : {};

        const metaRes = await fetch('https://api.iwara.tv/video/' + id, {
            credentials: 'include',
            headers: authHeaders
        });
        const meta = await metaRes.json().catch(() => null);

        if (!metaRes.ok) {
            const msg = meta && meta.message;
            if (msg === 'errors.privateVideo') {
                throw new Error('这是私享视频，当前账号没有观看权限');
            }
            if (msg === 'errors.notFound') {
                throw new Error('读取视频信息失败：视频可能已删除，或需要登录后才能访问');
            }
            throw new Error('读取视频信息失败（HTTP ' + metaRes.status + '）');
        }

        if (!meta.fileUrl) throw new Error('该视频没有可下载文件');

        const listRes = await fetch(meta.fileUrl, {
            credentials: 'include',
            headers: Object.assign(await buildFileListHeaders(meta.fileUrl), authHeaders)
        });
        if (!listRes.ok) throw new Error('获取画质列表失败（HTTP ' + listRes.status + '）');
        const list = await listRes.json();
        if (!Array.isArray(list) || list.length === 0) throw new Error('没有可用画质');

        const best = pickBestQuality(list);
        if (!best) throw new Error('没有可用画质');

        const bestSrc = best.src.download || best.src.view;
        const url = resolveUrl(bestSrc);
        if (!url) throw new Error('找不到下载地址');

        const author = (meta.user && (meta.user.name || meta.user.username)) || 'unknown';
        const title = meta.title || 'video';
        const ext = extFromUrl(bestSrc);

        return {
            url: url,
            name: buildFileName(author, title, ext),
            quality: best.name,
            author: author,
            title: title
        };
    }

    // ============================================================
    // 带进度的下载
    // ============================================================

    async function downloadWithProgress(info) {
        const panel = ensurePanel();
        const item = createTaskItem(panel, info.name);

        let received = 0;
        let total = 0;
        let lastTime = Date.now();
        let lastLoaded = 0;
        let speed = 0;

        try {
            // 注意：下载地址所在主机（*.iwara.tv/download）不支持带自定义头的预检，
            // 带上 Authorization 会让请求直接失败，所以文件下载只能匿名请求。
            const res = await fetch(info.url, { credentials: 'include' });
            if (!res.ok) throw new Error('HTTP ' + res.status);
            if (!res.body || typeof res.body.getReader !== 'function') {
                throw new Error('当前浏览器不支持流式下载');
            }

            total = parseInt(res.headers.get('content-length') || '0', 10) || 0;

            const reader = res.body.getReader();
            const chunks = [];
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                chunks.push(value);
                received += value.length;

                const now = Date.now();
                if (now - lastTime >= 250) {
                    speed = (received - lastLoaded) / ((now - lastTime) / 1000);
                    lastLoaded = received;
                    lastTime = now;
                    updateTaskItem(item, received, total, speed);
                }
            }

            updateTaskItem(item, received, total || received, speed);

            const blob = new Blob(chunks, { type: 'video/mp4' });
            const blobUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = blobUrl;
            a.download = info.name;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(blobUrl), 120000);

            finishTaskItem(item, blob.size);
        } catch (e) {
            failTaskItem(item, (e && e.message) ? e.message : String(e));
            throw e;
        }
    }

    // ============================================================
    // 页面全屏按钮
    // ============================================================

    let isFullscreen = false;
    let originalStyles = {};
    let fullscreenBtnInserted = false;

    function ensureElement(selector, callback) {
        function tryCall() {
            const el = document.querySelector(selector);
            if (el) {
                callback(el);
                return true;
            }
            return false;
        }
        if (tryCall()) return;

        const observer = new MutationObserver(() => {
            if (tryCall()) observer.disconnect();
        });
        observer.observe(document.body, { childList: true, subtree: true });

        const intervalId = setInterval(() => {
            if (tryCall()) {
                clearInterval(intervalId);
                observer.disconnect();
            }
        }, 500);
    }

    function createFullscreenButton(controlBar) {
        if (!controlBar || fullscreenBtnInserted) return;
        if (controlBar.querySelector('.custom-page-fullscreen-btn')) {
            fullscreenBtnInserted = true;
            return;
        }

        const btn = document.createElement('button');
        btn.className = 'vjs-control vjs-button custom-page-fullscreen-btn';
        btn.title = '页面全屏';
        btn.style.display = 'flex';
        btn.style.alignItems = 'center';
        btn.style.justifyContent = 'center';
        btn.style.width = '30px';
        btn.style.padding = '0';
        btn.style.background = 'transparent';
        btn.style.border = 'none';
        btn.style.cursor = 'pointer';

        btn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <rect x="3" y="5" width="18" height="14" rx="2" ry="2" stroke="currentColor" fill="none" stroke-width="2"/>
                <path d="M12 9v4m0 0l-2-2m2 2l2-2" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round"/>
            </svg>
        `;

        btn.addEventListener('click', togglePageFullscreen);
        controlBar.appendChild(btn);
        fullscreenBtnInserted = true;
    }

    function togglePageFullscreen() {
        const videoContainer = document.querySelector('.videoPlayer');
        const video = document.querySelector('.vjs-tech');
        const header = document.querySelector('.header__content');
        const sidebar = document.querySelector('.menu');

        if (!videoContainer || !video) return;

        if (!isFullscreen) {
            originalStyles = {
                player: videoContainer.getAttribute('style') || '',
                video: video.getAttribute('style') || '',
                headerDisplay: header ? header.style.display : null,
                sidebarDisplay: sidebar ? sidebar.style.display : null,
                bodyOverflow: document.body.style.overflow || ''
            };

            if (header) header.style.display = 'none';
            if (sidebar) sidebar.style.display = 'none';
            document.body.style.overflow = 'hidden';

            Object.assign(videoContainer.style, {
                position: 'fixed',
                top: '0',
                left: '0',
                width: '100vw',
                height: '100vh',
                margin: '0',
                zIndex: '9999',
                background: 'black',
                display: 'block'
            });

            adjustVideoFit(video);

            window.addEventListener('resize', onWindowResize);
            document.addEventListener('keydown', escHandler);

            isFullscreen = true;
        } else {
            if (header) header.style.display = originalStyles.headerDisplay || '';
            if (sidebar) sidebar.style.display = originalStyles.sidebarDisplay || '';
            document.body.style.overflow = originalStyles.bodyOverflow || '';

            if (originalStyles.player !== undefined) videoContainer.setAttribute('style', originalStyles.player);
            else videoContainer.removeAttribute('style');

            if (originalStyles.video !== undefined) video.setAttribute('style', originalStyles.video);
            else video.removeAttribute('style');

            window.removeEventListener('resize', onWindowResize);
            document.removeEventListener('keydown', escHandler);

            isFullscreen = false;
        }
    }

    function escHandler(e) {
        if (e.key === 'Escape' && isFullscreen) {
            togglePageFullscreen();
        }
    }

    function onWindowResize() {
        if (!isFullscreen) return;
        const video = document.querySelector('.vjs-tech');
        if (video) adjustVideoFit(video);
    }

    function adjustVideoFit(video) {
        if (!video.videoWidth || !video.videoHeight) {
            video.addEventListener('loadedmetadata', () => adjustVideoFit(video), { once: true });
            return;
        }

        const isVertical = video.videoHeight > video.videoWidth;

        Object.assign(video.style, {
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            width: isVertical ? 'auto' : '100%',
            height: isVertical ? '100%' : 'auto'
        });
    }

    // ============================================================
    // 最高画质下载按钮
    // ============================================================

    let downloadBtnInserted = false;

    function createDownloadButton() {
        const btn = document.createElement('button');
        btn.className = 'vjs-control vjs-button custom-download-btn';
        btn.title = '下载最高画质';
        btn.style.cursor = 'pointer';
        btn.style.width = '30px';
        btn.style.padding = '0';
        btn.style.background = 'transparent';
        btn.style.border = 'none';
        btn.style.display = 'flex';
        btn.style.alignItems = 'center';
        btn.style.justifyContent = 'center';

        btn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
            <line x1="7" y1="3" x2="7" y2="11" />
            <polyline points="4,8 7,11 10,8" />
            <line x1="4" y1="13" x2="10" y2="13" />
          </svg>
        `;

        btn.addEventListener('click', async () => {
            if (btn.dataset.busy === '1') return;
            btn.dataset.busy = '1';
            btn.style.opacity = '0.4';
            btn.title = '正在获取最高画质…';
            try {
                const info = await getDownloadInfo();
                btn.title = '开始下载：' + info.name + '（' + info.quality + '）';
                await downloadWithProgress(info);
                btn.title = '已保存：' + info.name;
            } catch (e) {
                btn.title = '下载失败：' + ((e && e.message) ? e.message : e);
            } finally {
                btn.dataset.busy = '';
                btn.style.opacity = '';
            }
        });

        return btn;
    }

    function insertDownloadButton() {
        if (downloadBtnInserted) return;
        const controlBar = document.querySelector('.vjs-control-bar');
        if (!controlBar) return;
        if (controlBar.querySelector('.custom-download-btn')) {
            downloadBtnInserted = true;
            return;
        }

        controlBar.appendChild(createDownloadButton());
        downloadBtnInserted = true;
    }

    // ============================================================
    // 初始化
    // ============================================================

    ensureElement('.vjs-control-bar', controlBar => {
        createFullscreenButton(controlBar);
        insertDownloadButton();
    });

    const globalObserver = new MutationObserver(() => {
        if (!fullscreenBtnInserted || !downloadBtnInserted) {
            const cb = document.querySelector('.vjs-control-bar');
            if (cb) {
                if (!fullscreenBtnInserted) createFullscreenButton(cb);
                if (!downloadBtnInserted) insertDownloadButton();
            }
        }
    });
    globalObserver.observe(document.body, { childList: true, subtree: true });

    ensureElement('.vjs-tech', (videoEl) => {
        if (isFullscreen) adjustVideoFit(videoEl);
        videoEl.addEventListener('loadedmetadata', () => {
            if (isFullscreen) adjustVideoFit(videoEl);
        });
    });

    window.addEventListener('load', () => {
        const cb = document.querySelector('.vjs-control-bar');
        if (cb) {
            createFullscreenButton(cb);
            insertDownloadButton();
        }
    });

})();
