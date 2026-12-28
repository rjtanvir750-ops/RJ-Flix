/* RJ Flix — Smart Browser (Multi-tab, Incognito, Bookmarks, History, Stream Detector) */
window.RJBrowser = (() => {
  let tabs = [{ id: 'tab_1', title: 'New Tab', url: '', incognito: false }];
  let activeTabId = 'tab_1';

  function currentTab() {
    return tabs.find((t) => t.id === activeTabId) || tabs[0];
  }

  function normalizeUrl(input) {
    const raw = (input || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^[\w-]+(\.[\w-]+)+/.test(raw) && !raw.includes(' ')) return `https://${raw}`;
    return `https://duckduckgo.com/?q=${encodeURIComponent(raw)}`;
  }

  function render() {
    const tab = currentTab();
    const tabsEl = document.getElementById('brTabs');
    const urlInput = document.getElementById('brUrlInput');
    const viewport = document.getElementById('brViewport');
    const incBtn = document.getElementById('brIncognitoBtn');
    const statusEl = document.getElementById('brStatus');

    tabsEl.innerHTML = tabs.map((t) => `
      <button class="browser-tab ${t.id === tab.id ? 'active' : ''}" data-tid="${t.id}">
        <span>${t.incognito ? '🕶️' : '🌐'} ${escapeHtml((t.title || 'New Tab').slice(0, 14))}</span>
        ${tabs.length > 1 ? `<span data-close="${t.id}" style="opacity:0.65;">✕</span>` : ''}
      </button>
    `).join('') + `<button class="browser-tab" id="brNewTabBtn">＋</button>`;

    tabsEl.querySelectorAll('[data-tid]').forEach((btn) => {
      btn.onclick = (e) => {
        const closeId = e.target.getAttribute('data-close');
        if (closeId) {
          tabs = tabs.filter((x) => x.id !== closeId);
          if (activeTabId === closeId) activeTabId = tabs[0].id;
          render();
          return;
        }
        activeTabId = btn.getAttribute('data-tid');
        render();
      };
    });

    document.getElementById('brNewTabBtn').onclick = () => {
      const nt = { id: `tab_${Date.now()}`, title: 'New Tab', url: '', incognito: RJDB.get().settings.incognitoDefault };
      tabs.push(nt);
      activeTabId = nt.id;
      render();
    };

    urlInput.value = tab.url;
    incBtn.style.background = tab.incognito ? 'rgba(0,217,255,0.22)' : '';
    viewport.classList.toggle('incognito', tab.incognito);

    if (!tab.url) {
      statusEl.textContent = tab.incognito ? 'Incognito mode active — history is not saved.' : 'Ready • Smart Stream Detector standing by.';
      const bms = RJDB.get().bookmarks;
      viewport.innerHTML = `
        <div style="padding:18px; text-align:center;">
          <div style="font-size:32px; margin-bottom:6px;">${tab.incognito ? '🕶️' : '🌐'}</div>
          <div style="font-weight:700; font-size:14px;">${tab.incognito ? 'Incognito Tab' : 'RJ Flix Smart Browser'}</div>
          <p class="muted" style="margin:6px 0 14px;">Open any website, bookmark favourites, or send media links to Smart Downloader.</p>
          <div class="grid-2" style="text-align:left;">
            ${bms.slice(0, 6).map((b) => `
              <button class="platform-chip" data-open-url="${b.url}">
                <span>🔖</span>
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(b.title)}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
      viewport.querySelectorAll('[data-open-url]').forEach((b) => {
        b.onclick = () => navigate(b.getAttribute('data-open-url'));
      });
    } else {
      const isDirectMedia = /\.(mp4|webm|m3u8|mp3|wav|ogg|m4a|pdf|zip)(\?|$)/i.test(tab.url);
      statusEl.textContent = isDirectMedia
        ? 'Media stream detected! Tap "Send to Downloader".'
        : `${tab.incognito ? 'Incognito • ' : ''}Note: Some sites block embedded iframes — use "Open External" if blank.`;
      viewport.innerHTML = `<iframe src="${tab.url}" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>`;
    }
  }

  function navigate(raw) {
    const url = normalizeUrl(raw);
    if (!url) return;
    if (RJDB.get().settings.safeBrowsing && /^http:\/\//i.test(url)) {
      RJApp.toast('Warning: Non-HTTPS link detected');
    }
    const tab = currentTab();
    tab.url = url;
    try {
      tab.title = new URL(url).hostname.replace(/^www\./, '');
    } catch {
      tab.title = 'Page';
    }
    RJDB.addBrowserHistory(tab.title, url, tab.incognito);
    render();
  }

  function init() {
    document.getElementById('brGoBtn').onclick = () => navigate(document.getElementById('brUrlInput').value);
    document.getElementById('brUrlInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') navigate(e.target.value);
    });
    document.getElementById('brReloadBtn').onclick = () => render();
    document.getElementById('brIncognitoBtn').onclick = () => {
      const t = currentTab();
      t.incognito = !t.incognito;
      RJApp.toast(t.incognito ? 'Incognito mode ON' : 'Incognito mode OFF');
      render();
    };
    document.getElementById('brBookmarkBtn').onclick = () => {
      const t = currentTab();
      if (!t.url) return RJApp.toast('Open a page first to bookmark');
      RJDB.get().bookmarks.unshift({ id: RJDB.uid('bm'), title: t.title, url: t.url, addedAt: Date.now() });
      RJDB.save();
      RJApp.toast(`Bookmarked ${t.title}`);
    };
    document.getElementById('brDetectBtn').onclick = () => {
      const t = currentTab();
      if (!t.url) return RJApp.toast('Open a URL first');
      RJApp.switchView('downloads');
      document.getElementById('dlUrlInput').value = t.url;
      RJDownloader.analyzeUrl(t.url);
    };
    document.getElementById('brExtBtn').onclick = () => {
      const t = currentTab();
      if (!t.url) return RJApp.toast('No URL loaded');
      if (window.RJNative && window.RJNative.openExternal) window.RJNative.openExternal(t.url);
      else window.open(t.url, '_blank', 'noopener');
    };
    document.getElementById('brQrBtn').onclick = () => {
      const t = currentTab();
      if (!t.url) return RJApp.toast('Open a page first to share');
      const qr = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(t.url)}`;
      RJApp.openModal('QR Code Website Share', `
        <div style="text-align:center; padding:10px;">
          <img src="${qr}" alt="QR Code" style="width:190px; height:190px; border-radius:12px; background:#fff; padding:8px;" />
          <p class="muted" style="margin-top:10px; word-break:break-all;">${escapeHtml(t.url)}</p>
          <button class="btn-primary" style="margin-top:10px;" onclick="navigator.clipboard?.writeText('${t.url.replace(/'/g, '')}'); RJApp.toast('Link copied!');">Copy Link</button>
        </div>
      `);
    };
    render();
  }

  const sniffed = [];
  function onNativeStream(url) {
    if (!url || sniffed.includes(url)) return;
    sniffed.unshift(url);
    if (sniffed.length > 30) sniffed.pop();
    const statusEl = document.getElementById('brStatus');
    if (statusEl) {
      statusEl.innerHTML = `🎬 <strong>${sniffed.length} real media stream(s) detected!</strong> <button class="btn-primary btn-sm" style="margin-left:6px;" onclick="RJBrowser.openDetectedStreams()">View</button>`;
    }
  }

  function openDetectedStreams() {
    let list = [...sniffed];
    if (window.RJNative && window.RJNative.getDetectedStreams) {
      try {
        const nativeList = JSON.parse(window.RJNative.getDetectedStreams() || '[]');
        list = [...new Set([...nativeList, ...list])];
      } catch {}
    }
    const html = list.length ? list.map((u, i) => {
      const ext = (u.match(/\.([a-z0-9]{2,5})(\?|$)/i) || [, 'mp4'])[1].toLowerCase();
      return `
        <div class="list-item">
          <div class="list-item-icon">${ext === 'mp3' || ext === 'm4a' ? '🎵' : '🎬'}</div>
          <div class="list-item-body">
            <div class="list-item-title">Stream #${i + 1} <span class="tag">${ext.toUpperCase()}</span></div>
            <div class="list-item-sub">${escapeHtml(u)}</div>
          </div>
          <button class="btn-primary btn-sm" onclick="RJDownloader.startRealDownload('${u.replace(/'/g, '')}', 'stream_${i + 1}', '${ext}'); RJApp.closeModal();">⬇</button>
        </div>
      `;
    }).join('') : `<div class="muted">No media streams intercepted yet. Browse a page with video/audio and play it once.</div>`;
    RJApp.openModal('Detected Media Streams', html);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function openSmart(raw) {
    const url = normalizeUrl(raw);
    if (!url) return;
    RJDB.addBrowserHistory(url.replace(/^https?:\/\//, '').split('/')[0], url, false);
    if (window.RJNative && typeof window.RJNative.openInAppBrowser === 'function') {
      window.RJNative.openInAppBrowser(url);
      return;
    }
    RJApp.switchView('browser');
    navigate(url);
  }

  return { init, render, navigate, openSmart, onNativeStream, openDetectedStreams };
})();
