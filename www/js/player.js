/* RJ Flix — Advanced Video & Music Player */
window.RJPlayer = (() => {
  let currentMode = 'video';
  let currentMeta = { title: 'No media loaded', type: 'video', srcKey: '' };
  let abA = null;
  let abB = null;
  let sleepTimerId = null;

  function renderModal(initialMode = 'video') {
    currentMode = initialMode;
    const html = `
      <div class="seg-tabs">
        <button class="seg-tab ${currentMode === 'video' ? 'active' : ''}" id="plTabVideo">🎬 Video Player</button>
        <button class="seg-tab ${currentMode === 'audio' ? 'active' : ''}" id="plTabAudio">🎵 Music Player</button>
      </div>

      <div class="player-stage" id="plVideoStage" style="display:${currentMode === 'video' ? 'block' : 'none'}">
        <video id="rjVideoEl" controls playsinline preload="metadata"></video>
      </div>

      <div class="card" id="plAudioStage" style="display:${currentMode === 'audio' ? 'block' : 'none'}; text-align:center;">
        <div style="font-size:40px; margin-bottom:6px;">🎧</div>
        <div id="plAudioTitle" style="font-weight:700; font-size:14px;">No audio loaded</div>
        <div class="eq-bars" id="plEqBars" style="margin:10px auto;">
          <span></span><span></span><span></span><span></span>
        </div>
        <audio id="rjAudioEl" controls style="width:100%; margin-top:8px;"></audio>
      </div>

      <div class="card" style="margin-top:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div style="min-width:0;">
            <div id="plNowTitle" style="font-weight:700; font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${currentMeta.title}</div>
            <div class="muted" id="plNowInfo">Load a local file or direct MP4/WebM/MP3 URL</div>
          </div>
          <button class="btn-secondary btn-sm" id="plFavBtn">♡ Save</button>
        </div>

        <div class="form-row" style="margin-top:10px;">
          <input class="input" id="plUrlInput" placeholder="Direct video/audio URL (MP4, WebM, MP3)..." />
          <button class="btn-primary btn-sm" id="plLoadUrlBtn">Play</button>
        </div>

        <div class="form-row" style="margin-top:8px; flex-wrap:wrap;">
          <label class="btn-secondary btn-sm" style="cursor:pointer;">
            📂 Open Local File
            <input type="file" id="plFileInput" accept="video/*,audio/*" hidden />
          </label>
          <label class="btn-secondary btn-sm" style="cursor:pointer;">
            💬 Load Subtitle (.vtt)
            <input type="file" id="plSubInput" accept=".vtt,.srt" hidden />
          </label>
          <button class="btn-secondary btn-sm" id="plPipBtn">🗔 PiP</button>
        </div>
      </div>

      <div class="card" style="margin-top:10px;">
        <div class="form-label">Playback Controls</div>
        <div class="form-row" style="flex-wrap:wrap;">
          <select class="select" id="plSpeedSel" style="width:auto; flex:1;">
            <option value="0.5">0.5× Speed</option>
            <option value="0.75">0.75× Speed</option>
            <option value="1" selected>1.0× Normal</option>
            <option value="1.25">1.25× Speed</option>
            <option value="1.5">1.5× Speed</option>
            <option value="2">2.0× Speed</option>
          </select>
          <select class="select" id="plEqPreset" style="width:auto; flex:1;">
            <option value="flat">EQ: Flat</option>
            <option value="bass">EQ: Bass Boost</option>
            <option value="vocal">EQ: Vocal</option>
            <option value="cinema">EQ: Cinema</option>
          </select>
        </div>
        <div class="form-row" style="margin-top:8px; flex-wrap:wrap;">
          <button class="btn-secondary btn-sm" id="plAbBtn">A-B Repeat: Off</button>
          <button class="btn-secondary btn-sm" id="plLoopBtn">🔁 Loop: Off</button>
          <select class="select" id="plSleepSel" style="width:auto;">
            <option value="0">Sleep: Off</option>
            <option value="5">5 min</option>
            <option value="15">15 min</option>
            <option value="30">30 min</option>
            <option value="60">60 min</option>
          </select>
        </div>
      </div>
    `;

    RJApp.openModal(currentMode === 'video' ? 'Advanced Video Player' : 'Music Player', html);
    bindEvents();
  }

  function activeMediaEl() {
    return document.getElementById(currentMode === 'video' ? 'rjVideoEl' : 'rjAudioEl');
  }

  function bindEvents() {
    const vEl = document.getElementById('rjVideoEl');
    const aEl = document.getElementById('rjAudioEl');
    const eqBars = document.getElementById('plEqBars');

    const switchMode = (mode) => {
      currentMode = mode;
      document.getElementById('plTabVideo').classList.toggle('active', mode === 'video');
      document.getElementById('plTabAudio').classList.toggle('active', mode === 'audio');
      document.getElementById('plVideoStage').style.display = mode === 'video' ? 'block' : 'none';
      document.getElementById('plAudioStage').style.display = mode === 'audio' ? 'block' : 'none';
    };

    document.getElementById('plTabVideo').onclick = () => switchMode('video');
    document.getElementById('plTabAudio').onclick = () => switchMode('audio');

    const setSource = (url, title, type = currentMode, srcKey = url) => {
      switchMode(type);
      const el = activeMediaEl();
      el.src = url;
      el.play().catch(() => {});
      currentMeta = { title, type, srcKey };
      document.getElementById('plNowTitle').textContent = title;
      document.getElementById('plAudioTitle').textContent = title;
      document.getElementById('plNowInfo').textContent = type === 'audio' ? 'Audio stream ready' : 'Video playback active';
      if (!srcKey.startsWith('blob:')) {
        RJDB.addPlaybackHistory({ title, type, srcKey, url: srcKey, progress: 0 });
      } else {
        RJDB.addPlaybackHistory({ title, type, srcKey: `local:${title}`, url: '', progress: 0 });
      }
      RJApp.renderHomeSections();
    };

    document.getElementById('plLoadUrlBtn').onclick = () => {
      const url = document.getElementById('plUrlInput').value.trim();
      if (!url) return RJApp.toast('Enter a valid direct media URL');
      const isAudio = /\.(mp3|wav|ogg|m4a|flac)(\?|$)/i.test(url);
      const title = url.split('/').pop().split('?')[0] || 'Online Stream';
      setSource(url, title, isAudio ? 'audio' : 'video', url);
    };

    document.getElementById('plFileInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      const isAudio = file.type.startsWith('audio/');
      setSource(url, file.name, isAudio ? 'audio' : 'video', url);
      RJApp.toast(`Loaded: ${file.name}`);
    };

    document.getElementById('plSubInput').onchange = (e) => {
      const file = e.target.files[0];
      if (!file || !vEl) return;
      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = file.name;
      track.srclang = 'en';
      track.default = true;
      track.src = URL.createObjectURL(file);
      vEl.appendChild(track);
      RJApp.toast(`Subtitle attached: ${file.name}`);
    };

    document.getElementById('plSpeedSel').onchange = (e) => {
      const rate = parseFloat(e.target.value) || 1;
      if (vEl) vEl.playbackRate = rate;
      if (aEl) aEl.playbackRate = rate;
      RJApp.toast(`Playback speed: ${rate}×`);
    };

    document.getElementById('plEqPreset').onchange = (e) => {
      RJApp.toast(`Equalizer preset: ${e.target.value.toUpperCase()} (native DSP enhanced in APK)`);
    };

    document.getElementById('plLoopBtn').onclick = (e) => {
      const el = activeMediaEl();
      el.loop = !el.loop;
      e.target.textContent = el.loop ? '🔁 Loop: On' : '🔁 Loop: Off';
    };

    document.getElementById('plAbBtn').onclick = (e) => {
      const el = activeMediaEl();
      if (abA === null) {
        abA = el.currentTime || 0;
        e.target.textContent = `A-B: A=${abA.toFixed(1)}s`;
      } else if (abB === null) {
        abB = Math.max(abA + 1, el.currentTime || abA + 5);
        e.target.textContent = `A-B: ${abA.toFixed(0)}s-${abB.toFixed(0)}s`;
        RJApp.toast('A-B Repeat active');
      } else {
        abA = null;
        abB = null;
        e.target.textContent = 'A-B Repeat: Off';
      }
    };

    [vEl, aEl].forEach((el) => {
      if (!el) return;
      el.ontimeupdate = () => {
        if (abA !== null && abB !== null && el.currentTime >= abB) {
          el.currentTime = abA;
        }
      };
      el.onplay = () => eqBars && eqBars.classList.add('playing');
      el.onpause = () => eqBars && eqBars.classList.remove('playing');
    });

    document.getElementById('plSleepSel').onchange = (e) => {
      clearTimeout(sleepTimerId);
      const mins = parseInt(e.target.value, 10);
      if (mins > 0) {
        sleepTimerId = setTimeout(() => {
          vEl && vEl.pause();
          aEl && aEl.pause();
          RJApp.toast('Sleep timer paused playback');
        }, mins * 60000);
        RJApp.toast(`Sleep timer set for ${mins} min`);
      }
    };

    document.getElementById('plPipBtn').onclick = async () => {
      try {
        if (vEl && document.pictureInPictureEnabled) {
          await vEl.requestPictureInPicture();
        } else {
          RJApp.toast('PiP works when a video is playing in supported browsers/APK');
        }
      } catch {
        RJApp.toast('Start a video first to use Picture-in-Picture');
      }
    };

    document.getElementById('plFavBtn').onclick = () => {
      if (!currentMeta.title || currentMeta.title === 'No media loaded') {
        return RJApp.toast('Load a video or audio first');
      }
      const added = RJDB.toggleFavourite({
        key: `media:${currentMeta.title}`,
        title: currentMeta.title,
        type: currentMeta.type,
        url: currentMeta.srcKey.startsWith('http') ? currentMeta.srcKey : ''
      });
      RJApp.toast(added ? 'Added to Favourites' : 'Removed from Favourites');
    };
  }

  function open(mode = 'video', url = '', title = '') {
    renderModal(mode);
    if (url) {
      document.getElementById('plUrlInput').value = url;
      document.getElementById('plLoadUrlBtn').click();
      if (title) document.getElementById('plNowTitle').textContent = title;
    }
  }

  return { open };
})();
