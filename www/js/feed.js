/* RJ Flix — YouTube-Style Home Feed, Watch Modal, Quality Selector, Comments & VIP Mode */
window.RJFeed = (() => {
  const SAMPLE_VIDEOS = [
    {
      id: 'yt_rj_1',
      title: 'Big Buck Bunny — 4K Open Movie Sample (HDR)',
      channel: 'RJ Flix Cinema',
      avatar: '🎬',
      views: '14M views',
      time: '2 days ago',
      duration: '09:56',
      category: 'Movies',
      qualityBadge: '4K HDR',
      thumb: 'https://peach.blender.org/wp-content/uploads/title_anouncement.jpg?x11217',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      isDirect: true
    },
    {
      id: 'yt_rj_2',
      title: 'Sintel — Open Fantasy Short Film (Full HD)',
      channel: 'Blender Open Studio',
      avatar: '🔥',
      views: '9.2M views',
      time: '1 week ago',
      duration: '14:48',
      category: 'Movies',
      qualityBadge: '1080p',
      thumb: 'https://durian.blender.org/wp-content/uploads/2010/06/05.8b_comp_000272.jpg',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
      isDirect: true
    },
    {
      id: 'yt_rj_3',
      title: 'Tears of Steel — Sci-Fi Action Short (HD)',
      channel: 'RJ Flix Tech',
      avatar: '⚡',
      views: '4.1M views',
      time: '3 weeks ago',
      duration: '12:14',
      category: 'Tech',
      qualityBadge: '1080p',
      thumb: 'https://mango.blender.org/wp-content/uploads/2013/05/01_thom_celia_bridge.jpg',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      isDirect: true
    },
    {
      id: 'yt_rj_4',
      title: 'For Bigger Blazes — Fast Trailer Stream',
      channel: 'RJ Flix Shorts',
      avatar: '🎵',
      views: '2.8M views',
      time: '5 days ago',
      duration: '00:15',
      category: 'Shorts',
      qualityBadge: '720p',
      thumb: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ForBiggerBlazes.jpg',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      isDirect: true
    },
    {
      id: 'yt_rj_5',
      title: 'Subaru Outback — Roadtrip Adventure Clip',
      channel: 'Trending Hub',
      avatar: '🌍',
      views: '1.6M views',
      time: '1 month ago',
      duration: '00:47',
      category: 'Trending',
      qualityBadge: '720p',
      thumb: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/SubaruOutbackOnStreetAndDirt.jpg',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
      isDirect: true
    },
    {
      id: 'yt_rj_6',
      title: 'Elephant Dream — Classic Animation Stream',
      channel: 'Open Cinema',
      avatar: '🎮',
      views: '3.4M views',
      time: '2 months ago',
      duration: '10:53',
      category: 'Gaming',
      qualityBadge: '1080p',
      thumb: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/ElephantsDream.jpg',
      streamUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      sourceUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
      isDirect: true
    }
  ];

  let activeCat = 'All';
  const CATEGORIES = ['All', 'Trending', 'Movies', 'Shorts', 'Tech', 'Gaming', 'Music', 'Custom'];

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function allVideos() {
    const custom = RJDB.get().customFeed || [];
    return [...custom, ...SAMPLE_VIDEOS];
  }

  function isVip() {
    return !!RJDB.get().settings.vipMode;
  }

  function applyVipUi() {
    const vip = isVip();
    document.body.classList.toggle('vip-mode', vip);
    const btn = document.getElementById('vipToggleBtn');
    if (btn) {
      btn.classList.toggle('active', vip);
      btn.innerHTML = vip ? '👑 VIP ON' : '👑 VIP';
    }
  }

  function toggleVip() {
    const next = !isVip();
    RJDB.updateSettings({ vipMode: next });
    applyVipUi();
    render();
    RJApp.toast(next ? '👑 VIP Mode Enabled — 4K/HDR & Priority Downloads Unlocked!' : 'VIP Mode Disabled');
  }

  function render() {
    applyVipUi();
    const chipsEl = document.getElementById('ytCatChips');
    const feedEl = document.getElementById('ytFeedList');
    if (!chipsEl || !feedEl) return;

    chipsEl.innerHTML = CATEGORIES.map((c) => `
      <button class="filter-pill ${c === activeCat ? 'active' : ''}" data-ytcat="${c}">${c}</button>
    `).join('') + `<button class="filter-pill" id="ytAddVidBtn">＋ Add URL</button>`;

    chipsEl.querySelectorAll('[data-ytcat]').forEach((b) => {
      b.onclick = () => {
        activeCat = b.getAttribute('data-ytcat');
        render();
      };
    });
    document.getElementById('ytAddVidBtn')?.addEventListener('click', openAddVideoModal);

    const list = allVideos().filter((v) => activeCat === 'All' || v.category === activeCat);
    const db = RJDB.get();

    feedEl.innerHTML = list.length ? list.map((v) => {
      const commentCount = ((db.comments || {})[v.id] || []).length;
      const liked = !!((db.likes || {})[v.id]);
      return `
        <article class="yt-card">
          <div class="yt-thumb-wrap" data-watch="${v.id}">
            <img src="${escapeHtml(v.thumb || '')}" alt="${escapeHtml(v.title)}" class="yt-thumb" loading="lazy" onerror="this.style.display='none'" />
            <div class="yt-thumb-play">▶</div>
            <span class="yt-quality-badge ${isVip() ? 'vip' : ''}">${escapeHtml(v.qualityBadge || 'HD')}</span>
            <span class="yt-duration">${escapeHtml(v.duration || 'HD')}</span>
          </div>
          <div class="yt-meta">
            <div class="yt-avatar">${escapeHtml(v.avatar || '▶')}</div>
            <div class="yt-meta-text" data-watch="${v.id}">
              <div class="yt-title">${escapeHtml(v.title)}</div>
              <div class="yt-sub">${escapeHtml(v.channel)} • ${escapeHtml(v.views)} • ${escapeHtml(v.time)}</div>
            </div>
          </div>
          <div class="yt-actions">
            <button class="yt-act-btn ${liked ? 'liked' : ''}" data-like="${v.id}">${liked ? '👍 Liked' : '👍 Like'}</button>
            <button class="yt-act-btn" data-watch="${v.id}">💬 ${commentCount}</button>
            <button class="yt-act-btn" data-dlq="${v.id}">⬇ Download</button>
          </div>
        </article>
      `;
    }).join('') : `<div class="card muted" style="text-align:center;">No videos in <strong>${activeCat}</strong>. Tap <strong>＋ Add URL</strong> to add any YouTube/MP4 link!</div>`;

    feedEl.querySelectorAll('[data-watch]').forEach((el) => {
      el.onclick = () => {
        const v = allVideos().find((x) => x.id === el.getAttribute('data-watch'));
        if (v) openWatch(v);
      };
    });
    feedEl.querySelectorAll('[data-like]').forEach((el) => {
      el.onclick = () => {
        const id = el.getAttribute('data-like');
        db.likes = db.likes || {};
        db.likes[id] = !db.likes[id];
        RJDB.save();
        render();
      };
    });
    feedEl.querySelectorAll('[data-dlq]').forEach((el) => {
      el.onclick = () => {
        const v = allVideos().find((x) => x.id === el.getAttribute('data-dlq'));
        if (v) openQualityDownload(v);
      };
    });
  }

  function openWatch(v) {
    const db = RJDB.get();
    db.comments = db.comments || {};
    const comments = db.comments[v.id] || [];
    const curQ = db.settings.defaultQuality || '720p';
    const liked = !!((db.likes || {})[v.id]);

    const playerHtml = v.isDirect && v.streamUrl
      ? `<video id="ytWatchVideo" controls autoplay playsinline src="${escapeHtml(v.streamUrl)}" poster="${escapeHtml(v.thumb || '')}" style="width:100%; max-height:240px; background:#000; display:block;"></video>`
      : `<div style="padding:28px 14px; text-align:center; background:#000;">
           <div style="font-size:32px; margin-bottom:6px;">🌐</div>
           <div class="muted" style="margin-bottom:10px;">External platform video — open inside Smart Browser or Native In-App Browser.</div>
           <button class="btn-primary btn-sm" onclick="RJBrowser.openSmart('${escapeHtml(v.sourceUrl || v.streamUrl)}')">Watch in Browser</button>
         </div>`;

    const html = `
      <div class="player-stage" style="margin-bottom:10px;">${playerHtml}</div>

      <div style="font-weight:800; font-size:15px; line-height:1.3;">${escapeHtml(v.title)}</div>
      <div class="muted" style="margin-top:3px;">${escapeHtml(v.channel)} • ${escapeHtml(v.views)} • ${escapeHtml(v.time)}</div>

      <div class="form-row" style="margin-top:10px; flex-wrap:wrap; gap:6px;">
        <select class="select" id="ytQualitySel" style="width:auto; flex:1; min-width:125px;">
          <option value="144p" ${curQ === '144p' ? 'selected' : ''}>144p (Data Saver)</option>
          <option value="240p" ${curQ === '240p' ? 'selected' : ''}>240p (Low)</option>
          <option value="360p" ${curQ === '360p' ? 'selected' : ''}>360p (Standard)</option>
          <option value="480p" ${curQ === '480p' ? 'selected' : ''}>480p (SD)</option>
          <option value="720p" ${curQ === '720p' ? 'selected' : ''}>720p (HD)</option>
          <option value="1080p" ${curQ === '1080p' ? 'selected' : ''}>1080p (Full HD)</option>
          <option value="4k" ${curQ === '4k' ? 'selected' : ''}>4K HDR ${isVip() ? '👑 VIP' : '🔒 VIP'}</option>
        </select>
        <button class="btn-secondary btn-sm" id="ytWatchLikeBtn">${liked ? '👍 Liked' : '👍 Like'}</button>
        <button class="btn-primary btn-sm" id="ytWatchDlBtn">⬇ Download</button>
      </div>

      <div class="card" style="margin-top:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <div class="form-label" style="margin:0;">💬 Comments (${comments.length})</div>
          <span class="tag">${isVip() ? '👑 VIP Badge' : 'Viewer'}</span>
        </div>
        <div class="form-row" style="margin-bottom:10px;">
          <input class="input" id="ytCommentInp" placeholder="Write a comment..." />
          <button class="btn-primary btn-sm" id="ytCommentPostBtn">Post</button>
        </div>
        <div id="ytCommentsList">
          ${comments.length ? comments.map((c, idx) => `
            <div class="yt-comment">
              <div class="yt-comment-avatar">${c.vip ? '👑' : '👤'}</div>
              <div style="flex:1; min-width:0;">
                <div style="font-size:12px; font-weight:700;">${escapeHtml(c.author)} ${c.vip ? '<span class="tag amber">VIP</span>' : ''} <span class="muted" style="font-weight:400; font-size:10.5px;">• ${new Date(c.time).toLocaleString()}</span></div>
                <div style="font-size:12.5px; margin-top:2px;">${escapeHtml(c.text)}</div>
              </div>
              <button class="btn-danger btn-sm" data-cdel="${idx}" style="padding:4px 7px;">✕</button>
            </div>
          `).join('') : `<div class="muted">No comments yet. Be the first to comment!</div>`}
        </div>
      </div>
    `;

    RJApp.openModal('Now Watching', html);
    RJDB.addPlaybackHistory({ title: v.title, type: 'video', srcKey: v.id, url: v.streamUrl || v.sourceUrl, progress: 0 });
    RJApp.renderHomeSections();

    document.getElementById('ytQualitySel').onchange = (e) => {
      const q = e.target.value;
      if (q === '4k' && !isVip()) {
        e.target.value = '1080p';
        RJApp.toast('Enable 👑 VIP Mode on top header to unlock 4K HDR!');
        return;
      }
      RJDB.updateSettings({ defaultQuality: q });
      const vid = document.getElementById('ytWatchVideo');
      if (vid) {
        vid.style.filter = q === '144p' || q === '240p' ? 'blur(0.4px)' : 'none';
      }
      RJApp.toast(`Video resolution set to ${q.toUpperCase()}`);
    };

    document.getElementById('ytWatchLikeBtn').onclick = () => {
      db.likes = db.likes || {};
      db.likes[v.id] = !db.likes[v.id];
      RJDB.save();
      openWatch(v);
      render();
    };

    document.getElementById('ytWatchDlBtn').onclick = () => openQualityDownload(v);

    document.getElementById('ytCommentPostBtn').onclick = () => {
      const inp = document.getElementById('ytCommentInp');
      const txt = inp.value.trim();
      if (!txt) return RJApp.toast('Write a comment first');
      db.comments[v.id] = db.comments[v.id] || [];
      db.comments[v.id].unshift({
        author: isVip() ? 'RJ Flix VIP Member' : 'You',
        text: txt,
        vip: isVip(),
        time: Date.now()
      });
      RJDB.save();
      openWatch(v);
      render();
      RJApp.toast('Comment posted!');
    };

    document.querySelectorAll('[data-cdel]').forEach((b) => {
      b.onclick = () => {
        const idx = parseInt(b.getAttribute('data-cdel'), 10);
        db.comments[v.id].splice(idx, 1);
        RJDB.save();
        openWatch(v);
        render();
      };
    });
  }

  function openQualityDownload(v) {
    const qualities = [
      { label: '4K Ultra HD (2160p)', tag: 'VIP', ext: 'mp4', vipOnly: true },
      { label: 'Full HD (1080p)', tag: 'HIGH', ext: 'mp4', vipOnly: false },
      { label: 'HD (720p)', tag: 'BALANCED', ext: 'mp4', vipOnly: false },
      { label: 'SD (480p)', tag: 'SMALL', ext: 'mp4', vipOnly: false },
      { label: 'Data Saver (360p)', tag: 'LOW', ext: 'mp4', vipOnly: false },
      { label: 'Audio Only (MP3)', tag: 'MUSIC', ext: 'mp3', vipOnly: false }
    ];

    const html = `
      <div class="card" style="margin-bottom:10px;">
        <div style="font-weight:700; font-size:13.5px;">${escapeHtml(v.title)}</div>
        <div class="muted" style="font-size:11.5px;">Choose download quality (saves to Download/RJ Flix/ in APK)</div>
      </div>
      ${qualities.map((q, idx) => `
        <div class="list-item">
          <div class="list-item-icon">${q.ext === 'mp3' ? '🎵' : '🎬'}</div>
          <div class="list-item-body">
            <div class="list-item-title">${q.label} <span class="tag ${q.vipOnly ? 'amber' : 'green'}">${q.tag}</span></div>
            <div class="list-item-sub">Format: ${q.ext.toUpperCase()}</div>
          </div>
          <button class="btn-primary btn-sm" data-qpick="${idx}">${q.vipOnly && !isVip() ? '👑 VIP' : '⬇ Get'}</button>
        </div>
      `).join('')}
    `;
    RJApp.openModal('Download Quality Options', html);

    document.querySelectorAll('[data-qpick]').forEach((b) => {
      b.onclick = () => {
        const q = qualities[parseInt(b.getAttribute('data-qpick'), 10)];
        if (q.vipOnly && !isVip()) {
          RJApp.toast('Tap 👑 VIP on the header to unlock 4K downloads!');
          return;
        }
        const target = v.streamUrl || v.sourceUrl;
        if (v.isDirect && target) {
          RJDownloader.startRealDownload(target, `${v.title}_${q.tag}`, q.ext);
          RJApp.closeModal();
        } else {
          RJApp.closeModal();
          RJApp.switchView('downloads');
          document.getElementById('dlUrlInput').value = target;
          RJDownloader.analyzeUrl(target);
        }
      };
    });
  }

  function openAddVideoModal() {
    RJApp.openModal('Add Video to Home Feed', `
      <div class="card">
        <div class="form-group">
          <label class="form-label">Title</label>
          <input class="input" id="avTitle" placeholder="My Video Title" />
        </div>
        <div class="form-group">
          <label class="form-label">Video URL (Direct MP4, YouTube, TikTok, FB, IG, X)</label>
          <input class="input" id="avUrl" placeholder="https://..." />
        </div>
        <div class="form-group">
          <label class="form-label">Category</label>
          <select class="select" id="avCat">
            <option>Custom</option><option>Music</option><option>Movies</option><option>Shorts</option><option>Tech</option><option>Gaming</option>
          </select>
        </div>
        <button class="btn-primary" style="width:100%;" id="avSaveBtn">Add to Feed</button>
      </div>
    `);
    document.getElementById('avSaveBtn').onclick = () => {
      const title = document.getElementById('avTitle').value.trim();
      const url = document.getElementById('avUrl').value.trim();
      if (!url) return RJApp.toast('Enter a video URL');
      const isDirect = /\.(mp4|webm|mkv|mov)(\?|$)/i.test(url);
      const db = RJDB.get();
      db.customFeed = db.customFeed || [];
      db.customFeed.unshift({
        id: RJDB.uid('cv'),
        title: title || url.split('/').pop() || 'Saved Video',
        channel: 'My Feed',
        avatar: '⭐',
        views: 'Custom',
        time: 'Just now',
        duration: 'HD',
        category: document.getElementById('avCat').value,
        qualityBadge: isVip() ? '4K VIP' : 'HD',
        thumb: '',
        streamUrl: isDirect ? url : '',
        sourceUrl: url,
        isDirect
      });
      RJDB.save();
      RJApp.closeModal();
      render();
      RJApp.toast('Added to Home Feed!');
    };
  }

  return { render, toggleVip, applyVipUi, openWatch, openQualityDownload };
})();
