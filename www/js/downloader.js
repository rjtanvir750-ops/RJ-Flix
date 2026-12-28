/* RJ Flix — REAL Smart Downloader & Stream Extractor (Zero Simulation) */
window.RJDownloader = (() => {
  const isNative = () => !!(window.RJNative && typeof window.RJNative.isNative === 'function' && window.RJNative.isNative());
  let pollTimer = null;
  let lastExtracted = null;
  const pendingCallbacks = {};

  function formatBytes(b) {
    if (!b || b <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.min(units.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
    return `${(b / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function sanitizeName(name, ext = 'mp4') {
    const clean = String(name || 'rjflix_media').replace(/[^a-zA-Z0-9._\- ]+/g, '_').trim().slice(0, 60);
    if (/\.[a-z0-9]{2,5}$/i.test(clean)) return clean;
    return `${clean || 'rjflix_media'}.${ext}`;
  }

  function startRealDownload(url, fileName, ext = 'mp4') {
    const cleanUrl = (url || '').trim();
    if (!cleanUrl) return RJApp.toast('Invalid media URL');
    const safeName = sanitizeName(fileName, ext);
    const mime = ext === 'mp3' ? 'audio/mpeg'
      : ext === 'm4a' ? 'audio/mp4'
      : ext === 'webm' ? 'video/webm'
      : ext === 'm3u8' ? 'application/x-mpegURL'
      : ext === 'mp4' ? 'video/mp4'
      : '*/*';

    if (isNative()) {
      const id = window.RJNative.startDownload(cleanUrl, safeName, mime);
      if (id && id !== '-1') {
        RJDB.get().downloadHistory.unshift({
          id: `nat_${id}`,
          nativeId: id,
          name: safeName,
          url: cleanUrl,
          status: 'downloading',
          createdAt: Date.now()
        });
        RJDB.save();
        startNativePoll();
        render();
      } else {
        RJApp.toast('Could not start Android download');
      }
      return;
    }

    // Web browser fallback: real browser download / direct link open
    const a = document.createElement('a');
    a.href = cleanUrl;
    a.download = safeName;
    a.target = '_blank';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();

    RJDB.get().downloadHistory.unshift({
      id: RJDB.uid('webdl'),
      name: safeName,
      url: cleanUrl,
      status: 'completed',
      completedAt: Date.now()
    });
    RJDB.save();
    render();
    RJApp.toast(`Browser download triggered: ${safeName}`);
  }

  function renderExtractBox(res) {
    const box = document.getElementById('dlAnalyzeBox');
    if (!box) return;
    lastExtracted = res;

    if (!res) {
      box.innerHTML = `<div class="muted">Paste a video, audio, TikTok, or direct file URL and tap <strong>Analyze</strong>.</div>`;
      return;
    }

    const thumbHtml = res.thumbnail
      ? `<img src="${escapeHtml(res.thumbnail)}" alt="" style="width:68px; height:48px; object-fit:cover; border-radius:8px; flex-shrink:0;" />`
      : `<div class="list-item-icon" style="width:48px; height:48px;">🎬</div>`;

    const streams = Array.isArray(res.streams) ? res.streams : [];
    const streamButtons = streams.map((s, idx) => `
      <div class="list-item" style="margin-top:8px; padding:9px 10px;">
        <div class="list-item-body">
          <div class="list-item-title">${escapeHtml(s.label || 'Media Stream')} <span class="tag">${escapeHtml((s.ext || 'mp4').toUpperCase())}</span></div>
          <div class="list-item-sub">${escapeHtml(s.quality || 'Stream')} • Real direct link</div>
        </div>
        <button class="btn-secondary btn-sm" data-play-idx="${idx}">▶</button>
        <button class="btn-primary btn-sm" data-dl-idx="${idx}">⬇ Save</button>
      </div>
    `).join('');

    box.innerHTML = `
      <div style="display:flex; gap:10px; align-items:center;">
        ${thumbHtml}
        <div style="min-width:0; flex:1;">
          <div style="font-weight:700; font-size:13px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(res.title || res.sourceUrl || 'Media Info')}</div>
          <div class="muted" style="font-size:11px;">${escapeHtml(res.author || (res.ok ? `${streams.length} downloadable stream(s) found` : 'No direct stream extracted'))}</div>
        </div>
      </div>
      ${streamButtons}
      ${res.note ? `<div class="muted" style="margin-top:8px; font-size:11px; color:var(--warning);">${escapeHtml(res.note)}</div>` : ''}
      <div class="form-row" style="margin-top:10px; flex-wrap:wrap;">
        <button class="btn-secondary btn-sm" id="dlCfgApiBtn">⚙️ Extractor API</button>
        <button class="btn-secondary btn-sm" id="dlOpenInBrBtn">🌐 Sniff in Browser</button>
      </div>
    `;

    box.querySelectorAll('[data-dl-idx]').forEach((b) => {
      b.onclick = () => {
        const s = streams[parseInt(b.getAttribute('data-dl-idx'), 10)];
        if (s) startRealDownload(s.url, res.title || 'rjflix_video', s.ext || 'mp4');
      };
    });
    box.querySelectorAll('[data-play-idx]').forEach((b) => {
      b.onclick = () => {
        const s = streams[parseInt(b.getAttribute('data-play-idx'), 10)];
        if (s) RJPlayer.open(s.ext === 'mp3' || s.ext === 'm4a' ? 'audio' : 'video', s.url, res.title || 'Stream');
      };
    });
    document.getElementById('dlCfgApiBtn')?.addEventListener('click', openExtractorApiModal);
    document.getElementById('dlOpenInBrBtn')?.addEventListener('click', () => {
      if (res.sourceUrl) {
        RJApp.switchView('browser');
        RJBrowser.navigate(res.sourceUrl);
      }
    });
  }

  function onExtractResult(cbId, result) {
    const fn = pendingCallbacks[cbId];
    if (fn) {
      delete pendingCallbacks[cbId];
      fn(result);
    } else {
      renderExtractBox(result);
    }
  }

  async function analyzeUrl(raw) {
    const url = (raw || '').trim();
    const box = document.getElementById('dlAnalyzeBox');
    if (!url) return renderExtractBox(null);

    box.innerHTML = `<div class="muted">🔍 Extracting real media streams from URL...</div>`;
    const customApi = (RJDB.get().settings.extractorApiUrl || '').trim();

    if (isNative()) {
      const cbId = `ext_${Date.now()}`;
      pendingCallbacks[cbId] = (result) => renderExtractBox(result);
      window.RJNative.extractMedia(url, customApi, cbId);
      return;
    }

    // Web mode real extraction (direct file, custom API, or TikTok public API)
    try {
      if (/\.(mp4|webm|mkv|mov|m3u8|mpd|mp3|m4a|ogg|wav|flac)(\?|$)/i.test(url)) {
        const ext = (url.match(/\.([a-z0-9]{2,5})(\?|$)/i) || [, 'mp4'])[1].toLowerCase();
        return renderExtractBox({
          ok: true,
          sourceUrl: url,
          title: url.split('/').pop().split('?')[0] || 'Direct Media',
          streams: [{ label: `Direct ${ext.toUpperCase()}`, quality: 'Original', ext, url }]
        });
      }

      if (customApi) {
        const r = await fetch(customApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ url })
        });
        const j = await r.json();
        if (j && j.url) {
          return renderExtractBox({
            ok: true,
            sourceUrl: url,
            title: j.filename || 'Extracted Media',
            streams: [{ label: 'Extracted Stream (API)', quality: j.quality || 'Best', ext: 'mp4', url: j.url }]
          });
        }
      }

      if (/tiktok\.com/i.test(url)) {
        const r = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}`);
        const j = await r.json();
        if (j && j.code === 0 && j.data) {
          const d = j.data;
          const streams = [];
          if (d.play) streams.push({ label: 'MP4 No Watermark', quality: 'HD', ext: 'mp4', url: d.play });
          if (d.hdplay) streams.push({ label: 'MP4 HD Original', quality: '1080p', ext: 'mp4', url: d.hdplay });
          if (d.music) streams.push({ label: 'Audio Only (MP3)', quality: 'Audio', ext: 'mp3', url: d.music });
          return renderExtractBox({ ok: streams.length > 0, sourceUrl: url, title: d.title || 'TikTok Video', thumbnail: d.cover, streams });
        }
      }

      renderExtractBox({
        ok: false,
        sourceUrl: url,
        title: url,
        streams: [],
        note: 'Browser CORS blocks direct scraping of this site. Use the Android RJ-Flix.apk (native extractor + stream sniffer) or set a yt-dlp / Cobalt API URL in Extractor Settings.'
      });
    } catch (e) {
      renderExtractBox({ ok: false, sourceUrl: url, title: url, streams: [], note: `Extraction error: ${e.message}` });
    }
  }

  function addTask(rawUrl) {
    const url = (rawUrl || '').trim();
    if (!url) return RJApp.toast('Paste a URL first');
    if (lastExtracted && lastExtracted.sourceUrl === url && lastExtracted.streams && lastExtracted.streams.length) {
      const s = lastExtracted.streams[0];
      return startRealDownload(s.url, lastExtracted.title || 'rjflix_media', s.ext || 'mp4');
    }
    if (/\.(mp4|webm|mkv|mov|m3u8|mpd|mp3|m4a|ogg|wav|flac|pdf|zip|apk|jpg|jpeg|png|webp)(\?|$)/i.test(url)) {
      const ext = (url.match(/\.([a-z0-9]{2,5})(\?|$)/i) || [, 'mp4'])[1].toLowerCase();
      return startRealDownload(url, url.split('/').pop().split('?')[0] || 'rjflix_file', ext);
    }
    // Otherwise analyze first to get real downloadable stream!
    analyzeUrl(url);
    RJApp.toast('Analyzing link for real downloadable streams...');
  }

  function openExtractorApiModal() {
    const current = RJDB.get().settings.extractorApiUrl || '';
    RJApp.openModal('Extractor API (yt-dlp / Cobalt)', `
      <div class="card">
        <p class="muted" style="margin-bottom:10px;">For YouTube, Facebook, Instagram, X & other ciphered sites, connect your own self-hosted <strong>Cobalt</strong> or <strong>yt-dlp</strong> JSON endpoint (<code>POST { url } → { url, filename }</code>).</p>
        <div class="form-group">
          <label class="form-label">API Endpoint URL</label>
          <input class="input" id="extApiInp" value="${escapeHtml(current)}" placeholder="https://your-server.example/api/extract" />
        </div>
        <button class="btn-primary" style="width:100%;" id="extApiSaveBtn">Save Endpoint</button>
      </div>
    `);
    document.getElementById('extApiSaveBtn').onclick = () => {
      RJDB.updateSettings({ extractorApiUrl: document.getElementById('extApiInp').value.trim() });
      RJApp.toast('Extractor API saved');
      RJApp.closeModal();
    };
  }

  function startNativePoll() {
    if (!isNative() || pollTimer) return;
    pollTimer = setInterval(() => {
      const qEl = document.getElementById('dlQueueList');
      if (qEl && document.getElementById('view-downloads')?.classList.contains('active')) {
        render();
      }
    }, 1200);
  }

  function render() {
    const qEl = document.getElementById('dlQueueList');
    const hEl = document.getElementById('dlHistoryList');
    if (!qEl || !hEl) return;

    if (isNative()) {
      let items = [];
      try { items = JSON.parse(window.RJNative.getDownloads() || '[]'); } catch {}
      const active = items.filter((i) => i.status === 'downloading' || i.status === 'paused');
      const done = items.filter((i) => i.status === 'completed' || i.status === 'failed');

      qEl.innerHTML = active.length ? active.map((t) => {
        const pct = t.total > 0 ? Math.min(100, Math.round((t.bytes / t.total) * 100)) : 0;
        return `
          <div class="card" style="padding:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <div style="min-width:0;">
                <div class="list-item-title">${escapeHtml(t.name)}</div>
                <div class="list-item-sub">${t.status.toUpperCase()} • ${formatBytes(t.bytes)}${t.total > 0 ? ` / ${formatBytes(t.total)} (${pct}%)` : ''}</div>
              </div>
              <button class="btn-danger btn-sm" data-nat-cancel="${t.id}">✕</button>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('') : `<div class="muted">No active Android downloads. Saved files go to <strong>Download/RJ Flix/</strong>.</div>`;

      qEl.querySelectorAll('[data-nat-cancel]').forEach((b) => {
        b.onclick = () => {
          window.RJNative.cancelDownload(b.getAttribute('data-nat-cancel'));
          render();
        };
      });

      hEl.innerHTML = `
        <button class="btn-secondary btn-sm" style="margin-bottom:8px;" onclick="window.RJNative.openDownloadsFolder()">📁 Open Downloads Folder</button>
        ${done.length ? done.map((h) => `
          <div class="list-item">
            <div class="list-item-icon">${h.status === 'completed' ? '✅' : '⚠️'}</div>
            <div class="list-item-body">
              <div class="list-item-title">${escapeHtml(h.name)}</div>
              <div class="list-item-sub">${h.status.toUpperCase()} • ${formatBytes(h.total > 0 ? h.total : h.bytes)}</div>
            </div>
          </div>
        `).join('') : `<div class="muted">Completed Android downloads will appear here.</div>`}
      `;
      return;
    }

    // Web browser mode
    qEl.innerHTML = `<div class="muted">Web mode triggers your browser's real download manager directly. Install <strong>RJ-Flix.apk</strong> for background Android DownloadManager & stream sniffing.</div>`;
    const db = RJDB.get();
    hEl.innerHTML = db.downloadHistory.length ? db.downloadHistory.map((h) => `
      <div class="list-item">
        <div class="list-item-icon">✅</div>
        <div class="list-item-body">
          <div class="list-item-title">${escapeHtml(h.name)}</div>
          <div class="list-item-sub">${new Date(h.completedAt || h.createdAt).toLocaleString()}</div>
        </div>
        <button class="btn-secondary btn-sm" data-dl-del="${h.id}">🗑</button>
      </div>
    `).join('') : `<div class="muted">Triggered downloads will appear here.</div>`;

    hEl.querySelectorAll('[data-dl-del]').forEach((b) => {
      b.onclick = () => {
        const id = b.getAttribute('data-dl-del');
        const item = db.downloadHistory.find((x) => x.id === id);
        if (item) {
          RJDB.moveToRecycleBin('download', item);
          db.downloadHistory = db.downloadHistory.filter((x) => x.id !== id);
          RJDB.save();
          render();
          RJApp.toast('Moved to Recycle Bin');
        }
      };
    });
  }

  function init() {
    document.getElementById('dlAnalyzeBtn').onclick = () => analyzeUrl(document.getElementById('dlUrlInput').value);
    document.getElementById('dlAddBtn').onclick = () => addTask(document.getElementById('dlUrlInput').value);
    document.getElementById('dlPasteBtn').onclick = async () => {
      try {
        let txt = '';
        if (isNative()) txt = window.RJNative.getClipboard();
        else txt = await navigator.clipboard.readText();
        if (txt) {
          document.getElementById('dlUrlInput').value = txt;
          analyzeUrl(txt);
        } else {
          RJApp.toast('Clipboard is empty');
        }
      } catch {
        RJApp.toast('Paste manually into the URL box');
      }
    };
    if (isNative()) startNativePoll();
    render();
  }

  return { init, render, analyzeUrl, addTask, startRealDownload, onExtractResult, openExtractorApiModal };
})();
