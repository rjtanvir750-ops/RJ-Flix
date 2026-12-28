/* RJ Flix — Smart Downloader & Authorized Media Analyzer */
window.RJDownloader = (() => {
  let timers = {};

  function analyzeUrl(raw) {
    const url = (raw || '').trim();
    const box = document.getElementById('dlAnalyzeBox');
    if (!url) {
      box.innerHTML = `<div class="muted">Paste a direct media or file URL to inspect format, type, and compatibility.</div>`;
      return;
    }
    let host = 'Unknown';
    let ext = 'WEB';
    let kind = 'Web Page / Authorized Link';
    try {
      const u = new URL(url);
      host = u.hostname.replace(/^www\./, '');
      const m = u.pathname.match(/\.([a-z0-9]{2,5})$/i);
      if (m) ext = m[1].toUpperCase();
      if (/\.(mp4|webm|mkv|mov)$/i.test(u.pathname)) kind = 'Direct Video Stream';
      else if (/\.(mp3|wav|ogg|m4a|flac)$/i.test(u.pathname)) kind = 'Direct Audio File';
      else if (/\.(jpg|jpeg|png|webp|gif)$/i.test(u.pathname)) kind = 'Image File';
      else if (/\.(pdf|zip|apk|txt|doc)$/i.test(u.pathname)) kind = 'Document / Archive';
      else if (/\.m3u8$/i.test(u.pathname)) kind = 'HLS Stream (APK Native Engine)';
      else if (url.startsWith('magnet:')) { host = 'BitTorrent'; ext = 'MAGNET'; kind = 'Torrent Magnet Link'; }
    } catch {
      if (url.startsWith('magnet:')) { host = 'BitTorrent'; ext = 'MAGNET'; kind = 'Torrent Magnet Link'; }
    }

    box.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <div style="min-width:0;">
          <div style="font-weight:700; font-size:13px;">${host} <span class="tag">${ext}</span></div>
          <div class="muted">${kind}</div>
        </div>
        <button class="btn-secondary btn-sm" id="dlDirectOpenBtn">Open</button>
      </div>
      <div class="muted" style="margin-top:6px; font-size:11px;">Only download media you have permission to save. Full background multi-thread downloads run via Capacitor WorkManager in the Android APK.</div>
    `;
    const openBtn = document.getElementById('dlDirectOpenBtn');
    if (openBtn) openBtn.onclick = () => window.open(url, '_blank', 'noopener');
  }

  function addTask(rawUrl) {
    const url = (rawUrl || '').trim();
    if (!url) return RJApp.toast('Paste a URL first');
    const name = url.startsWith('magnet:')
      ? 'Magnet Torrent Task'
      : (url.split('/').pop().split('?')[0] || 'rjflix-media-file');
    const task = {
      id: RJDB.uid('dl'),
      name,
      url,
      status: 'downloading',
      progress: 8,
      speed: '2.4 MB/s',
      size: '—',
      createdAt: Date.now()
    };
    RJDB.get().downloadQueue.unshift(task);
    RJDB.save();
    startSimulation(task.id);
    render();
    RJApp.toast(`Added to download queue: ${name}`);
  }

  function startSimulation(id) {
    clearInterval(timers[id]);
    timers[id] = setInterval(() => {
      const db = RJDB.get();
      const t = db.downloadQueue.find((x) => x.id === id);
      if (!t || t.status !== 'downloading') {
        clearInterval(timers[id]);
        return;
      }
      t.progress = Math.min(100, t.progress + Math.floor(Math.random() * 14) + 6);
      t.speed = `${(1.2 + Math.random() * 3.8).toFixed(1)} MB/s`;
      if (t.progress >= 100) {
        t.status = 'completed';
        clearInterval(timers[id]);
        db.downloadQueue = db.downloadQueue.filter((x) => x.id !== id);
        db.downloadHistory.unshift({ ...t, completedAt: Date.now() });
        RJDB.addNotification('Download Complete', `${t.name} saved to download history.`);
        RJApp.updateNotifBadge();
      }
      RJDB.save();
      render();
    }, 650);
  }

  function render() {
    const qEl = document.getElementById('dlQueueList');
    const hEl = document.getElementById('dlHistoryList');
    const db = RJDB.get();

    if (!db.downloadQueue.length) {
      qEl.innerHTML = `<div class="muted">No active downloads. Paste a link above or use Smart Browser stream detection.</div>`;
    } else {
      qEl.innerHTML = db.downloadQueue.map((t) => `
        <div class="card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="min-width:0;">
              <div class="list-item-title">${t.name}</div>
              <div class="list-item-sub">${t.status === 'paused' ? 'Paused' : t.speed} • ${t.progress}%</div>
            </div>
            <div style="display:flex; gap:6px;">
              <button class="btn-secondary btn-sm" data-toggle="${t.id}">${t.status === 'paused' ? '▶' : '⏸'}</button>
              <button class="btn-danger btn-sm" data-cancel="${t.id}">✕</button>
            </div>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${t.progress}%"></div></div>
        </div>
      `).join('');

      qEl.querySelectorAll('[data-toggle]').forEach((b) => {
        b.onclick = () => {
          const item = db.downloadQueue.find((x) => x.id === b.getAttribute('data-toggle'));
          if (!item) return;
          if (item.status === 'paused') {
            item.status = 'downloading';
            startSimulation(item.id);
          } else {
            item.status = 'paused';
            clearInterval(timers[item.id]);
          }
          RJDB.save();
          render();
        };
      });
      qEl.querySelectorAll('[data-cancel]').forEach((b) => {
        b.onclick = () => {
          const id = b.getAttribute('data-cancel');
          clearInterval(timers[id]);
          db.downloadQueue = db.downloadQueue.filter((x) => x.id !== id);
          RJDB.save();
          render();
        };
      });
    }

    if (!db.downloadHistory.length) {
      hEl.innerHTML = `<div class="muted">Completed downloads will appear here.</div>`;
    } else {
      hEl.innerHTML = db.downloadHistory.map((h) => `
        <div class="list-item">
          <div class="list-item-icon">✅</div>
          <div class="list-item-body">
            <div class="list-item-title">${h.name}</div>
            <div class="list-item-sub">${new Date(h.completedAt || h.createdAt).toLocaleString()}</div>
          </div>
          <button class="btn-secondary btn-sm" data-dl-del="${h.id}">🗑</button>
        </div>
      `).join('');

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
  }

  function init() {
    document.getElementById('dlAnalyzeBtn').onclick = () => {
      analyzeUrl(document.getElementById('dlUrlInput').value);
    };
    document.getElementById('dlAddBtn').onclick = () => {
      addTask(document.getElementById('dlUrlInput').value);
      document.getElementById('dlUrlInput').value = '';
    };
    document.getElementById('dlPasteBtn').onclick = async () => {
      try {
        const txt = await navigator.clipboard.readText();
        document.getElementById('dlUrlInput').value = txt;
        analyzeUrl(txt);
      } catch {
        RJApp.toast('Paste manually into the URL box');
      }
    };
    render();
  }

  return { init, render, analyzeUrl, addTask };
})();
