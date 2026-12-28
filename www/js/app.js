/* RJ Flix — Main Application Controller */
window.RJApp = (() => {
  const data = {
    features: [],
    platforms: [],
    aiSites: [],
    githubRepos: [],
    languages: {}
  };

  let activeView = 'home';
  let activeLibTab = 'favourites';
  let activeToolCat = 'All';

  async function loadJson(path) {
    const res = await fetch(path);
    return res.json();
  }

  async function init() {
    try {
      const [features, platforms, aiSites, githubRepos, languages] = await Promise.all([
        loadJson('./data/features.json'),
        loadJson('./data/platforms.json'),
        loadJson('./data/ai-websites.json'),
        loadJson('./data/github-projects.json'),
        loadJson('./data/languages.json')
      ]);
      data.features = features;
      data.platforms = platforms;
      data.aiSites = aiSites;
      data.githubRepos = githubRepos;
      data.languages = languages;
    } catch {
      /* fallback when opened via file:// */
    }

    RJI18N.init(data.languages);
    applyThemeAndSettings();
    bindShellEvents();
    RJBrowser.init();
    RJDownloader.init();
    renderAll();
    updateNotifBadge();

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    }

    setTimeout(() => {
      document.getElementById('splashScreen')?.classList.add('done');
    }, 550);
  }

  function applyThemeAndSettings() {
    const s = RJDB.get().settings;
    document.body.classList.toggle('theme-light', s.theme === 'light');
    document.body.setAttribute('data-accent', s.accent || 'purple');
    document.body.classList.toggle('one-hand', !!s.oneHanded);
    RJI18N.apply();
  }

  function bindShellEvents() {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.onclick = () => switchView(btn.getAttribute('data-view'));
    });

    document.getElementById('brandHomeBtn').onclick = () => switchView('home');
    document.getElementById('vipToggleBtn')?.addEventListener('click', () => RJFeed.toggleVip());
    document.getElementById('notifBtn').onclick = () => openNotificationsModal();
    document.getElementById('settingsBtn').onclick = () => openSettingsModal();
    document.getElementById('heroPlayerBtn').onclick = () => RJPlayer.open('video');
    document.getElementById('heroToolsBtn').onclick = () => switchView('tools');

    const homeSearch = document.getElementById('homeSearchInp');
    const runSearch = () => {
      const q = homeSearch.value.trim();
      if (!q) return;
      RJDB.addSearch(q);
      if (/^https?:\/\//i.test(q) || /^[\w-]+\.[\w-]+/.test(q)) {
        switchView('browser');
        RJBrowser.navigate(q);
        return;
      }
      openUniversalSearchResults(q);
    };
    document.getElementById('homeSearchBtn').onclick = runSearch;
    homeSearch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSearch();
    });

    document.getElementById('homeVoiceBtn').onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return toast('Voice search not supported in this browser');
      const rec = new SR();
      rec.lang = RJDB.get().settings.language === 'bn' ? 'bn-BD' : 'en-US';
      rec.onresult = (ev) => {
        homeSearch.value = ev.results[0][0].transcript;
        runSearch();
      };
      rec.start();
      toast('Listening...');
    };

    document.querySelectorAll('[data-qa]').forEach((tile) => {
      tile.onclick = () => RJTools.openTool(tile.getAttribute('data-qa'));
    });

    document.getElementById('modalOverlay').onclick = (e) => {
      if (e.target.id === 'modalOverlay') closeModal();
    };
    document.getElementById('modalCloseBtn').onclick = closeModal;

    document.querySelectorAll('#libSegTabs .seg-tab').forEach((tab) => {
      tab.onclick = () => {
        document.querySelectorAll('#libSegTabs .seg-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        activeLibTab = tab.getAttribute('data-lib');
        renderLibrary();
      };
    });

    document.getElementById('toolFilterInp').oninput = () => renderTools();
  }

  function switchView(view) {
    activeView = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.toggle('active', n.getAttribute('data-view') === view));
    if (view === 'library') renderLibrary();
    if (view === 'tools') renderTools();
    if (view === 'downloads') RJDownloader.render();
    if (view === 'browser') RJBrowser.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderAll() {
    if (window.RJFeed) RJFeed.render();
    renderHomeSections();
    renderLibrary();
    renderTools();
  }

  function renderHomeSections() {
    const db = RJDB.get();
    const s = db.settings;

    const popWrap = document.getElementById('homePopularWrap');
    popWrap.classList.toggle('hidden', !s.showPopularSites);
    const popGrid = document.getElementById('homePopularGrid');
    const popular = (data.platforms || []).filter((p) => p.popular).slice(0, 6);
    popGrid.innerHTML = popular.map((p) => `
      <button class="platform-chip" onclick="RJBrowser.openSmart('${p.url}');">
        <span style="font-size:18px;">${p.icon}</span>
        <span>${p.name}</span>
      </button>
    `).join('');

    const cwWrap = document.getElementById('homeContinueWrap');
    cwWrap.classList.toggle('hidden', !s.showContinueWatching);
    const cwList = document.getElementById('homeContinueList');
    if (!db.playbackHistory.length) {
      cwList.innerHTML = `<div class="muted">${RJI18N.t('no_continue', 'Play a local video or direct stream URL to see your resume history here.')}</div>`;
    } else {
      cwList.innerHTML = db.playbackHistory.slice(0, 4).map((h) => `
        <div class="list-item" style="cursor:pointer;" onclick="RJPlayer.open('${h.type || 'video'}', '${h.url || ''}', '${(h.title || '').replace(/'/g, '')}')">
          <div class="list-item-icon">${h.type === 'audio' ? '🎵' : '🎬'}</div>
          <div class="list-item-body">
            <div class="list-item-title">${h.title}</div>
            <div class="list-item-sub">${new Date(h.time).toLocaleString()}</div>
          </div>
          <span class="tag">Resume</span>
        </div>
      `).join('');
    }

    document.getElementById('homeStudioWrap').classList.toggle('hidden', !s.showMediaStudio);
    document.getElementById('homeAiWrap').classList.toggle('hidden', !s.showAiSection);
  }

  function renderLibrary() {
    const db = RJDB.get();
    const out = document.getElementById('libContent');
    if (activeLibTab === 'favourites') {
      out.innerHTML = db.favourites.length ? db.favourites.map((f) => `
        <div class="list-item">
          <div class="list-item-icon">⭐</div>
          <div class="list-item-body">
            <div class="list-item-title">${f.title}</div>
            <div class="list-item-sub">${f.type || 'Saved'} • ${new Date(f.addedAt).toLocaleDateString()}</div>
          </div>
          <button class="btn-danger btn-sm" data-unfav="${f.key}">✕</button>
        </div>
      `).join('') : `<div class="muted">No favourites saved yet. Save videos or audio inside the Player.</div>`;
      out.querySelectorAll('[data-unfav]').forEach((b) => {
        b.onclick = () => {
          db.favourites = db.favourites.filter((x) => x.key !== b.getAttribute('data-unfav'));
          RJDB.save();
          renderLibrary();
        };
      });
    } else if (activeLibTab === 'playback') {
      out.innerHTML = db.playbackHistory.length ? db.playbackHistory.map((h) => `
        <div class="list-item">
          <div class="list-item-icon">${h.type === 'audio' ? '🎵' : '🎬'}</div>
          <div class="list-item-body">
            <div class="list-item-title">${h.title}</div>
            <div class="list-item-sub">Played ${new Date(h.time).toLocaleString()}</div>
          </div>
        </div>
      `).join('') : `<div class="muted">Playback History is empty.</div>`;
    } else if (activeLibTab === 'bookmarks') {
      out.innerHTML = db.bookmarks.length ? db.bookmarks.map((bm) => `
        <div class="list-item">
          <div class="list-item-icon">🔖</div>
          <div class="list-item-body">
            <div class="list-item-title">${bm.title}</div>
            <div class="list-item-sub">${bm.url}</div>
          </div>
          <button class="btn-secondary btn-sm" onclick="RJBrowser.navigate('${bm.url}'); RJApp.switchView('browser');">Open</button>
          <button class="btn-danger btn-sm" data-bmdel="${bm.id}">🗑</button>
        </div>
      `).join('') : `<div class="muted">No bookmarks saved yet.</div>`;
      out.querySelectorAll('[data-bmdel]').forEach((b) => {
        b.onclick = () => {
          const id = b.getAttribute('data-bmdel');
          const it = db.bookmarks.find((x) => x.id === id);
          if (it) RJDB.moveToRecycleBin('bookmark', it);
          db.bookmarks = db.bookmarks.filter((x) => x.id !== id);
          RJDB.save();
          renderLibrary();
          toast('Bookmark moved to Recycle Bin');
        };
      });
    } else if (activeLibTab === 'history') {
      out.innerHTML = db.browserHistory.length ? `
        <button class="btn-danger btn-sm" id="clearBrHistBtn" style="margin-bottom:10px;">Clear Browser History</button>
        ${db.browserHistory.map((h) => `
          <div class="list-item">
            <div class="list-item-icon">🕒</div>
            <div class="list-item-body">
              <div class="list-item-title">${h.title}</div>
              <div class="list-item-sub">${h.url}</div>
            </div>
            <button class="btn-secondary btn-sm" onclick="RJBrowser.navigate('${h.url}'); RJApp.switchView('browser');">Go</button>
          </div>
        `).join('')}
      ` : `<div class="muted">Browser History is empty.</div>`;
      document.getElementById('clearBrHistBtn')?.addEventListener('click', () => {
        db.browserHistory = [];
        RJDB.save();
        renderLibrary();
        toast('Browser history cleared');
      });
    }
  }

  function renderTools() {
    const q = (document.getElementById('toolFilterInp').value || '').trim().toLowerCase();
    const cats = ['All', ...new Set(data.features.map((f) => f.category))];
    const chips = document.getElementById('toolCatChips');
    chips.innerHTML = cats.map((c) => `<button class="filter-pill ${c === activeToolCat ? 'active' : ''}" data-tcat="${c}">${c}</button>`).join('');
    chips.querySelectorAll('[data-tcat]').forEach((b) => {
      b.onclick = () => {
        activeToolCat = b.getAttribute('data-tcat');
        renderTools();
      };
    });

    const filtered = data.features.filter((f) => {
      const mc = activeToolCat === 'All' || f.category === activeToolCat;
      const mq = !q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
      return mc && mq;
    });

    document.getElementById('toolCountBadge').textContent = `${filtered.length} / ${data.features.length} Modules`;
    document.getElementById('toolsGrid').innerHTML = filtered.map((f) => `
      <div class="tool-card" onclick="RJTools.openTool('${f.key}')">
        <div class="tool-card-top">
          <div class="tool-card-icon">${f.icon}</div>
          <span class="tag ${f.mode === 'Web Live' ? 'green' : 'amber'}">${f.mode}</span>
        </div>
        <div class="tool-card-title">${f.name}</div>
        <div class="tool-card-desc">${f.desc}</div>
      </div>
    `).join('');
  }

  function openUniversalSearchResults(query) {
    const q = query.toLowerCase();
    const matchedFeatures = data.features.filter((f) => f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q));
    const matchedSites = data.platforms.filter((p) => p.name.toLowerCase().includes(q));
    const matchedAi = [...RJDB.get().customAiTools, ...data.aiSites].filter((a) => a.name.toLowerCase().includes(q) || (a.category || '').toLowerCase().includes(q));
    const matchedRepos = data.githubRepos.filter((r) => r.full_name.toLowerCase().includes(q) || (r.description || '').toLowerCase().includes(q));

    const html = `
      <div class="form-row" style="margin-bottom:10px;">
        <button class="btn-primary btn-sm" onclick="RJBrowser.navigate('${query.replace(/'/g, '')}'); RJApp.closeModal(); RJApp.switchView('browser');">Search Web</button>
        <button class="btn-secondary btn-sm" onclick="RJTools.openGitHubDirectory();">GitHub Search</button>
        <button class="btn-secondary btn-sm" onclick="RJTools.openAiDirectory();">AI Search</button>
      </div>
      ${matchedFeatures.length ? `<div class="form-label">Modules (${matchedFeatures.length})</div>` + matchedFeatures.map((f) => `
        <div class="list-item" style="cursor:pointer;" onclick="RJTools.openTool('${f.key}')">
          <div class="list-item-icon">${f.icon}</div>
          <div class="list-item-body"><div class="list-item-title">${f.name}</div><div class="list-item-sub">${f.category}</div></div>
        </div>
      `).join('') : ''}
      ${matchedSites.length ? `<div class="form-label" style="margin-top:10px;">Platforms (${matchedSites.length})</div>` + matchedSites.map((p) => `
        <div class="list-item" style="cursor:pointer;" onclick="RJBrowser.navigate('${p.url}'); RJApp.closeModal(); RJApp.switchView('browser');">
          <div class="list-item-icon">${p.icon}</div>
          <div class="list-item-body"><div class="list-item-title">${p.name}</div><div class="list-item-sub">${p.url}</div></div>
        </div>
      `).join('') : ''}
      ${matchedAi.length ? `<div class="form-label" style="margin-top:10px;">AI Tools (${matchedAi.length})</div>` + matchedAi.map((a) => `
        <div class="list-item" style="cursor:pointer;" onclick="RJBrowser.navigate('${a.url}'); RJApp.closeModal(); RJApp.switchView('browser');">
          <div class="list-item-icon">${a.icon || '🤖'}</div>
          <div class="list-item-body"><div class="list-item-title">${a.name}</div><div class="list-item-sub">${a.category}</div></div>
        </div>
      `).join('') : ''}
      ${matchedRepos.length ? `<div class="form-label" style="margin-top:10px;">GitHub (${matchedRepos.length})</div>` + matchedRepos.map((r) => `
        <div class="list-item" style="cursor:pointer;" onclick="window.open('${r.html_url}', '_blank', 'noopener');">
          <div class="list-item-icon">🐙</div>
          <div class="list-item-body"><div class="list-item-title">${r.full_name}</div><div class="list-item-sub">${r.description}</div></div>
        </div>
      `).join('') : ''}
      ${(!matchedFeatures.length && !matchedSites.length && !matchedAi.length && !matchedRepos.length) ? `<div class="muted">No local matches. Tap "Search Web" above.</div>` : ''}
    `;
    openModal(`Search: ${query}`, html);
  }

  function openNotificationsModal() {
    const db = RJDB.get();
    db.notifications.forEach((n) => { n.read = true; });
    RJDB.save();
    updateNotifBadge();
    openModal('Notification Center', `
      ${db.notifications.length ? db.notifications.map((n) => `
        <div class="list-item">
          <div class="list-item-icon">🔔</div>
          <div class="list-item-body">
            <div class="list-item-title">${n.title}</div>
            <div class="list-item-sub">${n.body}</div>
          </div>
        </div>
      `).join('') : `<div class="muted">No notifications.</div>`}
    `);
  }

  function openSettingsModal() {
    const s = RJDB.get().settings;
    openModal(RJI18N.t('settings_title', 'Settings'), `
      <div class="card">
        <div class="form-label">Language & Appearance</div>
        <div class="form-row" style="margin-bottom:8px;">
          <select class="select" id="setLangSel">
            <option value="en" ${s.language === 'en' ? 'selected' : ''}>English (Default)</option>
            <option value="bn" ${s.language === 'bn' ? 'selected' : ''}>বাংলা (Bangla)</option>
          </select>
          <select class="select" id="setThemeSel">
            <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>AMOLED Dark</option>
            <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light Theme</option>
          </select>
        </div>
        <label class="form-label">Accent Color</label>
        <select class="select" id="setAccentSel">
          <option value="purple" ${s.accent === 'purple' ? 'selected' : ''}>Electric Purple & Cyan</option>
          <option value="ocean" ${s.accent === 'ocean' ? 'selected' : ''}>Ocean Blue</option>
          <option value="emerald" ${s.accent === 'emerald' ? 'selected' : ''}>Emerald Cyber</option>
          <option value="crimson" ${s.accent === 'crimson' ? 'selected' : ''}>Crimson Violet</option>
        </select>
      </div>

      <div class="card">
        <div class="form-label">Preferences</div>
        <label class="toggle-row">
          <div><div style="font-size:13px; font-weight:600;">One-Handed Mode</div><div class="muted">Adds comfortable top reach padding</div></div>
          <label class="switch"><input type="checkbox" id="setOneHand" ${s.oneHanded ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <div><div style="font-size:13px; font-weight:600;">Wi-Fi Only Downloads</div><div class="muted">Preference passed to native APK downloader</div></div>
          <label class="switch"><input type="checkbox" id="setWifiOnly" ${s.wifiOnlyDownload ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <div><div style="font-size:13px; font-weight:600;">Safe Browsing Warnings</div><div class="muted">Alerts on non-HTTPS URLs</div></div>
          <label class="switch"><input type="checkbox" id="setSafeBrowse" ${s.safeBrowsing ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <div><div style="font-size:13px; font-weight:600;">Default Incognito Tabs</div><div class="muted">New tabs open privately</div></div>
          <label class="switch"><input type="checkbox" id="setIncog" ${s.incognitoDefault ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
      </div>

      <div class="card">
        <div class="form-label">Home Sections</div>
        <label class="toggle-row">
          <span>Popular Websites</span>
          <label class="switch"><input type="checkbox" id="setShowPop" ${s.showPopularSites ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <span>Continue Watching</span>
          <label class="switch"><input type="checkbox" id="setShowCw" ${s.showContinueWatching ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <span>Media Studio Shortcut</span>
          <label class="switch"><input type="checkbox" id="setShowMs" ${s.showMediaStudio ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
        <label class="toggle-row">
          <span>AI & Productivity Shortcut</span>
          <label class="switch"><input type="checkbox" id="setShowAi" ${s.showAiSection ? 'checked' : ''} /><span class="slider"></span></label>
        </label>
      </div>

      <div class="form-row" style="margin-top:10px; flex-wrap:wrap;">
        <button class="btn-secondary btn-sm" id="setClearCacheBtn">Clear Cache</button>
        <button class="btn-secondary btn-sm" onclick="RJTools.openTool('backup')">Backup & Restore</button>
        <button class="btn-secondary btn-sm" onclick="RJTools.openTool('updates')">Check Updates</button>
        <button class="btn-primary btn-sm" onclick="RJTools.openAboutAndSupport()">About RJ Flix</button>
      </div>
    `);

    const applyAndRefresh = (patch) => {
      RJDB.updateSettings(patch);
      applyThemeAndSettings();
      renderHomeSections();
    };
    document.getElementById('setLangSel').onchange = (e) => applyAndRefresh({ language: e.target.value });
    document.getElementById('setThemeSel').onchange = (e) => applyAndRefresh({ theme: e.target.value });
    document.getElementById('setAccentSel').onchange = (e) => applyAndRefresh({ accent: e.target.value });
    document.getElementById('setOneHand').onchange = (e) => applyAndRefresh({ oneHanded: e.target.checked });
    document.getElementById('setWifiOnly').onchange = (e) => applyAndRefresh({ wifiOnlyDownload: e.target.checked });
    document.getElementById('setSafeBrowse').onchange = (e) => applyAndRefresh({ safeBrowsing: e.target.checked });
    document.getElementById('setIncog').onchange = (e) => applyAndRefresh({ incognitoDefault: e.target.checked });
    document.getElementById('setShowPop').onchange = (e) => applyAndRefresh({ showPopularSites: e.target.checked });
    document.getElementById('setShowCw').onchange = (e) => applyAndRefresh({ showContinueWatching: e.target.checked });
    document.getElementById('setShowMs').onchange = (e) => applyAndRefresh({ showMediaStudio: e.target.checked });
    document.getElementById('setShowAi').onchange = (e) => applyAndRefresh({ showAiSection: e.target.checked });
    document.getElementById('setClearCacheBtn').onclick = () => {
      RJDB.clearCacheSoft();
      toast('Smart cache cleared');
    };
  }

  function updateNotifBadge() {
    const unread = RJDB.get().notifications.some((n) => !n.read);
    document.getElementById('notifDot')?.classList.toggle('hidden', !unread);
  }

  function openModal(title, html) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalOverlay').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modalOverlay').classList.add('hidden');
  }

  function toast(msg) {
    const box = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  return {
    data,
    init,
    switchView,
    openModal,
    closeModal,
    toast,
    applyThemeAndSettings,
    renderAll,
    renderHomeSections,
    openSettingsModal,
    openNotificationsModal,
    updateNotifBadge
  };
})();

window.addEventListener('DOMContentLoaded', () => RJApp.init());
