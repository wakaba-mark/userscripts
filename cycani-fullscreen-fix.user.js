// ==UserScript==
// @name         次元城动画 - 修复网页全屏切换集数后黑屏
// @namespace    https://www.cycani.org/
// @version      1.1.1
// @icon         https://www.cycani.org/favicon.ico
// @description  修复播放器处于网页全屏时，用播放器控制条切换上一集/下一集后整页被黑色遮罩盖住、无法点击的问题；切换过程中尽可能复原网站应有的原生观看体验
// @match        https://www.cycani.org/*
// @match        https://cycani.org/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

/*
 * 站点切换集数时会销毁并重建播放器，网页全屏下这一步清理不彻底，
 * 会留下一层盖住整页、吞掉点击的黑色遮罩。
 * 本脚本在切集期间接管这段过渡，尽量让用户感知不到播放器被重建，
 * 保持全屏观看的连续性。
 */

(function () {
  'use strict';

  var PLAYER_CLASS = 'art-video-player';
  var FULLSCREEN_CLASS = 'art-fullscreen-web';
  var CONTAINER_SELECTOR = '.cyc-artplayer';
  var STATE_ATTR = 'data-player-state';
  var FULLSCREEN_BUTTON_SELECTOR = '.art-control-fullscreenWeb';

  var HOLD_ATTR = 'data-cyc-fs-hold';
  var STYLE_ID = 'cyc-fs-hold-style';
  var CURTAIN_ID = 'cyc-fs-curtain';
  var SPINNER_ID = 'cyc-fs-spinner';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var HOLD_LIMIT_MS = 60000;
  var TAKEOVER_LIMIT = 60;

  var stateEl = null;
  var stateObserver = null;
  var curtain = null;
  var spinner = null;
  var spinnerTimer = 0;
  var wantFullscreen = false;
  var holdTimer = 0;
  var takeoverTimer = 0;
  var takeoverTries = 0;

  var HOLD_CSS =
    // 和真全屏保持一致：滚动条也要藏起来，避免页面在过渡期间可滚动
    'html[' + HOLD_ATTR + '], html[' + HOLD_ATTR + '] body {' +
    'overflow: hidden !important;' +
    '}' +
    'html[' + HOLD_ATTR + '] ' + CONTAINER_SELECTOR + ' {' +
    // 站点给 html 设了 scrollbar-gutter: stable，100vw 永远比视口窄一条滚动条，
    // 所以用 JS 实测的视口尺寸（--cyc-fs-w/h），才能和真全屏的播放器一样大
    'position: fixed !important;' +
    'top: 0 !important;' +
    'left: 0 !important;' +
    'width: var(--cyc-fs-w, 100vw) !important;' +
    'height: var(--cyc-fs-h, 100vh) !important;' +
    'margin: 0 !important;' +
    'border-radius: 0 !important;' +
    'z-index: 9998 !important;' +
    '}';

  function ensureStyle() {
    var root = document.documentElement;
    if (!root || document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = HOLD_CSS;
    root.appendChild(style);
  }

  // 伪全屏：用一条挂在 <html> 上的属性 + CSS 规则实现，站点重建容器节点时自动继续生效
  function setHold(on) {
    var root = document.documentElement;
    if (!root) return;
    if (on) {
      ensureStyle();
      syncHoldSize();
      root.setAttribute(HOLD_ATTR, '');
      window.addEventListener('resize', syncHoldSize);
    } else {
      root.removeAttribute(HOLD_ATTR);
      window.removeEventListener('resize', syncHoldSize);
    }
  }

  function syncHoldSize() {
    var root = document.documentElement;
    if (!root) return;
    root.style.setProperty('--cyc-fs-w', window.innerWidth + 'px');
    root.style.setProperty('--cyc-fs-h', window.innerHeight + 'px');
  }

  function hasFullscreenPlayer() {
    return !!document.querySelector('.' + PLAYER_CLASS + '.' + FULLSCREEN_CLASS);
  }

  // 过渡遮罩：盖在伪全屏容器下面，兜住容器被站点卸载的那几帧，避免露出页面
  function mountCurtain() {
    if (curtain && curtain.isConnected) return;
    if (!document.body) return;
    var el = document.createElement('div');
    el.id = CURTAIN_ID;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;top:0;left:0;background:#000;z-index:9997;' +
      'width:var(--cyc-fs-w, 100vw);height:var(--cyc-fs-h, 100vh);';
    document.body.appendChild(el);
    curtain = el;
  }

  // 复刻 ArtPlayer 自带的 uil-default 菊花：12 根竖条各转 30°，透明度依次延迟淡出。
  // 站点用 CSS 把播放器自带的那个藏了（display: none !important），所以自己画一个同款。
  function createSpinnerSvg(animated) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('width', '50');
    svg.setAttribute('height', '50');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid');
    svg.style.display = 'block';
    for (var i = 0; i < 12; i += 1) {
      var bar = document.createElementNS(SVG_NS, 'rect');
      bar.setAttribute('x', '47');
      bar.setAttribute('y', '40');
      bar.setAttribute('width', '6');
      bar.setAttribute('height', '20');
      bar.setAttribute('rx', '5');
      bar.setAttribute('ry', '5');
      bar.setAttribute('fill', '#fff');
      bar.setAttribute('transform', 'rotate(' + (i * 30) + ' 50 50) translate(0 -30)');
      if (animated) {
        var fade = document.createElementNS(SVG_NS, 'animate');
        fade.setAttribute('attributeName', 'opacity');
        fade.setAttribute('from', '1');
        fade.setAttribute('to', '0');
        fade.setAttribute('dur', '1s');
        fade.setAttribute('begin', '-' + (1 - i / 12).toFixed(4) + 's');
        fade.setAttribute('repeatCount', 'indefinite');
        bar.appendChild(fade);
      }
      svg.appendChild(bar);
    }
    return svg;
  }

  // 载入指示器单独一层，压在播放器之上：新播放器出现时是一块纯黑，
  // 视频要缓冲好几秒才出画面，这段时间必须还能看到东西在转
  function mountSpinner() {
    if (spinner && spinner.isConnected) return;
    if (!document.body) return;
    var el = document.createElement('div');
    el.id = SPINNER_ID;
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText =
      'position:fixed;top:0;left:0;pointer-events:none;z-index:10000;' +
      'width:var(--cyc-fs-w, 100vw);height:var(--cyc-fs-h, 100vh);' +
      'display:flex;align-items:center;justify-content:center;';
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.appendChild(createSpinnerSvg(!reduceMotion));
    document.body.appendChild(el);
    spinner = el;
    watchPlayback();
  }

  function unmountSpinner() {
    if (spinnerTimer) {
      clearInterval(spinnerTimer);
      spinnerTimer = 0;
    }
    if (spinner) {
      spinner.remove();
      spinner = null;
    }
    var leftover = document.getElementById(SPINNER_ID);
    if (leftover) leftover.remove();
  }

  // 视频真出画面才收起指示器：暂停/缓冲中继续转，不让用户对着黑屏猜
  function watchPlayback() {
    if (spinnerTimer) return;
    spinnerTimer = setInterval(function () {
      var video = document.querySelector('video');
      if (!video) return;
      if ((!video.paused && video.currentTime > 0) || video.readyState >= 3) unmountSpinner();
    }, 200);
  }

  function unmountCurtain() {
    if (curtain) {
      curtain.remove();
      curtain = null;
    }
    var leftover = document.getElementById(CURTAIN_ID);
    if (leftover) leftover.remove();
  }

  function collectStrayPlayers() {
    var strays = [];
    var body = document.body;
    if (!body) return strays;
    var children = body.children;
    for (var i = 0; i < children.length; i += 1) {
      var el = children[i];
      if (!el.classList || !el.classList.contains(PLAYER_CLASS)) continue;
      if (el.closest(CONTAINER_SELECTOR)) continue;
      strays.push(el);
    }
    return strays;
  }

  function dropStrayPlayers() {
    var strays = collectStrayPlayers();
    for (var i = 0; i < strays.length; i += 1) strays[i].remove();
  }

  function clearTimers() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = 0;
    }
    if (takeoverTimer) {
      clearTimeout(takeoverTimer);
      takeoverTimer = 0;
    }
    takeoverTries = 0;
  }

  function releaseHold() {
    clearTimers();
    wantFullscreen = false;
    setHold(false);
    unmountCurtain();
    unmountSpinner();
  }

  function abandonHold() {
    releaseHold();
    dropStrayPlayers();
  }

  // 伪全屏期间最多撑这么久；超时说明切集没走到就绪，恢复原样，避免一直挡着页面。
  // 每次状态变化都重新计时：连续切集时不能按第一次切集的时间算
  function armHoldLimit() {
    if (holdTimer) clearTimeout(holdTimer);
    holdTimer = setTimeout(abandonHold, HOLD_LIMIT_MS);
  }

  function beginHold() {
    // 已经在等恢复：切集途中会经过一段「旧播放器已删、新播放器未建」的窗口，
    // 这时 hasFullscreenPlayer() 会短暂为 false，不能据此把已经记下的全屏意图抹掉
    if (wantFullscreen) {
      dropStrayPlayers();
      armHoldLimit();
      return;
    }
    if (!hasFullscreenPlayer()) {
      // 不在网页全屏：尺寸不会跳，按原逻辑清掉残留
      dropStrayPlayers();
      return;
    }
    // 在网页全屏：撑住全屏尺寸，删掉残留黑层，用干净的过渡遮罩顶上
    startHold();
    dropStrayPlayers();
  }

  function settle() {
    clearTimers();
    wantFullscreen = false;
    setHold(false);
    unmountCurtain();
  }

  function startHold() {
    wantFullscreen = true;
    setHold(true);
    mountCurtain();
    mountSpinner();
    armHoldLimit();
  }

  // 未缓存的集数加载慢，站点会先把旧播放器从 body 里删掉、再改 data-player-state。
  // 等状态变化时再查全屏播放器已经晚了，所以要在它被移除的那一刻接管。
  function checkDestroyedPlayers(records) {
    if (wantFullscreen) return;
    for (var i = 0; i < records.length; i += 1) {
      var removed = records[i].removedNodes;
      for (var j = 0; j < removed.length; j += 1) {
        var node = removed[j];
        if (node.nodeType !== 1) continue;
        var player = node.matches && node.matches('.' + PLAYER_CLASS)
          ? node
          : (node.querySelector ? node.querySelector('.' + PLAYER_CLASS) : null);
        if (!player) continue;
        if (!player.classList.contains(FULLSCREEN_CLASS)) continue;
        // 还在文档里说明只是被挪了位置（退出全屏会把它移回容器），不是销毁
        if (player.isConnected) continue;
        startHold();
        return;
      }
    }
  }

  function waitTakeover() {
    if (hasFullscreenPlayer()) {
      settle();
      return;
    }
    if (takeoverTries >= TAKEOVER_LIMIT) {
      abandonHold();
      return;
    }
    takeoverTries += 1;
    takeoverTimer = setTimeout(waitTakeover, 16);
  }

  function finishRestore() {
    if (!wantFullscreen) {
      dropStrayPlayers();
      return;
    }

    // 1. 兜底再清一次：万一残留是在切集开始之后才被站点追加出来的
    dropStrayPlayers();

    // 站点自己已经恢复了网页全屏，不用再点
    if (hasFullscreenPlayer()) {
      settle();
      return;
    }

    var button = stateEl && stateEl.querySelector(FULLSCREEN_BUTTON_SELECTOR);
    if (!button) {
      abandonHold();
      return;
    }

    // 2. 交给 ArtPlayer 自己接管网页全屏：伪全屏已把尺寸撑到位，这一步不会改变画面大小
    button.click();

    // 3. 确认接管后再撤掉伪全屏，避免容器先缩回原尺寸闪一帧
    takeoverTries = 0;
    waitTakeover();
  }

  function onStateChange() {
    var state = stateEl.getAttribute(STATE_ATTR);
    if (state === 'artplayer') finishRestore();
    else if (state === 'error') releaseHold(); // 播放器仍在使用，只撤伪全屏，不动节点
    else beginHold();
  }

  function bindStateEl() {
    if (stateEl && stateEl.isConnected) return;
    var next = document.querySelector('[' + STATE_ATTR + ']');
    if (!next) return;
    stateEl = next;
    if (stateObserver) stateObserver.disconnect();
    stateObserver = new MutationObserver(onStateChange);
    stateObserver.observe(stateEl, { attributes: true, attributeFilter: [STATE_ATTR] });
    // 站点切换集数时可能整个替换掉这个节点，新节点插进来时属性已经就位，
    // MutationObserver 收不到这次“变化”，所以绑定后立刻按当前状态处理一次
    onStateChange();
  }

  function boot() {
    if (!document.documentElement) {
      setTimeout(boot, 20);
      return;
    }
    new MutationObserver(function (records) {
      checkDestroyedPlayers(records);
      bindStateEl();
    }).observe(document.documentElement, { childList: true, subtree: true });
    bindStateEl();
  }

  boot();
})();
