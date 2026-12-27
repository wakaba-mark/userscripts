// ==UserScript==
// @name         Hanime1 瀑布流
// @namespace    http://tampermonkey.net/
// @version      1.3.4
// @description  保留原生布局，清理搜索与播放页相关列表广告；搜索页封面就绪后平滑补页，保留完整筛选条件。
// @author       wakaba
// @icon         https://vdownload.hembed.com/image/icon/tab_logo.png?secure=EJYLwnrDlidVi_wFp3DaGw==,4867726124
// @match        https://hanime1.me/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    if (window.top !== window.self) return;

    const initialURL = new URL(location.href);
    const cardSelector = '.video-item-container, .home-rows-videos-div, .pure-grid-card';
    const collectItems = (sourceContainer, baseURL) => {
        const items = [];
        for (const source of sourceContainer.querySelectorAll(cardSelector)) {
            const primaryLink = source.closest('a[href]')
                || source.querySelector('a.video-link[href], .thumb-container a[href]');
            // 相关区的列包装可能同时带缩放脚本，必须整格移除；不向上误删整行列表。
            let item = source.closest('.desktop-grid-item, .related-video-width, .related-watch-wrap') || source;
            while (item.parentElement !== sourceContainer && item.parentElement?.childElementCount === 1) {
                item = item.parentElement;
            }
            const videoURL = primaryLink ? new URL(primaryLink.getAttribute('href'), baseURL) : null;
            // 已确认的视频/广告卡片结构中，只有本站主播放链接属于正常内容。
            // 同时覆盖外站推广、javascript 广告链接以及无主链接的嵌入式广告卡片。
            if (!videoURL || videoURL.origin !== initialURL.origin || videoURL.pathname !== '/watch' || !videoURL.searchParams.get('v')) {
                item.remove();
                continue;
            }
            // 保留原节点、类名、内联样式、外层链接和响应式结构，不重建卡片。
            items.push(item);
        }
        return items;
    };

    if (location.pathname === '/watch') {
        const related = document.querySelector('#related-tabcontent');
        if (related) {
            collectItems(related, initialURL);
            // 仅监听相关列表新增卡片，原站加载更多或异步插入的广告仍使用同一规则。
            new MutationObserver(records => {
                if (records.some(record => Array.from(record.addedNodes).some(node => node.nodeType === Node.ELEMENT_NODE
                    && (node.matches(cardSelector) || node.querySelector(cardSelector))))) {
                    collectItems(related, initialURL);
                }
            }).observe(related, { childList: true, subtree: true });
        }
        return;
    }

    // 广告清理与瀑布流分开：仅搜索、分类和筛选页面启用下面的连续加载。
    if (location.pathname !== '/search') return;

    const paginationSelector = '.pagination-container, .pagination, #pagination, .pagination-div';
    const findContainer = (doc) => doc.querySelector(cardSelector)?.closest('.horizontal-row, .home-rows-videos-wrapper');
    const container = findContainer(document);
    if (!container) return;
    const contentCard = (item) => item?.matches(cardSelector) ? item : item?.querySelector(cardSelector);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const initialPage = Math.max(1, Number.parseInt(initialURL.searchParams.get('page'), 10) || 1);
    const pageURL = (page) => {
        const url = new URL(initialURL);
        // 不从后续页面重建筛选条件，重复的 tags[] 等参数也原样保留。
        url.searchParams.set('page', String(page));
        return url.href;
    };
    const adjacentPage = (doc, direction) => {
        const rel = direction === 'down' ? 'next' : 'prev';
        const link = doc.querySelector(`${paginationSelector.split(', ').map(s => `${s} a[rel="${rel}"]`).join(', ')}`);
        if (!link) return null;
        const page = Number(new URL(link.getAttribute('href'), initialURL).searchParams.get('page'));
        return Number.isInteger(page) && page > 0 ? pageURL(page) : null;
    };
    const state = {
        current: initialPage,
        up: adjacentPage(document, 'up'),
        down: adjacentPage(document, 'down'),
        loading: false,
        retry: null,
    };
    // 同一张封面的相邻区域预加载和翻页等待共用一次准备任务。
    const preparingImages = new WeakMap();
    const prepareImage = (image) => {
        const pending = preparingImages.get(image);
        if (pending) return pending;
        const loading = image.getAttribute('loading');
        image.loading = 'eager';
        const ready = image.decode().catch(() => {
            // 单张封面加载失败不丢弃视频，保留浏览器原有的失败表现和内容链接。
        }).finally(() => {
            if (loading === null) image.removeAttribute('loading');
            else image.setAttribute('loading', loading);
            preparingImages.delete(image);
        });
        preparingImages.set(image, ready);
        return ready;
    };
    const initialItems = collectItems(container, initialURL);
    container.classList.add('hanime-flow-list');

    const style = document.createElement('style');
    style.textContent = `
        ${paginationSelector} { display: none !important; }
        .hanime-flow-list { overflow-anchor: none; }
        #gemini-bottom-loader {
            position: fixed; bottom: 0; left: 0; width: 100%; height: 3px;
            background: linear-gradient(90deg, transparent, crimson, transparent);
            background-size: 200% 100%; animation: hanime-flow-move 1.5s infinite linear;
            z-index: 200000; box-shadow: 0 -1px 8px crimson;
        }
        @keyframes hanime-flow-move { from { background-position: 200% 0; } to { background-position: -200% 0; } }
        #gemini-bottom-loader[hidden], #hanime-flow-status[hidden] { display: none !important; }
        #hanime-flow-status {
            position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%);
            max-width: calc(100vw - 32px); width: max-content; padding: 10px 14px;
            color: #fff; background: #181818; border: 1px solid crimson; border-radius: 8px;
            z-index: 200002; font-size: 14px;
        }
        #hanime-flow-status button, #hanime-flow-status a { color: #fff; margin-left: 10px; }
        #hanime-flow-status button { background: #8f1230; border: 0; border-radius: 4px; padding: 4px 8px; cursor: pointer; }
        #gemini-back-top {
            position: fixed; right: 40px; bottom: 80px; width: 42px; height: 42px; padding: 0;
            box-sizing: border-box; background: #0b0b0b; border: 2px solid crimson; border-radius: 50%;
            display: flex; align-items: center; justify-content: center; cursor: pointer;
            z-index: 200001; opacity: 0; visibility: hidden; user-select: none; touch-action: none;
            transition: opacity .3s, visibility .3s, box-shadow .3s;
            box-shadow: 0 0 10px #dc143c66, inset 0 0 5px #dc143c33;
        }
        #gemini-back-top.show { opacity: 1; visibility: visible; }
        #gemini-back-top:hover, #gemini-back-top:focus-visible { box-shadow: 0 0 18px #dc143ccc; }
        #gemini-back-top svg { width: 22px; height: 22px; fill: none; stroke: crimson; stroke-width: 2; pointer-events: none; }
        @media (prefers-reduced-motion: reduce) {
            #gemini-bottom-loader { animation: none; }
            #gemini-back-top { transition: none; }
        }
    `;
    document.head.appendChild(style);

    const loader = document.createElement('div');
    loader.id = 'gemini-bottom-loader';
    loader.hidden = true;
    loader.setAttribute('aria-hidden', 'true');
    const status = document.createElement('div');
    status.id = 'hanime-flow-status';
    status.hidden = true;
    status.setAttribute('role', 'status');
    const statusText = document.createElement('span');
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.textContent = '重试';
    const fallbackLink = document.createElement('a');
    fallbackLink.textContent = '直接打开该页';
    status.append(statusText, retryButton, fallbackLink);
    const backTop = document.createElement('button');
    backTop.id = 'gemini-back-top';
    backTop.type = 'button';
    backTop.title = '回到顶部（可拖动）';
    backTop.setAttribute('aria-label', '回到顶部，可拖动调整位置');
    backTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4.5 15.75 7.5-7.5 7.5 7.5"/></svg>';
    document.body.append(loader, status, backTop);

    // 沿用原来的存储键，保留用户已经保存的按钮位置。
    const positionKey = 'gemini-backtop-pos';
    const placeButton = (left, top) => {
        backTop.style.left = `${Math.max(8, Math.min(left, innerWidth - 50))}px`;
        backTop.style.top = `${Math.max(8, Math.min(top, innerHeight - 50))}px`;
        backTop.style.right = 'auto';
        backTop.style.bottom = 'auto';
    };
    try {
        const position = JSON.parse(localStorage.getItem(positionKey) || 'null');
        if (position) {
            const left = Number.parseFloat(position.left);
            const top = Number.parseFloat(position.top);
            if (Number.isFinite(left) && Number.isFinite(top)) placeButton(left, top);
        }
    } catch {
        console.warn('Hanime1 瀑布流：无法读取按钮位置，已使用默认位置；仍可拖动调整。');
    }
    let drag = null;
    let dragged = false;
    backTop.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.isPrimary) return;
        const rect = backTop.getBoundingClientRect();
        drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
        dragged = false;
        backTop.setPointerCapture(event.pointerId);
    });
    backTop.addEventListener('pointermove', event => {
        if (!drag) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (Math.hypot(dx, dy) > 6) dragged = true;
        if (dragged) placeButton(drag.left + dx, drag.top + dy);
    });
    backTop.addEventListener('pointerup', () => {
        if (drag && dragged) {
            try {
                localStorage.setItem(positionKey, JSON.stringify({ left: backTop.style.left, top: backTop.style.top }));
            } catch {
                console.warn('Hanime1 瀑布流：按钮位置未能保存，刷新后需重新拖动调整。');
            }
        }
        drag = null;
    });
    backTop.addEventListener('pointercancel', () => { drag = null; });
    backTop.addEventListener('click', event => {
        if (!dragged || event.detail === 0) {
            window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        }
        dragged = false;
    });
    window.addEventListener('resize', () => {
        const rect = backTop.getBoundingClientRect();
        placeButton(rect.left, rect.top);
    }, { passive: true });

    const nearbyItems = new Set();
    let frame = 0;
    let previousY = window.scrollY;
    let pendingDirection = null;
    const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                nearbyItems.add(entry.target);
                entry.target.querySelectorAll('img').forEach(prepareImage);
            } else nearbyItems.delete(entry.target);
        }
        scheduleUpdate();
    }, { rootMargin: '150% 0px', threshold: [0, 0.5, 1] });
    const registerItems = (items, page) => {
        for (const item of items) {
            // 原生海报外层链接的高度为 0，观察实际卡片而不是链接包装。
            const card = contentCard(item);
            card.dataset.infinitePage = String(page);
            observer.observe(card);
        }
    };
    const updateVisiblePage = () => {
        let first = null;
        let firstTop = Infinity;
        for (const item of nearbyItems) {
            const rect = item.getBoundingClientRect();
            if (rect.bottom <= 0 || rect.top >= innerHeight * 0.8) continue;
            if (rect.top < firstTop) {
                first = item;
                firstTop = rect.top;
            }
        }
        if (!first) return;
        const page = Number(first.dataset.infinitePage);
        if (page === state.current) return;
        history.replaceState(history.state, '', pageURL(page));
        state.current = page;
    };

    async function preparePageImages(items, direction, signal) {
        signal.throwIfAborted();
        // 使用将要插入的真实节点预解码，不另造一份图片或重建卡片。
        for (const item of items) document.adoptNode(item);
        const sample = contentCard(container.firstElementChild)?.getBoundingClientRect();
        const columns = Math.max(1, Math.floor(container.clientWidth / Math.max(1, sample?.width || container.clientWidth)));
        const count = columns * (Math.ceil(innerHeight / Math.max(1, sample?.height || innerHeight)) + 1);
        const nearest = direction === 'up' ? items.slice(-count) : items.slice(0, count);
        const current = Array.from(nearbyItems).filter(card => {
            const rect = card.getBoundingClientRect();
            return rect.bottom > 0 && rect.top < innerHeight;
        });
        const ready = Promise.all([...nearest, ...current].flatMap(card => Array.from(card.querySelectorAll('img'), prepareImage)));
        let onAbort;
        try {
            await Promise.race([
                ready,
                new Promise((_, reject) => {
                    onAbort = () => reject(signal.reason);
                    signal.addEventListener('abort', onAbort, { once: true });
                    if (signal.aborted) onAbort();
                })
            ]);
        } finally {
            signal.removeEventListener('abort', onAbort);
        }
    }

    async function fetchPage(targetURL, direction) {
        const signal = AbortSignal.timeout(20000);
        const response = await fetch(targetURL, { credentials: 'same-origin', signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const source = findContainer(doc);
        if (!source) throw new Error('分页未返回可用的视频列表');
        const items = collectItems(source, targetURL);
        // 图片未准备好时保留旧列表；就绪后再记录位置并一次性插入、补偿和过渡。
        await preparePageImages(items, direction, signal);
        return { items, next: adjacentPage(doc, direction) };
    }

    // 下一页预取：在用户滚到底之前就把 HTML 和封面图准备好，插入时不再等网络。
    // 预取失败不打扰用户，只缓存这次失败避免滚动时反复重发请求；真正滚到底时 loadPage 会重新请求。
    let prefetch = null;
    const startPrefetch = () => {
        const url = state.down;
        if (!url || state.loading || state.retry) return;
        if (prefetch && prefetch.url === url) return;
        const promise = fetchPage(url, 'down').catch(error => {
            console.warn('Hanime1 瀑布流：下一页预取失败，滚到底时会重新请求。', error);
            return null;
        });
        prefetch = { url, promise };
    };

    async function loadPage(direction) {
        const targetURL = state[direction];
        if (state.loading || !targetURL) return;
        state.loading = true;
        state.retry = null;
        loader.hidden = false;
        status.hidden = true;
        container.setAttribute('aria-busy', 'true');
        const page = Number(new URL(targetURL).searchParams.get('page')) || 1;
        try {
            let data = null;
            if (direction === 'down' && prefetch && prefetch.url === targetURL) {
                const cached = prefetch;
                prefetch = null;
                data = await cached.promise;
            }
            if (!data) data = await fetchPage(targetURL, direction);
            const { items, next } = data;
            const anchor = direction === 'up' ? contentCard(container.firstElementChild) : null;
            const anchorTop = anchor?.getBoundingClientRect().top;
            const positions = anchor && !reducedMotion.matches
                ? Array.from(nearbyItems, card => ({ card, rect: card.getBoundingClientRect() }))
                    .filter(({ rect }) => rect.bottom > 0 && rect.top < innerHeight)
                : [];
            const fragment = document.createDocumentFragment();
            fragment.append(...items);
            if (direction === 'up') container.prepend(fragment);
            else container.append(fragment);
            if (anchor) {
                // 位置补偿必须立即完成，不让站点的平滑滚动把补偿变成一次额外滚动。
                window.scrollBy({ top: anchor.getBoundingClientRect().top - anchorTop, behavior: 'instant' });
            }
            if (positions.length) {
                const options = { duration: 240, easing: 'cubic-bezier(.4, 0, .2, 1)' };
                // 前页数量不能整除列数时，原生卡片会换列换行；只平滑这次位移，不改最终布局。
                for (const { card, rect } of positions) {
                    const next = card.getBoundingClientRect();
                    const x = rect.left - next.left;
                    const y = rect.top - next.top;
                    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
                    card.animate([
                        { transform: `translate(${x}px, ${y}px)` },
                        { transform: 'translate(0, 0)' }
                    ], { ...options, composite: 'add' });
                }
                // 新补进视口的卡片渐显，避免与正在换位的原卡片突然重叠。
                for (const item of items) {
                    const card = contentCard(item);
                    const rect = card.getBoundingClientRect();
                    if (rect.bottom > 0 && rect.top < innerHeight) {
                        card.animate([{ opacity: 0 }, { opacity: getComputedStyle(card).opacity }], options);
                    }
                }
            }
            state[direction] = next;
            registerItems(items, page);
        } catch (error) {
            state.retry = direction;
            statusText.textContent = `第 ${page} 页加载失败，请重试或直接打开该页。`;
            fallbackLink.href = targetURL;
            status.hidden = false;
            console.warn(`Hanime1 瀑布流：第 ${page} 页加载失败，可点击页面底部的“重试”。`, error);
        } finally {
            state.loading = false;
            loader.hidden = true;
            container.setAttribute('aria-busy', 'false');
            scheduleUpdate();
        }
    }
    retryButton.addEventListener('click', () => {
        if (state.retry) loadPage(state.retry);
    });

    function scheduleUpdate() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const y = window.scrollY;
            const direction = pendingDirection || (y < previousY ? 'up' : y > previousY ? 'down' : null);
            pendingDirection = null;
            previousY = y;
            backTop.classList.toggle('show', y > 600);
            updateVisiblePage();
            if (state.retry || state.loading) return;
            if (direction === 'up' && y < 80) loadPage('up');
            else {
                const bottom = container.getBoundingClientRect().bottom;
                // 提前预取跟随真实下滚；初次观察只补满短列表，不抢先加载下一页阻塞上翻。
                if ((direction === 'down' || bottom < innerHeight) && bottom < innerHeight + Math.max(800, innerHeight)) loadPage('down');
            }
            startPrefetch();
        });
    }
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('wheel', event => {
        if (!event.deltaY) return;
        pendingDirection = event.deltaY < 0 ? 'up' : 'down';
        scheduleUpdate();
    }, { passive: true });
    registerItems(initialItems, initialPage);
    scheduleUpdate();
})();
