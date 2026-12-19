window.__ModuleLoader__.load({
  id: '@krabs-aak/dsh-dialog-width',
  factory(require) {
    const React = require('react');
    const { createElement: h, useState, useEffect, useRef, useCallback } = React;

    // ---- Settings store (localStorage-backed, own observable) ----
    const STORE_KEY = 'dsh.dialogWidth.settings';
    const CONTENT_MIN = 640;
    const CONTENT_EDGE_BUDGET = 176;
    const FIXED_PRESETS = [720, 960, 1200];
    const DEFAULTS = { mode: 'auto', ratio: 0.72, minWidth: 640, fixedWidth: 720 };

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

    function readSettings() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
      } catch {
        return { ...DEFAULTS };
      }
    }

    const store = {
      _value: readSettings(),
      _listeners: new Set(),
      getSnapshot() { return this._value; },
      subscribe(fn) {
        this._listeners.add(fn);
        return () => { this._listeners.delete(fn); };
      },
      set(patch) {
        this._value = { ...this._value, ...patch };
        try { window.localStorage.setItem(STORE_KEY, JSON.stringify(this._value)); } catch {}
        for (const fn of Array.from(this._listeners)) fn();
      },
    };

    // ---- Width resolution ----
    function resolveWidth(columnWidth, s) {
      if (s.mode === 'default') return null;
      const max = Math.max(CONTENT_MIN, columnWidth - CONTENT_EDGE_BUDGET);
      if (s.mode === 'fixed') return clamp(Number(s.fixedWidth) || CONTENT_MIN, CONTENT_MIN, max);
      const ratio = clamp(Number(s.ratio) || 0.72, 0.2, 1);
      const wanted = Math.max(Number(s.minWidth) || CONTENT_MIN, columnWidth * ratio);
      return Math.min(wanted, max);
    }

    // Write the host-owned input variable. The conversation stylesheet derives
    // `--dsh-chat-content-width` and recomputes the composer max width from it,
    // so the end reserve and composer stay in sync with the dialog width.
    function applyWidth(body, s) {
      const w = resolveWidth(body.offsetWidth, s);
      if (w === null) body.style.removeProperty('--dsh-chat-user-width');
      else body.style.setProperty('--dsh-chat-user-width', w + 'px');
    }

    // ---- Width engine (global: tracks the conversation body across sessions) ----
    function installEngine() {
      const mo = new MutationObserver(scan);
      let body = null;
      let ro = null;
      const unsub = store.subscribe(() => { if (body) applyWidth(body, store.getSnapshot()); });
      function scan() {
        // The Conversation body node is stable across session switches (React
        // reuses the same element); skip the querySelector while it is mounted.
        if (body && body.isConnected) return;
        const next = document.querySelector('[data-conversation-content]');
        if (next === body) return;
        if (ro) { ro.disconnect(); ro = null; }
        body = next;
        if (body) {
          ro = new ResizeObserver(() => { if (body) applyWidth(body, store.getSnapshot()); });
          ro.observe(body, { box: 'border-box' });
          applyWidth(body, store.getSnapshot());
        }
      }
      mo.observe(document.documentElement, { childList: true, subtree: true });
      scan();
      return () => { mo.disconnect(); if (ro) ro.disconnect(); unsub(); };
    }

    // ---- Styling (theme tokens from the runtime) ----
    const HIDE_HANDLES = '[data-width-handle]{display:none!important}';
    const CSS = `
      .dsww { position: relative; display: inline-flex; }
      .dsww-btn {
        display: inline-flex; align-items: center; justify-content: center;
        width: 28px; height: 28px; padding: 0; border: none;
        border-radius: var(--dsw-radius-md, 6px);
        background: transparent; color: var(--dsw-alias-label-secondary);
        cursor: pointer;
      }
      .dsww-btn:hover {
        background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1));
        color: var(--dsw-alias-label-primary);
      }
      .dsww-btn-open { color: var(--dsw-alias-brand-primary); }
      .dsww-pop {
        position: absolute; top: calc(100% + 8px); right: 0; z-index: 1000;
        width: 240px; padding: 12px;
        background: var(--dsw-menu-surface-fill, var(--dsw-alias-bg-layer-1));
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: var(--dsw-radius-lg, 10px);
        box-shadow: var(--dsw-shadow-lv3, 0 8px 24px rgba(0,0,0,0.18));
        display: flex; flex-direction: column; gap: 10px;
      }
      .dsww-pop-title { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
      .dsww-seg { display: flex; gap: 4px; padding: 3px; background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-layer-2)); border-radius: var(--dsw-radius-md, 6px); }
      .dsww-seg-btn {
        flex: 1; padding: 5px 0; border: none; border-radius: var(--dsw-radius-sm, 4px);
        background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: pointer;
      }
      .dsww-seg-btn-on {
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
        font-weight: 500; box-shadow: 0 1px 2px rgba(0,0,0,0.12);
      }
      .dsww-row { display: flex; flex-direction: column; gap: 6px; }
      .dsww-label { font-size: 12px; color: var(--dsw-alias-label-secondary); }
      .dsww-row input[type='range'] { width: 100%; accent-color: var(--dsw-alias-brand-primary); }
      .dsww-presets { display: flex; gap: 6px; }
      .dsww-preset {
        flex: 1; padding: 6px 0; border: 1px solid var(--dsw-alias-border-l1);
        border-radius: var(--dsw-radius-md, 6px); background: transparent;
        color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: pointer;
      }
      .dsww-preset:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1)); }
      .dsww-preset-on { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
      .dsww-hint { margin: 0; font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.5; }
    `;

    function Icon() {
      return h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, 'aria-hidden': true },
        h('path', { d: 'M2.5 3.5v9', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M13.5 3.5v9', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' }),
        h('path', { d: 'M2.5 8h8m0 0L8 5.5m2.5 2.5L8 10.5', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' }),
      );
    }

    const LOCALES = {
      zh: {
        title: '对话框宽度',
        panelLabel: '对话框宽度设置',
        modeLabel: '宽度模式',
        modeAuto: '自适应',
        modeFixed: '固定',
        modeDefault: '默认',
        ratioLabel: '占用比例 {value}%',
        minWidthLabel: '最小宽度 {value}px',
        fixedWidthLabel: '自定义宽度 {value}px',
        defaultHint: '跟随系统默认，可拖动消息边缘手动调整宽度。',
      },
      en: {
        title: 'Dialog width',
        panelLabel: 'Dialog width settings',
        modeLabel: 'Width mode',
        modeAuto: 'Adaptive',
        modeFixed: 'Fixed',
        modeDefault: 'Default',
        ratioLabel: 'Width ratio {value}%',
        minWidthLabel: 'Minimum width {value}px',
        fixedWidthLabel: 'Custom width {value}px',
        defaultHint: 'Follows the system default; drag the message edge to adjust the width manually.',
      },
      ja: {
        title: 'ダイアログ幅',
        panelLabel: 'ダイアログ幅の設定',
        modeLabel: '幅モード',
        modeAuto: '自動調整',
        modeFixed: '固定',
        modeDefault: 'デフォルト',
        ratioLabel: '占有割合 {value}%',
        minWidthLabel: '最小幅 {value}px',
        fixedWidthLabel: 'カスタム幅 {value}px',
        defaultHint: 'システム既定に従います。メッセージの端をドラッグして幅を調整できます。',
      },
    };

    const MODES = [
      { id: 'auto', key: 'modeAuto' },
      { id: 'fixed', key: 'modeFixed' },
      { id: 'default', key: 'modeDefault' },
    ];

    function WidthControl({ t }) {
      const [snap, setSnap] = useState(store.getSnapshot());
      const [open, setOpen] = useState(false);
      const rootRef = useRef(null);

      useEffect(() => store.subscribe(() => setSnap(store.getSnapshot())), []);

      useEffect(() => {
        if (!open) return;
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        const onDown = (e) => {
          if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('mousedown', onDown);
        return () => {
          document.removeEventListener('keydown', onKey);
          document.removeEventListener('mousedown', onDown);
        };
      }, [open]);

      const patch = useCallback((p) => store.set(p), []);
      const hiding = snap.mode !== 'default';

      return h('div', { className: 'dsww', ref: rootRef },
        h('style', null, CSS + (hiding ? HIDE_HANDLES : '')),
        h('button', {
          type: 'button',
          className: 'dsww-btn' + (open ? ' dsww-btn-open' : ''),
          'aria-label': t('title'),
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          title: t('title'),
          onClick: () => setOpen(v => !v),
        }, h(Icon)),
        open && h('div', { className: 'dsww-pop', role: 'dialog', 'aria-label': t('panelLabel') },
          h('div', { className: 'dsww-pop-title' }, t('title')),
          h('div', { className: 'dsww-seg', role: 'group', 'aria-label': t('modeLabel') },
            MODES.map(mode => h('button', {
              key: mode.id,
              type: 'button',
              className: 'dsww-seg-btn' + (snap.mode === mode.id ? ' dsww-seg-btn-on' : ''),
              'aria-pressed': snap.mode === mode.id,
              onClick: () => patch({ mode: mode.id }),
            }, t(mode.key))),
          ),
          snap.mode === 'auto' && h('div', { className: 'dsww-row' },
            h('label', { className: 'dsww-label' }, t('ratioLabel', { value: Math.round(snap.ratio * 100) })),
            h('input', {
              type: 'range', min: 40, max: 100, step: 1,
              value: Math.round(snap.ratio * 100),
              onChange: (e) => patch({ ratio: Number(e.target.value) / 100 }),
            }),
            h('label', { className: 'dsww-label' }, t('minWidthLabel', { value: snap.minWidth })),
            h('input', {
              type: 'range', min: 400, max: 1200, step: 20,
              value: snap.minWidth,
              onChange: (e) => patch({ minWidth: Number(e.target.value) }),
            }),
          ),
          snap.mode === 'fixed' && h('div', { className: 'dsww-row' },
            h('div', { className: 'dsww-presets' },
              FIXED_PRESETS.map(p => h('button', {
                key: p,
                type: 'button',
                className: 'dsww-preset' + (snap.fixedWidth === p ? ' dsww-preset-on' : ''),
                onClick: () => patch({ fixedWidth: p }),
              }, p + 'px')),
            ),
            h('label', { className: 'dsww-label' }, t('fixedWidthLabel', { value: snap.fixedWidth })),
            h('input', {
              type: 'range', min: 640, max: 1400, step: 20,
              value: snap.fixedWidth,
              onChange: (e) => patch({ fixedWidth: Number(e.target.value) }),
            }),
          ),
          snap.mode === 'default' && h('p', { className: 'dsww-hint' }, t('defaultHint')),
        ),
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('dshDialogWidth', LOCALES), 'dialog-width: dictionaries');
        ctx.effect(installEngine);
        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities',
          id: 'dsh-dialog-width',
          order: 0,
          registrant: 'dsh-dialog-width',
          locale: 'dshDialogWidth',
        }, WidthControl));
      },
    };
  },
});
