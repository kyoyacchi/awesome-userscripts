// ==UserScript==
// @name         SpicyChat+ 🌶️ | Tweaks
// @namespace    https://kyoya.is-a.dev/
// @version      2.0.0
// @description  Clean up SpicyChat.ai: hide premium upsells, clutter, disclaimers, and more.
// @author       kyoyacchi
// @match        https://spicychat.ai/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=spicychat.ai
// @grant        none
// @run-at       document-end
// @license      MIT
// ==/UserScript==
 
(function () {
  'use strict';
 
  const STORAGE_KEY = 'spicytweaks_settings';
 
  const DEFAULTS = {
    hidePremium: false,
    hideAnnoying: false,
    hideDisclaimer: false,
    hideForYou: false,
    hideInfoBtn: false,
    moveFavoriteRight: false,
    hideScrollTop: false,
    openChatsNewTab: false,
    hideImageGenBtn: false,
    hideMicBtn: false,
    hideAutoGenBtn: false,
    hidePlusBtn: false,
    hideTags: false,
    hideThumbsUpBtn: false,
    hideCreatorName: false,
    hideCharDesc: false,
    hideCharAvatar: false,
    hidePromoBanners: false,
    hideRegenerateBtn: false,
    hideNewMsgBtn: false,
    hideMsgFavoriteBtn: false,
    hideReadAloudBtn: false,
  };
 
  function loadSettings() {
    try {
      return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
    } catch {
      return { ...DEFAULTS };
    }
  }
 
  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }
 
  let settings = loadSettings();
 
  // ---------- Inline icons (lucide-style, matches the site's own icon set) ----------
  const ICONS = {
    sparkles:
      '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/></svg>',
    heart:
      '<svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    refresh:
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/></svg>',
    check:
      '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    chevronDown:
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
    rotateCcw:
      '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>',
  };
  function icon(name, extraStyle = '') {
    return `<span style="display:inline-flex;flex-shrink:0;${extraStyle}">${ICONS[name] || ''}</span>`;
  }
 
  // Settings whose hidden elements come from components that can be fully
  // torn down and rebuilt by the page's own framework (carousels, avatars,
  // persona blocks). Those are the only ones worth telling the user to
  // refresh for; everything else is plain attribute/selector hiding that
  // the MutationObserver re-applies live, so nagging about it would just
  // be noise.
  const RELOAD_RECOMMENDED_KEYS = new Set(['hidePremium', 'hideCharAvatar', 'hideCharDesc']);
 
  // ---------- Core show/hide helpers ----------
 
  function hideEl(el) {
    if (!el || el.dataset.stHidden === '1') return; // already hidden, skip the redundant style write
    el.dataset.stHidden = '1';
    el.style.setProperty('display', 'none', 'important');
  }
 
  function showEl(el) {
    if (!el) return;
    if (el.dataset && el.dataset.stHidden) {
      el.style.removeProperty('display');
      delete el.dataset.stHidden;
    }
  }
 
  function applyTextToggle(texts, hide, selector = 'div, p, span, a') {
    document.querySelectorAll(selector).forEach((el) => {
      if (el.children.length === 0) {
        const t = el.textContent.trim();
        if (texts.includes(t)) hide ? hideEl(el) : showEl(el);
      }
    });
  }
 
  function closestFlexRow(el) {
    let cur = el;
    for (let i = 0; i < 4 && cur; i++) {
      if (
        cur.classList &&
        cur.classList.contains('flex') &&
        (cur.classList.contains('flex-row') || cur.classList.contains('gap-5') || cur.classList.contains('gap-2.5'))
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return (el && el.parentElement) || el;
  }
 
  // ---------- Feature: Premium upsells (whole promo carousel + Get Premium button) ----------
  function applyPremium(hide) {
    document.querySelectorAll('.snap-x.snap-mandatory').forEach((carousel) => {
      let wrap = carousel;
      for (let i = 0; i < 4 && wrap; i++) {
        if (wrap.classList && wrap.classList.contains('grid')) break;
        wrap = wrap.parentElement;
      }
      hide ? hideEl(wrap || carousel) : showEl(wrap || carousel);
    });
    document.querySelectorAll('[data-testid="GetPremiumButton"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
 
    // "Chat Without Limits / Create Free Account" full-width banner. No stable
    // id/data-testid on this one, so match by its heading text and climb to
    // the outer wrapper (identified by its grow+shrink+fixed-height classes).
    // NOTE: best-effort matching, similar caveat applies if the site changes
    // this block's markup.
    document.querySelectorAll('p').forEach((p) => {
      if (p.textContent.trim() === 'Chat Without Limits') {
        let el = p;
        for (let i = 0; i < 8 && el; i++) {
          const cls = typeof el.className === 'string' ? el.className : '';
          if (/\bgrow\b/.test(cls) && /\bshrink\b/.test(cls) && /h-\[/.test(cls)) break;
          el = el.parentElement;
        }
        hide ? hideEl(el || p.parentElement) : showEl(el || p.parentElement);
      }
    });
  }
 
  // ---------- Feature: Persona field on profile (duplicate username bug) ----------
  // ---------- Feature: Clutter (SNS icons, Android download promo, footer text) ----------
  function applyAnnoying(hide) {
    const snsSelectors = [
      'a[aria-label="discord"]',
      'a[aria-label="twitter"]',
      'a[aria-label="x"]',
      'a[aria-label="reddit"]',
      'a[href*="discord.gg"]',
      'a[href*="twitter.com"]',
      'a[href*="reddit.com"]',
    ];
    document.querySelectorAll(snsSelectors.join(',')).forEach((a) => {
      const row = closestFlexRow(a);
      hide ? hideEl(row) : showEl(row);
    });
 
    document.querySelectorAll('a[href="/download"], a[aria-label*="PlayStore" i]').forEach((a) => {
      const wrap = closestFlexRow(a);
      hide ? hideEl(wrap) : showEl(wrap);
    });
 
    document.querySelectorAll('span').forEach((span) => {
      if (span.textContent.trim().startsWith('Owned & operated by')) {
        let block = span;
        for (let i = 0; i < 4 && block; i++) {
          if (block.classList && block.classList.contains('justify-between')) break;
          block = block.parentElement;
        }
        block = block || span.parentElement;
        hide ? hideEl(block) : showEl(block);
      }
    });
 
    document.querySelectorAll('a[href="/2257"]').forEach((a) => {
      const wrap = a.parentElement;
      hide ? hideEl(wrap) : showEl(wrap);
    });
  }
 
  // ---------- Feature: fiction disclaimer (chat pages only) ----------
  const DISCLAIMER_TEXT = 'This is an AI chatbot. All conversations are fictional and for entertainment purposes only!';
  function applyDisclaimer(hide) {
    const onChatPage = location.pathname.startsWith('/chat/');
    applyTextToggle([DISCLAIMER_TEXT], hide && onChatPage, 'p');
  }
 
  // ---------- Feature: "For You" tag ----------
  function applyForYou(hide) {
    document.querySelectorAll('p').forEach((p) => {
      if (p.textContent.trim() === 'For You') {
        const badge = p.closest('.bg-purple-9') || p.parentElement;
        hide ? hideEl(badge) : showEl(badge);
      }
    });
  }
 
  // ---------- Feature: "i" info button ----------
  function applyInfoBtn(hide) {
    document.querySelectorAll('svg.lucide-info').forEach((svg) => {
      const wrap = svg.closest('.p-0\\.5') || svg.parentElement?.parentElement || svg.parentElement;
      hide ? hideEl(wrap) : showEl(wrap);
    });
  }
 
  // ---------- Feature: move favorite icon to the right ----------
  function applyFavoriteRight(enable) {
    document.querySelectorAll('button[aria-label="favorite"]').forEach((btn) => {
      const container = btn.closest('.absolute');
      if (!container) return;
      if (enable) {
        if (container.dataset.stFavOrigLeft === undefined) {
          container.dataset.stFavOrigLeft = container.style.left || '';
          container.dataset.stFavOrigRight = container.style.right || '';
        }
        container.style.setProperty('left', 'auto', 'important');
        container.style.setProperty('right', '8px', 'important');
      } else if (container.dataset.stFavOrigLeft !== undefined) {
        container.style.left = container.dataset.stFavOrigLeft;
        container.style.right = container.dataset.stFavOrigRight;
        delete container.dataset.stFavOrigLeft;
        delete container.dataset.stFavOrigRight;
      }
    });
  }
 
  // ---------- Chat page features ----------
  function applyImageGenBtn(hide) {
    document.querySelectorAll('[data-testid="ImageGenerationButton"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyMicBtn(hide) {
    document.querySelectorAll('button[aria-label="record-voice"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyAutoGenBtn(hide) {
    document.querySelectorAll('button[aria-label="autogenerate"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyPlusBtn(hide) {
    document.querySelectorAll('button[aria-label="Plus-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyTags(hide) {
    document.querySelectorAll('button.cursor-default').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyThumbsUpBtn(hide) {
    document.querySelectorAll('button[aria-label="ThumbsUp-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyCreatorName(hide) {
    document.querySelectorAll('a[aria-label="creator-profile"]').forEach((a) => {
      hide ? hideEl(a) : showEl(a);
    });
  }
 
  function applyCharDesc(hide) {
    document
      .querySelectorAll('p.text-label-md.font-regular.text-left.text-gray-11')
      .forEach((p) => {
        hide ? hideEl(p) : showEl(p);
      });
  }
 
  function applyCharAvatar(hide) {
    document.querySelectorAll('img[width="80"][height="80"]').forEach((img) => {
      const wrap = img.closest('div.flex-col') || img.parentElement;
      hide ? hideEl(wrap) : showEl(wrap);
    });
  }
 
  // ---------- Feature: Hide promotion / alert banners while chatting ----------
  function applyHidePromoBanners(hide) {
    document.querySelectorAll('[data-testid="FloatingUpgradeCta"]').forEach((el) => {
      hide ? hideEl(el) : showEl(el);
    });
  }
 
  // ---------- Feature: Hide individual chat toolbar options (chat page only) ----------
  function applyHideRegenerateBtn(hide) {
    document.querySelectorAll('button[aria-label="RefreshCcw-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyHideNewMsgBtn(hide) {
    document.querySelectorAll('button[aria-label="MessageSquarePlus-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyHideMsgFavoriteBtn(hide) {
    document.querySelectorAll('button[aria-label="Star-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  function applyHideReadAloudBtn(hide) {
    document.querySelectorAll('button[aria-label="Volume2-button"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  // ---------- Feature: "Scroll to Top" button ----------
  function applyScrollTop(hide) {
    document.querySelectorAll('button[aria-label="scroll-back-to-top"]').forEach((btn) => {
      hide ? hideEl(btn) : showEl(btn);
    });
  }
 
  // ---------- Feature: Open chat cards in a new tab (main page) ----------
  // Setting target="_blank" alone isn't enough: SpicyChat is an SPA and its
  // own React click handler intercepts the click, calls preventDefault(),
  // and does a client-side route push instead of a real navigation, which
  // silently ignores the target attribute. To actually get a new tab we
  // have to beat that handler to the punch: attach our own click listener
  // directly on the anchor (capture phase) that stops the event before it
  // can reach React's delegated listener, then open the URL ourselves.
  const newTabHandlers = new WeakMap();
 
  function applyOpenChatsNewTab(enable) {
    document.querySelectorAll('a[aria-label^="chat-with-"]').forEach((a) => {
      if (enable) {
        if (a.dataset.stOrigTarget === undefined) {
          a.dataset.stOrigTarget = a.getAttribute('target') || '';
        }
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
 
        if (!newTabHandlers.has(a)) {
          const handler = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            window.open(a.href, '_blank', 'noopener,noreferrer');
          };
          a.addEventListener('click', handler, true);
          newTabHandlers.set(a, handler);
        }
      } else {
        const handler = newTabHandlers.get(a);
        if (handler) {
          a.removeEventListener('click', handler, true);
          newTabHandlers.delete(a);
        }
        if (a.dataset.stOrigTarget !== undefined) {
          if (a.dataset.stOrigTarget) {
            a.setAttribute('target', a.dataset.stOrigTarget);
          } else {
            a.removeAttribute('target');
          }
          a.removeAttribute('rel');
          delete a.dataset.stOrigTarget;
        }
      }
    });
  }
 
  // ---------- Feature: Show Excluded Filters (main page only) ----------
  function getExcludedFilterTags() {
    const tags = [];
    document.querySelectorAll('input[id^="exclude_"]').forEach((cb) => {
      if (cb.checked) {
        tags.push(cb.id.slice('exclude_'.length));
      }
    });
    return tags;
  }
 
  function getLastFilteredTimestamp() {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('lastTimeFilteredCharacters_')) {
        const ts = parseInt(localStorage.getItem(key), 10);
        if (!Number.isNaN(ts)) return ts;
      }
    }
    return null;
  }
 
  function formatLastFiltered(ts) {
    const diffMs = Date.now() - ts;
    const mins = Math.round(Math.abs(diffMs) / 60000);
    let rel;
    if (mins < 1) rel = 'just now';
    else if (mins < 60) rel = `${mins}m ${diffMs < 0 ? 'from now' : 'ago'}`;
    else if (mins < 1440) rel = `${Math.round(mins / 60)}h ${diffMs < 0 ? 'from now' : 'ago'}`;
    else rel = `${Math.round(mins / 1440)}d ${diffMs < 0 ? 'from now' : 'ago'}`;
    return `${new Date(ts).toLocaleString()} (${rel})`;
  }
 
  function showExcludedFilters() {
    const overlay = document.createElement('div');
    overlay.id = 'st-excluded-overlay';
 
    const box = document.createElement('div');
    box.id = 'st-excluded-box';
 
    const title = document.createElement('h3');
    title.textContent = 'Excluded Filters';
    box.appendChild(title);
 
    const lastFilteredTs = getLastFilteredTimestamp();
    if (lastFilteredTs) {
      const meta = document.createElement('p');
      meta.id = 'st-excluded-meta';
      meta.textContent = `Last filtered: ${formatLastFiltered(lastFilteredTs)}`;
      box.appendChild(meta);
    }
 
    const content = document.createElement('div');
    content.id = 'st-excluded-content';
    box.appendChild(content);
 
    overlay.appendChild(box);
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) overlay.remove();
    });
    document.body.appendChild(overlay);
 
    renderExcludedLoading(content);
 
    const startedAt = performance.now();
    const MIN_LOADING_MS = 1500; // let the loader play for 1-2s even if data resolves faster
    const finish = (tags, wrongPage) => {
      const remaining = MIN_LOADING_MS - (performance.now() - startedAt);
      setTimeout(() => renderExcludedResults(box, content, tags, wrongPage), Math.max(0, remaining));
    };
 
    if (location.pathname !== '/') {
      finish([], true);
      return;
    }
    const filterBtn = document.querySelector('button[aria-label="filter"]');
    if (!filterBtn) {
      finish([]);
      return;
    }
    filterBtn.click(); // open the filter panel
    setTimeout(() => {
      const tags = getExcludedFilterTags();
      filterBtn.click(); // close it again now that we've read the tags
      finish(tags);
    }, 300);
  }
 
  function renderExcludedLoading(content) {
    content.innerHTML = `
      <div class="st-excluded-loading-wrap">
        <div class="st-loader-container">
          <div class="st-star-wrapper st-star-1"><div class="st-star"></div></div>
          <div class="st-star-wrapper st-star-2"><div class="st-star"></div></div>
          <div class="st-star-wrapper st-star-3"><div class="st-star"></div></div>
          <div class="st-star-wrapper st-star-4"><div class="st-star"></div></div>
        </div>
        <p class="st-loading-label">Loading tags...</p>
      </div>
    `;
  }
 
  function renderExcludedResults(box, content, tags, wrongPage) {
    if (wrongPage) {
      content.innerHTML = `<p class="st-excluded-empty">This only works on the main page.</p>`;
    } else if (tags.length === 0) {
      content.innerHTML = `<p class="st-excluded-empty">No excluded tags found.</p>`;
    } else {
      content.innerHTML = '';
      const list = document.createElement('div');
      list.id = 'st-excluded-tags';
      tags.forEach((t) => {
        const pill = document.createElement('span');
        pill.className = 'st-excluded-tag';
        pill.textContent = t;
        list.appendChild(pill);
      });
      content.appendChild(list);
    }
 
    if (!box.querySelector('#st-excluded-close')) {
      const closeBtn = document.createElement('button');
      closeBtn.id = 'st-excluded-close';
      closeBtn.textContent = 'Close';
      closeBtn.addEventListener('click', () => {
        const ov = box.closest('#st-excluded-overlay');
        if (ov) ov.remove();
      });
      box.appendChild(closeBtn);
    }
  }
 
  // ---------- Feature registry: setting key -> apply function ----------
  // Each entry receives (settings, ctx) and is responsible for calling its
  // own applyX() with whatever value that feature needs. Most are a plain
  // 1:1 passthrough; a few combine multiple settings or page context, and
  // that special-casing lives right here instead of inside applyAll().
  // Each entry: { active: (settings, ctx) => bool, apply: (settings, ctx) => void }.
  // `active` tells us whether the feature currently has anything to hide.
  // This matters because applyAll() runs on every DOM mutation (scrolling,
  // streaming messages, lazy-loaded images...), and previously every single
  // feature ran a full document.querySelectorAll() on every one of those
  // ticks regardless of whether it was even turned on. With 20+ features
  // that's dozens of full-tree walks per mutation batch, which is what was
  // causing the scroll/toggle jank. Now, mutation-triggered runs skip any
  // feature that's currently off, since an off feature has nothing new to
  // hide (turning it off already restored everything once, from the
  // settings-change handler, which always runs the full set).
  const FEATURES = {
    hidePremium: {
      active: (s, ctx) => s.hidePremium || ctx.onProfile,
      apply: (s, ctx) => applyPremium(s.hidePremium || ctx.onProfile),
    },
    hideAnnoying: { active: (s) => s.hideAnnoying, apply: (s) => applyAnnoying(s.hideAnnoying) },
    hideDisclaimer: { active: (s) => s.hideDisclaimer, apply: (s) => applyDisclaimer(s.hideDisclaimer) },
    hideForYou: { active: (s) => s.hideForYou, apply: (s) => applyForYou(s.hideForYou) },
    hideInfoBtn: { active: (s) => s.hideInfoBtn, apply: (s) => applyInfoBtn(s.hideInfoBtn) },
    moveFavoriteRight: {
      active: (s) => s.hideInfoBtn && s.moveFavoriteRight,
      apply: (s) => applyFavoriteRight(s.hideInfoBtn && s.moveFavoriteRight),
    },
    hideImageGenBtn: { active: (s) => s.hideImageGenBtn, apply: (s) => applyImageGenBtn(s.hideImageGenBtn) },
    hideMicBtn: { active: (s) => s.hideMicBtn, apply: (s) => applyMicBtn(s.hideMicBtn) },
    hideAutoGenBtn: { active: (s) => s.hideAutoGenBtn, apply: (s) => applyAutoGenBtn(s.hideAutoGenBtn) },
    hidePlusBtn: { active: (s) => s.hidePlusBtn, apply: (s) => applyPlusBtn(s.hidePlusBtn) },
    hideTags: { active: (s) => s.hideTags, apply: (s) => applyTags(s.hideTags) },
    hideThumbsUpBtn: { active: (s) => s.hideThumbsUpBtn, apply: (s) => applyThumbsUpBtn(s.hideThumbsUpBtn) },
    hideCreatorName: { active: (s) => s.hideCreatorName, apply: (s) => applyCreatorName(s.hideCreatorName) },
    hideCharDesc: { active: (s) => s.hideCharDesc, apply: (s) => applyCharDesc(s.hideCharDesc) },
    hideCharAvatar: { active: (s) => s.hideCharAvatar, apply: (s) => applyCharAvatar(s.hideCharAvatar) },
    hidePromoBanners: {
      active: (s) => s.hidePromoBanners,
      apply: (s) => applyHidePromoBanners(s.hidePromoBanners),
    },
    hideRegenerateBtn: {
      active: (s) => s.hideRegenerateBtn,
      apply: (s) => applyHideRegenerateBtn(s.hideRegenerateBtn),
    },
    hideNewMsgBtn: { active: (s) => s.hideNewMsgBtn, apply: (s) => applyHideNewMsgBtn(s.hideNewMsgBtn) },
    hideMsgFavoriteBtn: {
      active: (s) => s.hideMsgFavoriteBtn,
      apply: (s) => applyHideMsgFavoriteBtn(s.hideMsgFavoriteBtn),
    },
    hideReadAloudBtn: {
      active: (s) => s.hideReadAloudBtn,
      apply: (s) => applyHideReadAloudBtn(s.hideReadAloudBtn),
    },
    hideScrollTop: { active: (s) => s.hideScrollTop, apply: (s) => applyScrollTop(s.hideScrollTop) },
    openChatsNewTab: {
      active: (s) => s.openChatsNewTab,
      apply: (s) => applyOpenChatsNewTab(s.openChatsNewTab),
    },
  };
 
  function applyAll(opts = {}) {
    const ctx = { onProfile: location.pathname.startsWith('/profile') };
    const fromMutation = opts.fromMutation === true;
    for (const feature of Object.values(FEATURES)) {
      if (fromMutation && !feature.active(settings, ctx)) continue;
      feature.apply(settings, ctx);
    }
  }
 
  // ---------- Styles: Cozy Tech / Soft Aesthetic Girlie UI ----------
  const style = document.createElement('style');
  style.textContent = `
    #st-tweaks-modal-overlay {
      position: fixed; inset: 0;
      background: rgba(10, 8, 14, 0.6);
      backdrop-filter: blur(6px);
      z-index: 999999; display: flex; align-items: flex-end; justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      animation: st-fade-in 0.25s ease;
      will-change: opacity;
      color-scheme: dark;
      forced-color-adjust: none;
    }
 
    @keyframes st-fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
 
    @keyframes st-fade-out {
      from { opacity: 1; }
      to { opacity: 0; }
    }
 
    @keyframes st-pop-in {
      from { transform: translateY(100%); }
      to { transform: translateY(0); }
    }
 
    @keyframes st-pop-out {
      from { transform: translateY(0); }
      to { transform: translateY(100%); }
    }
 
    /* Static frame: holds the blur/border/glow. Never scrolls, so the
       (expensive) backdrop-filter + shadows are painted once and left
       alone instead of being recomputed every scroll frame. */
    #st-tweaks-modal {
      position: relative;
      background: rgba(18, 16, 22, 0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: #f5eef2;
      width: 100%;
      max-width: 480px;
      max-height: 80vh;
      display: flex;
      flex-direction: column;
      border-radius: 24px 24px 0 0;
      border: 1px solid rgba(255, 130, 150, 0.15);
      border-bottom: none;
      box-shadow:
        0 -10px 40px rgba(0, 0, 0, 0.5),
        0 0 40px rgba(255, 84, 112, 0.1);
      animation: st-pop-in 0.32s cubic-bezier(0.19, 1, 0.22, 1);
      padding-bottom: env(safe-area-inset-bottom);
      contain: layout paint;
      isolation: isolate;
      will-change: transform;
    }
 
    #st-tweaks-modal.st-closing {
      animation: st-pop-out 0.2s cubic-bezier(0.4, 0, 1, 1) forwards;
    }
    #st-tweaks-modal-overlay.st-closing {
      animation: st-fade-out 0.2s ease forwards;
    }
 
    /* Scrolling body: plain background, no filters/shadows of its own,
       so the browser only has to composite a simple scrolling layer. */
    #st-tweaks-modal-body {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      padding: 22px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255, 84, 112, 0.35) transparent;
    }
 
    #st-tweaks-modal-body::-webkit-scrollbar { width: 6px; }
    #st-tweaks-modal-body::-webkit-scrollbar-thumb {
      background: rgba(255, 84, 112, 0.35);
      border-radius: 999px;
    }
 
    /* Drag handle: grab this to move the popup around (mouse or touch). */
    .st-drag-handle {
      width: 100%;
      height: 30px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: grab;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
      border-top-left-radius: 24px;
      border-top-right-radius: 24px;
    }
    .st-drag-handle::before {
      content: "";
      width: 44px;
      height: 5px;
      border-radius: 999px;
      background: rgba(255, 130, 150, 0.35);
      transition: background 0.25s ease;
    }
    .st-drag-handle:hover::before { background: rgba(255, 130, 150, 0.55); }
    .st-drag-handle:active { cursor: grabbing; }
    .st-drag-handle:active::before { background: rgba(255, 84, 112, 0.7); }
    .st-drag-handle {
      transition: opacity 0.15s ease;
    }
    .st-drag-handle.st-dragging {
      opacity: 0.65;
    }
    .st-drag-handle.st-dragging::before {
      background: rgba(255, 84, 112, 0.8);
    }
 
    #st-tweaks-modal h2 {
      margin: 0 0 4px;
      font-size: 18.5px;
      font-weight: 700;
      letter-spacing: 0.01em;
      display: flex; align-items: center; gap: 7px;
      background: linear-gradient(90deg, #ffb8c2, #ff5470 45%, #e63950);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
 
    #st-tweaks-modal .st-sub {
      color: #a89aa6;
      font-size: 12.5px;
      margin-bottom: 18px;
      letter-spacing: 0.01em;
    }
 
    .st-category {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: #ff5470;
      font-weight: 700;
      margin: 18px 0 12px;
      opacity: 0.85;
    }
    .st-category:first-of-type { margin-top: 2px; }
 
    .st-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 10px;
      margin: 0 -10px;
      border-radius: 14px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      transition: transform 0.25s ease, background-color 0.25s ease;
      will-change: transform;
      cursor: default;
    }
    .st-row:last-child { border-bottom: none; }
 
    .st-row:hover {
      transform: translateX(4px);
      background-color: rgba(255, 84, 112, 0.06);
    }
 
    .st-row-label {
      font-size: 14px;
      line-height: 1.3;
      padding-right: 12px;
      color: #f0e6ec;
    }
    .st-row-label small {
      display: block;
      color: #a79ba4;
      font-size: 11px;
      margin-top: 2px;
    }
 
    .st-switch { position: relative; width: 44px; height: 26px; flex-shrink: 0; }
    .st-switch input { opacity: 0; width: 0; height: 0; }
 
    .st-slider {
      position: absolute; cursor: pointer; inset: 0;
      background: #322c34;
      border-radius: 999px;
      transition: background 0.3s ease, box-shadow 0.3s ease;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
    }
    .st-slider::before {
      content: "";
      position: absolute; height: 20px; width: 20px; left: 3px; top: 3px;
      background: #f5eef2;
      border-radius: 50%;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }
 
    .st-switch input:checked + .st-slider {
      background: linear-gradient(135deg, #e63950, #ff5470);
      box-shadow: 0 0 9px rgba(255, 84, 112, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.15);
    }
    .st-switch input:checked + .st-slider::before {
      transform: translateX(18px);
      box-shadow: 0 0 4px rgba(255, 255, 255, 0.45);
    }
    .st-switch input:disabled + .st-slider { opacity: 0.3; cursor: not-allowed; }
 
    #st-reload-notice {
      display: none;
      align-items: center;
      gap: 8px;
      margin-top: 16px;
      padding: 11px 13px;
      border-radius: 14px;
      background: rgba(255, 84, 112, 0.1);
      border: 1px solid rgba(255, 84, 112, 0.25);
      color: #ff8fa3;
      font-size: 12.5px;
      line-height: 1.4;
    }
 
    #st-confirm-yes {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
 
    #st-tweaks-close {
      margin-top: 18px;
      width: 100%;
      padding: 11px;
      border: none;
      border-radius: 16px;
      background: linear-gradient(135deg, #e63950, #ff5470);
      color: #fff;
      font-weight: 700;
      font-size: 14px;
      cursor: pointer;
      box-shadow: 0 6px 20px rgba(255, 84, 112, 0.35);
      transition: transform 0.25s ease, box-shadow 0.25s ease, filter 0.25s ease;
    }
    #st-tweaks-close:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 26px rgba(255, 84, 112, 0.5);
      filter: brightness(1.05);
    }
    #st-tweaks-close:active {
      transform: translateY(0);
      box-shadow: 0 4px 14px rgba(255, 84, 112, 0.4);
    }
 
    #st-tweaks-credit {
      margin-top: 12px;
      text-align: right;
      font-size: 11px;
      color: #8f8390;
    }
 
    /* ---- Reset all button + confirmation loader + toast ---- */
    .st-btn-row {
      display: flex;
      gap: 10px;
      margin-top: 18px;
    }
    .st-btn-row #st-tweaks-close { margin-top: 0; flex: 1.4; }
 
    #st-reset-all-btn {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 11px;
      border-radius: 16px;
      border: 1px solid rgba(255, 84, 112, 0.35);
      background: rgba(255, 84, 112, 0.08);
      color: #ff8fa3;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      transition: background 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
    }
    #st-reset-all-btn:hover {
      background: rgba(255, 84, 112, 0.16);
      border-color: rgba(255, 84, 112, 0.55);
    }
    #st-reset-all-btn:active { transform: translateY(1px); }
 
    #st-reset-overlay {
      position: fixed; inset: 0;
      background: rgba(10, 8, 14, 0.65);
      backdrop-filter: blur(4px);
      z-index: 1000001;
      display: flex; align-items: center; justify-content: center;
      animation: st-fade-in 0.2s ease;
      color-scheme: dark;
      forced-color-adjust: none;
    }
    #st-reset-overlay.st-closing { animation: st-fade-out 0.2s ease forwards; }
    #st-reset-box {
      background: rgba(24, 20, 26, 0.96);
      border: 1px solid rgba(255, 130, 150, 0.18);
      border-radius: 20px;
      padding: 30px 34px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
    }
 
    #st-toast {
      position: fixed;
      left: 50%;
      bottom: 28px;
      transform: translateX(-50%) translateY(12px);
      background: rgba(24, 20, 26, 0.96);
      border: 1px solid rgba(255, 84, 112, 0.35);
      color: #f5eef2;
      padding: 12px 18px;
      border-radius: 14px;
      font-size: 13px;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
      z-index: 1000002;
      opacity: 0;
      transition: opacity 0.25s ease, transform 0.25s ease;
      color-scheme: dark;
      forced-color-adjust: none;
    }
    #st-toast.st-show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }
 
    #st-confirm-overlay {
      position: fixed; inset: 0;
      background: rgba(10, 8, 14, 0.65);
      backdrop-filter: blur(4px);
      z-index: 1000000;
      display: flex; align-items: center; justify-content: center;
      animation: st-fade-in 0.2s ease;
      color-scheme: dark;
      forced-color-adjust: none;
    }
    #st-confirm-box {
      background: rgba(18, 16, 22, 0.92);
      backdrop-filter: blur(12px);
      color: #f5eef2;
      padding: 22px;
      border-radius: 20px;
      width: min(300px, 90vw);
      text-align: center;
      font-family: inherit;
      border: 1px solid rgba(255, 130, 150, 0.15);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), 0 0 60px rgba(255, 84, 112, 0.1);
      animation: st-pop-in 0.25s cubic-bezier(0.19, 1, 0.22, 1);
    }
    #st-confirm-box p { margin: 0 0 16px; font-size: 14px; white-space: pre-line; color: #f0e6ec; }
    #st-confirm-box .st-confirm-btns { display: flex; gap: 10px; }
    #st-confirm-box button {
      flex: 1; padding: 10px; border: none; border-radius: 12px;
      cursor: pointer; font-weight: 700; font-size: 13px;
      transition: all 0.3s ease;
    }
    #st-confirm-yes {
      background: linear-gradient(135deg, #e63950, #ff5470);
      color: white;
      box-shadow: 0 4px 16px rgba(255, 84, 112, 0.35);
    }
    #st-confirm-yes:hover { filter: brightness(1.08); transform: translateY(-1px); }
    #st-confirm-no {
      background: rgba(255, 255, 255, 0.06);
      color: #f0e6ec;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    #st-confirm-no:hover { background: rgba(255, 255, 255, 0.1); }
 
    /* ---- Show Excluded Filters popup ---- */
    #st-excluded-overlay {
      position: fixed; inset: 0;
      background: rgba(10, 8, 14, 0.65);
      backdrop-filter: blur(4px);
      z-index: 1000000;
      display: flex; align-items: center; justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      animation: st-fade-in 0.2s ease;
    }
    #st-excluded-box {
      background: rgba(18, 16, 22, 0.92);
      backdrop-filter: blur(12px);
      color: #f5eef2;
      padding: 22px;
      border-radius: 20px;
      width: min(340px, 90vw);
      max-height: 70vh;
      overflow-y: auto;
      text-align: left;
      border: 1px solid rgba(255, 130, 150, 0.15);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5), 0 0 60px rgba(255, 84, 112, 0.1);
      animation: st-pop-in 0.32s cubic-bezier(0.32, 1.45, 0.42, 1);
    }
    #st-excluded-box h3 {
      margin: 0 0 14px;
      font-size: 15.5px;
      font-weight: 700;
      background: linear-gradient(90deg, #ffb8c2, #ff5470 45%, #e63950);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }
    #st-excluded-meta {
      margin: -8px 0 16px;
      font-size: 11.5px;
      color: #8f8390;
    }
    #st-excluded-tags {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 18px;
    }
    .st-excluded-tag {
      padding: 6px 12px;
      border-radius: 999px;
      background: rgba(255, 84, 112, 0.12);
      border: 1px solid rgba(255, 84, 112, 0.3);
      color: #ff8fa3;
      font-size: 12.5px;
      font-weight: 600;
      white-space: nowrap;
    }
    .st-excluded-empty {
      color: #a79ba4;
      font-size: 13px;
      margin: 0 0 18px;
    }
 
    /* ---- Loading spinner (plays for a beat before the tags appear) ---- */
    .st-excluded-loading-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px 0 22px;
    }
    .st-loader-container {
      position: relative;
      width: 64px;
      height: 64px;
      animation: st-rotate-group 2s linear infinite;
    }
    .st-star-wrapper {
      position: absolute;
      top: 0; left: 0;
      width: 100%; height: 100%;
    }
    .st-star-1 { transform: rotate(0deg);   color: #ff5470; filter: drop-shadow(0 0 6px rgba(255, 84, 112, 0.8)); }
    .st-star-2 { transform: rotate(90deg);  color: #fdfd96; filter: drop-shadow(0 0 6px rgba(253, 253, 150, 0.8)); }
    .st-star-3 { transform: rotate(180deg); color: #cbaacb; filter: drop-shadow(0 0 6px rgba(203, 170, 203, 0.8)); }
    .st-star-4 { transform: rotate(270deg); color: #a2e1db; filter: drop-shadow(0 0 6px rgba(162, 225, 219, 0.8)); }
    .st-star {
      position: absolute;
      top: 0; left: 50%;
      width: 16px; height: 16px;
      margin-left: -8px;
      background-color: currentColor;
      clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
      animation: st-pulse-in-out 1.5s ease-in-out infinite;
    }
    @keyframes st-pulse-in-out {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(23px) scale(0.8); }
    }
    @keyframes st-rotate-group {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .st-loading-label {
      margin: 14px 0 0;
      font-size: 12.5px;
      color: #c9b8c2;
      letter-spacing: 0.02em;
    }
    #st-excluded-close {
      width: 100%;
      padding: 10px;
      border: none;
      border-radius: 14px;
      background: linear-gradient(135deg, #e63950, #ff5470);
      color: #fff;
      font-weight: 700;
      font-size: 13.5px;
      cursor: pointer;
      transition: transform 0.2s ease, filter 0.2s ease;
    }
    #st-excluded-close:hover { filter: brightness(1.06); transform: translateY(-1px); }
 
    /* ---- Generic small action button used inside settings rows ---- */
    .st-action-btn {
      flex-shrink: 0;
      padding: 7px 14px;
      border-radius: 999px;
      background: rgba(255, 84, 112, 0.14);
      color: #ff8fa3;
      font-size: 12.5px;
      font-weight: 700;
      cursor: pointer;
      border: 1px solid rgba(255, 84, 112, 0.3);
      transition: background 0.25s ease, transform 0.2s ease, color 0.25s ease;
    }
    .st-action-btn:hover {
      background: rgba(255, 84, 112, 0.24);
      color: #fff;
      transform: translateY(-1px);
    }
    .st-action-btn:active { transform: translateY(0); }
  `;
  document.head.appendChild(style);
 
  // ---------- UI builders ----------
  const dependentRows = []; // { key, dependsOn, input }
 
  function refreshDependents() {
    dependentRows.forEach(({ key, dependsOn, input }) => {
      const enabled = !!settings[dependsOn];
      input.disabled = !enabled;
      if (!enabled && settings[key]) {
        settings[key] = false;
        input.checked = false;
        saveSettings(settings);
        applyAll();
      }
    });
  }
 
  function makeRow(key, label, subLabel, opts = {}) {
    const row = document.createElement('div');
    row.className = opts.subRow ? 'st-row st-subrow' : 'st-row';
    row.dataset.settingKey = key;
 
    const labelWrap = document.createElement('div');
    labelWrap.className = 'st-row-label';
    labelWrap.textContent = label;
    if (subLabel) {
      const small = document.createElement('small');
      small.textContent = subLabel;
      labelWrap.appendChild(small);
    }
 
    const switchWrap = document.createElement('label');
    switchWrap.className = 'st-switch';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!settings[key];
    if (opts.disabled) input.disabled = true;
    if (opts.dependsOn) {
      input.disabled = input.disabled || !settings[opts.dependsOn];
      dependentRows.push({ key, dependsOn: opts.dependsOn, input });
    }
    const slider = document.createElement('span');
    slider.className = 'st-slider';
    switchWrap.appendChild(input);
    switchWrap.appendChild(slider);
 
    input.addEventListener('change', () => {
      if (opts.confirmOn && input.checked) {
        input.checked = false;
        showConfirm(opts.confirmText || 'Are you sure?', () => {
          settings[key] = true;
          input.checked = true;
          saveSettings(settings);
          applyAll();
          refreshDependents();
        });
        return;
      }
      settings[key] = input.checked;
      saveSettings(settings);
      applyAll();
      refreshDependents();
    });
 
    row.appendChild(labelWrap);
    row.appendChild(switchWrap);
    return row;
  }
 
  function makeActionRow(label, subLabel, buttonLabel, onClick) {
    const row = document.createElement('div');
    row.className = 'st-row';
 
    const labelWrap = document.createElement('div');
    labelWrap.className = 'st-row-label';
    labelWrap.textContent = label;
    if (subLabel) {
      const small = document.createElement('small');
      small.textContent = subLabel;
      labelWrap.appendChild(small);
    }
 
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'st-action-btn';
    btn.textContent = buttonLabel;
    btn.addEventListener('click', onClick);
 
    row.appendChild(labelWrap);
    row.appendChild(btn);
    return row;
  }
 
  function makeDismissible(handle, target, overlay, onDismiss) {
    let dragging = false;
    let startY = 0;
    let currentDy = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0; // px/ms, downward positive
    let rafPending = false;
    let pendingClientY = null;
    const DISMISS_DISTANCE = 120; // px
    const DISMISS_VELOCITY = 0.6; // px/ms (a quick flick down)
 
    // The actual style writes are batched into a single requestAnimationFrame
    // per tick instead of running once per raw pointermove event (which can
    // fire far more often than the display refreshes, especially on
    // high-polling-rate mice/trackpads). We also fade the overlay via
    // `opacity` instead of recomputing its `background` rgba() on every
    // move: opacity is compositor-only, while rewriting background forces
    // the browser to repaint the whole blurred backdrop-filter layer on
    // every single move event, which is the main thing that was making the
    // drag-to-dismiss gesture feel choppy.
    function processMove() {
      rafPending = false;
      if (!dragging || pendingClientY === null) return;
      const dy = Math.max(0, pendingClientY - startY); // dragging up does nothing
      currentDy = dy;
      target.style.transform = `translateY(${dy}px)`;
 
      const now = performance.now();
      if (lastT) {
        const dt = now - lastT;
        if (dt > 0) velocity = (pendingClientY - lastY) / dt;
      }
      lastY = pendingClientY;
      lastT = now;
    }
 
    function onPointerMove(e) {
      if (!dragging) return;
      pendingClientY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(processMove);
      }
    }
 
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      handle.classList.remove('st-dragging');
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', endDrag);
      document.removeEventListener('pointercancel', endDrag);
 
      const shouldDismiss = currentDy > DISMISS_DISTANCE || velocity > DISMISS_VELOCITY;
 
      if (shouldDismiss) {
        target.style.transition = 'transform 0.2s ease-in';
        target.style.transform = `translateY(${window.innerHeight}px)`;
        overlay.style.transition = 'opacity 0.2s ease';
        overlay.style.opacity = '0';
        setTimeout(onDismiss, 200);
      } else {
        target.style.transition = 'transform 0.28s cubic-bezier(0.19, 1, 0.22, 1)';
        target.style.transform = 'translateY(0)';
        overlay.style.transition = 'opacity 0.25s ease';
        overlay.style.opacity = '1';
      }
      currentDy = 0;
      velocity = 0;
      lastT = 0;
      pendingClientY = null;
    }
 
    handle.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      startY = e.clientY;
      lastY = e.clientY;
      lastT = performance.now();
      velocity = 0;
      target.style.transition = 'none';
      overlay.style.transition = 'none';
      handle.classList.add('st-dragging');
      try { handle.setPointerCapture(e.pointerId); } catch {}
      document.addEventListener('pointermove', onPointerMove);
      document.addEventListener('pointerup', endDrag);
      document.addEventListener('pointercancel', endDrag);
      e.preventDefault();
    });
  }
 
  function showConfirm(text, onYes) {
    const overlay = document.createElement('div');
    overlay.id = 'st-confirm-overlay';
    overlay.innerHTML = `
      <div id="st-confirm-box">
        <p>${text}</p>
        <div class="st-confirm-btns">
          <button id="st-confirm-yes">${icon('check', 'margin-right:5px;vertical-align:-1px;')}Yes</button>
          <button id="st-confirm-no">No</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector('#st-confirm-yes').addEventListener('click', () => {
      overlay.remove();
      onYes();
    });
    overlay.querySelector('#st-confirm-no').addEventListener('click', () => overlay.remove());
  }
 
  // ---------- Toast ----------
  function showToast(message) {
    document.querySelectorAll('#st-toast').forEach((t) => t.remove());
    const toast = document.createElement('div');
    toast.id = 'st-toast';
    toast.innerHTML = `${icon('check', 'color:#8ce8b0;')}<span>${message}</span>`;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('st-show'));
    setTimeout(() => {
      toast.classList.remove('st-show');
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }
 
  // ---------- Reset all settings ----------
  function resetAllSettings(body) {
    const overlay = document.createElement('div');
    overlay.id = 'st-reset-overlay';
    overlay.innerHTML = `
      <div id="st-reset-box">
        <div class="st-excluded-loading-wrap">
          <div class="st-loader-container">
            <div class="st-star-wrapper st-star-1"><div class="st-star"></div></div>
            <div class="st-star-wrapper st-star-2"><div class="st-star"></div></div>
            <div class="st-star-wrapper st-star-3"><div class="st-star"></div></div>
            <div class="st-star-wrapper st-star-4"><div class="st-star"></div></div>
          </div>
          <p class="st-loading-label">Resetting settings...</p>
        </div>
      </div>`;
    document.body.appendChild(overlay);
 
    const MIN_LOADING_MS = 1300;
    setTimeout(() => {
      settings = { ...DEFAULTS };
      saveSettings(settings);
      applyAll();
 
      body.querySelectorAll('input[type="checkbox"]').forEach((input) => {
        input.checked = false;
      });
      refreshDependents();
 
      overlay.classList.add('st-closing');
      setTimeout(() => overlay.remove(), 200);
 
      showToast('Settings have been reset.');
    }, MIN_LOADING_MS);
  }
 
  function closeModalAnimated(overlay, modal) {
    if (overlay.dataset.closing) return;
    overlay.dataset.closing = '1';
    overlay.classList.add('st-closing');
    modal.classList.add('st-closing');
    setTimeout(() => overlay.remove(), 200);
  }
 
  function openModal() {
    dependentRows.length = 0;
    const overlay = document.createElement('div');
    overlay.id = 'st-tweaks-modal-overlay';
    const modal = document.createElement('div');
    modal.id = 'st-tweaks-modal';
    modal.innerHTML = `<div class="st-drag-handle" id="st-drag-handle"></div>
    <div style="padding:22px 22px 0;flex-shrink:0;">
      <h2>${icon('sparkles', 'margin-right:2px;color:#ff5470;')}SpicyChat+ Tweaks</h2>
      <div class="st-sub">Clean up the SpicyChat.ai interface, cozy style</div>
    </div>`;
 
    const body = document.createElement('div');
    body.id = 'st-tweaks-modal-body';
 
    const generalHeader = document.createElement('div');
    generalHeader.className = 'st-category';
    generalHeader.textContent = 'General';
    body.appendChild(generalHeader);
 
    body.appendChild(makeRow('hidePremium', 'Hide premium upsell banners', 'Removes the promo carousel and Get Premium button'));
    body.appendChild(makeRow('hideAnnoying', 'Hide clutter elements', 'SNS icons, Android download promo, footer text'));
    body.appendChild(makeRow('hideForYou', 'Remove "For You" tag'));
    body.appendChild(makeRow('hideInfoBtn', 'Remove the "i" info button'));
    body.appendChild(
      makeRow('moveFavoriteRight', 'Move favorite icon to the right', 'Requires the "i" info button to be hidden', {
        dependsOn: 'hideInfoBtn',
      })
    );
    body.appendChild(
      makeRow('openChatsNewTab', 'Open chats in a new tab', 'Main page only · chat cards open in a new tab instead of replacing this one')
    );
    body.appendChild(makeRow('hideScrollTop', 'Hide "Scroll to Top" button'));
    body.appendChild(
      makeActionRow('Show Excluded Filters', 'Main page only · lists your blocked tags', 'View', showExcludedFilters)
    );
 
    const chatHeader = document.createElement('div');
    chatHeader.className = 'st-category';
    chatHeader.textContent = 'Chat';
    body.appendChild(chatHeader);
 
    body.appendChild(
      makeRow('hideDisclaimer', 'Hide fiction disclaimer', 'Not recommended · only on chat pages', {
        confirmOn: true,
        confirmText: "Are you sure?\nWe don't recommend it.",
      })
    );
    body.appendChild(makeRow('hideImageGenBtn', 'Hide image generation button'));
    body.appendChild(makeRow('hideMicBtn', 'Hide voice message button'));
    body.appendChild(makeRow('hideAutoGenBtn', 'Hide AI reply suggestions button'));
    body.appendChild(makeRow('hidePlusBtn', 'Hide the "+" attachment button'));
    body.appendChild(makeRow('hideTags', 'Hide character tags', 'Female, MalePOV, NSFW, etc.'));
    body.appendChild(makeRow('hideThumbsUpBtn', 'Hide "Like this chat" button'));
    body.appendChild(makeRow('hideCreatorName', 'Hide creator username'));
    body.appendChild(makeRow('hideCharDesc', 'Hide character description'));
    body.appendChild(makeRow('hideCharAvatar', 'Hide large character avatar'));
    body.appendChild(
      makeRow('hidePromoBanners', 'Hide promotion/alert banners', 'Hides upgrade & context-limit popups while chatting')
    );
 
    const msgActionsHeader = document.createElement('div');
    msgActionsHeader.className = 'st-category';
    msgActionsHeader.textContent = 'AI Message Actions';
    body.appendChild(msgActionsHeader);
 
    body.appendChild(makeRow('hideRegenerateBtn', 'Hide regenerate button'));
    body.appendChild(makeRow('hideNewMsgBtn', 'Hide new message button'));
    body.appendChild(makeRow('hideMsgFavoriteBtn', 'Hide message favorite button'));
    body.appendChild(makeRow('hideReadAloudBtn', 'Hide read aloud button'));
 
    const notice = document.createElement('div');
    notice.id = 'st-reload-notice';
    notice.innerHTML = `${icon('refresh')}<span>Refresh the page to fully apply this change.</span>`;
    body.appendChild(notice);
 
    // Only nudge toward a refresh for settings whose target elements can be
    // fully re-rendered by the site itself (carousel, avatar, persona block).
    // Everything else re-applies live via the MutationObserver, so there's
    // nothing to fix by refreshing and no reason to show the notice.
    body.addEventListener('change', (e) => {
      const input = e.target;
      if (!input || !input.matches('input[type="checkbox"]')) return;
      const row = input.closest('.st-row');
      const key = row ? row.dataset.settingKey : null;
      if (key && RELOAD_RECOMMENDED_KEYS.has(key)) {
        notice.style.display = 'flex';
      }
    });
 
    const btnRow = document.createElement('div');
    btnRow.className = 'st-btn-row';
 
    const resetBtn = document.createElement('button');
    resetBtn.id = 'st-reset-all-btn';
    resetBtn.type = 'button';
    resetBtn.innerHTML = `${icon('rotateCcw')}<span>Reset all</span>`;
    resetBtn.addEventListener('click', () => {
      showConfirm('Reset all settings to default?\nThis can\'t be undone.', () => resetAllSettings(body));
    });
    btnRow.appendChild(resetBtn);
 
    const closeBtn = document.createElement('button');
    closeBtn.id = 'st-tweaks-close';
    closeBtn.textContent = 'Done';
    closeBtn.addEventListener('click', () => closeModalAnimated(overlay, modal));
    btnRow.appendChild(closeBtn);
 
    body.appendChild(btnRow);
 
    const credit = document.createElement('div');
    credit.id = 'st-tweaks-credit';
    credit.innerHTML = `Made with ${icon('heart', 'color:#ff5470;margin:0 3px;')} by @Kyo`;
    body.appendChild(credit);
 
    modal.appendChild(body);
    overlay.appendChild(modal);
    makeDismissible(modal.querySelector('#st-drag-handle'), modal, overlay, () => {
      overlay.dataset.closing = '1'; // drag-dismiss already animated itself out; just detach
      overlay.remove();
    });
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModalAnimated(overlay, modal);
    });
    document.body.appendChild(overlay);
  }
 
  // ---------- Sidebar entry button ----------
  function injectSidebarButton() {
    if (document.getElementById('st-tweaks-sidebar-btn')) return;
 
    const homeLink = Array.from(document.querySelectorAll('a[href="/"]')).find((a) => a.querySelector('button'));
    if (!homeLink || !homeLink.parentElement) return;
 
    const container = document.createElement('div');
    container.className = 'w-full';
    container.id = 'st-tweaks-sidebar-btn';
    container.innerHTML = `
      <button class="w-full flex items-center gap-2 px-2.5 h-10 justify-between rounded-md cursor-pointer bg-transparent text-gray-12 dark:text-gray-12 hover:bg-gray-4 dark:hover:bg-gray-5">
        <div class="flex items-center gap-2">
          <span style="font-size:18px; line-height:1;">🌶️</span>
          <p class="font-sans text-label-lg font-medium text-left truncate">SpicyChat+ | Tweaks</p>
        </div>
      </button>`;
    container.querySelector('button').addEventListener('click', openModal);
 
    homeLink.parentElement.insertBefore(container, homeLink.nextSibling);
  }
 
  // ---------- Init + SPA observer (debounced) ----------
  let debounceTimer = null;
  function scheduleUpdate() {
    if (debounceTimer) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      injectSidebarButton();
      applyAll({ fromMutation: true });
    }, 150);
  }
 
  injectSidebarButton();
  applyAll();
 
  // Ignore mutations that originate from our own UI (the settings modal,
  // confirm dialogs, the reset-loading overlay, toasts). Opening/closing
  // any of these appends or removes DOM nodes directly on <body>, which
  // would otherwise re-trigger a full scheduleUpdate() cycle for no
  // reason, since none of that DOM belongs to the site itself.
  function isOwnUiNode(node) {
    if (!node || node.nodeType !== 1 || typeof node.closest !== 'function') return false;
    return !!node.closest(
      '#st-tweaks-modal-overlay, #st-confirm-overlay, #st-reset-overlay, #st-toast, #st-tweaks-sidebar-btn'
    );
  }
 
  const observer = new MutationObserver((mutations) => {
    const relevant = mutations.some((m) => !isOwnUiNode(m.target));
    if (relevant) scheduleUpdate();
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
