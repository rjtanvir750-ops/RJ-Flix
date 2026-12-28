/* RJ Flix — Unified Local Database (localStorage + Backup/Restore) */
window.RJDB = (() => {
  const STORAGE_KEY = 'rj_flix_db_v1';

  const defaults = () => ({
    settings: {
      language: 'en',
      theme: 'dark',
      accent: 'purple',
      oneHanded: false,
      wifiOnlyDownload: false,
      autoClearHistory: false,
      incognitoDefault: false,
      safeBrowsing: true,
      dnsProvider: 'adguard',
      vpnRegion: 'auto',
      vpnConnected: false,
      showContinueWatching: true,
      showPopularSites: true,
      showMediaStudio: true,
      showAiSection: true,
      vaultPinHash: null,
      vaultAutoLockMin: 5,
      extractorApiUrl: '',
      vipMode: false,
      defaultQuality: '720p'
    },
    comments: {},
    likes: {},
    customFeed: [],
    searchHistory: [],
    browserHistory: [],
    playbackHistory: [],
    downloadHistory: [],
    downloadQueue: [],
    bookmarks: [
      { id: 'bm-yt', title: 'YouTube', url: 'https://m.youtube.com', addedAt: Date.now() },
      { id: 'bm-arc', title: 'Archive.org', url: 'https://archive.org', addedAt: Date.now() }
    ],
    favourites: [],
    playlists: [
      { id: 'pl-watch-later', name: 'Watch Later', items: [] },
      { id: 'pl-music', name: 'Favourite Music', items: [] }
    ],
    customAiTools: [],
    aiChats: [],
    translationHistory: [],
    vaultItems: [],
    recycleBin: [],
    torrents: [],
    notifications: [
      {
        id: 'n-welcome',
        title: 'Welcome to RJ Flix v1.0.0',
        body: 'Play • Download • Discover — Zero Ads, 34 unified modules ready.',
        time: Date.now(),
        read: false
      }
    ],
    ratings: { appRating: 0 }
  });

  let state = load();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults();
      const parsed = JSON.parse(raw);
      return {
        ...defaults(),
        ...parsed,
        settings: { ...defaults().settings, ...(parsed.settings || {}) }
      };
    } catch {
      return defaults();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  function uid(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  async function hashPin(pin) {
    if (window.crypto && crypto.subtle) {
      const buf = new TextEncoder().encode(`rjflix:${pin}`);
      const hash = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    return btoa(`rjflix:${pin}`);
  }

  function get() {
    return state;
  }

  function updateSettings(patch) {
    state.settings = { ...state.settings, ...patch };
    save();
    return state.settings;
  }

  function addSearch(query) {
    const q = (query || '').trim();
    if (!q) return;
    state.searchHistory = [q, ...state.searchHistory.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 25);
    save();
  }

  function addBrowserHistory(title, url, incognito = false) {
    if (incognito || !url) return;
    state.browserHistory = [
      { id: uid('bh'), title: title || url, url, time: Date.now() },
      ...state.browserHistory.filter((x) => x.url !== url)
    ].slice(0, 80);
    save();
  }

  function addPlaybackHistory(item) {
    state.playbackHistory = [
      { ...item, id: uid('ph'), time: Date.now() },
      ...state.playbackHistory.filter((x) => x.srcKey !== item.srcKey)
    ].slice(0, 50);
    save();
  }

  function toggleFavourite(item) {
    const exists = state.favourites.find((f) => f.key === item.key);
    if (exists) {
      state.favourites = state.favourites.filter((f) => f.key !== item.key);
      save();
      return false;
    }
    state.favourites.unshift({ ...item, addedAt: Date.now() });
    save();
    return true;
  }

  function moveToRecycleBin(type, payload) {
    state.recycleBin.unshift({
      id: uid('bin'),
      type,
      title: payload.title || payload.name || payload.url || 'Deleted item',
      payload,
      deletedAt: Date.now()
    });
    save();
  }

  function restoreFromBin(binId) {
    const idx = state.recycleBin.findIndex((i) => i.id === binId);
    if (idx === -1) return null;
    const [entry] = state.recycleBin.splice(idx, 1);
    if (entry.type === 'bookmark') state.bookmarks.unshift(entry.payload);
    else if (entry.type === 'download') state.downloadHistory.unshift(entry.payload);
    else if (entry.type === 'vault') state.vaultItems.unshift(entry.payload);
    else if (entry.type === 'ai_tool') state.customAiTools.unshift(entry.payload);
    save();
    return entry;
  }

  function addNotification(title, body) {
    state.notifications.unshift({ id: uid('n'), title, body, time: Date.now(), read: false });
    state.notifications = state.notifications.slice(0, 30);
    save();
  }

  function exportBackup() {
    return JSON.stringify({ app: 'RJ Flix', version: '1.0.0', exportedAt: new Date().toISOString(), data: state }, null, 2);
  }

  function importBackup(jsonText) {
    const parsed = JSON.parse(jsonText);
    const data = parsed.data || parsed;
    if (!data || typeof data !== 'object') throw new Error('Invalid backup format');
    state = {
      ...defaults(),
      ...data,
      settings: { ...defaults().settings, ...(data.settings || {}) }
    };
    save();
    return true;
  }

  function clearCacheSoft() {
    state.searchHistory = [];
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
    save();
  }

  return {
    get,
    save,
    uid,
    hashPin,
    updateSettings,
    addSearch,
    addBrowserHistory,
    addPlaybackHistory,
    toggleFavourite,
    moveToRecycleBin,
    restoreFromBin,
    addNotification,
    exportBackup,
    importBackup,
    clearCacheSoft
  };
})();
