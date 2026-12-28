/* RJ Flix — All Tools Dashboard (34 Deduplicated Modules) */
window.RJTools = (() => {
  let vaultUnlocked = false;

  const DNS_PROVIDERS = [
    { id: 'adguard', name: 'AdGuard DNS', host: 'dns.adguard-dns.com', desc: 'Blocks ads & trackers at DNS level' },
    { id: 'cloudflare', name: 'Cloudflare Family', host: 'family.cloudflare-dns.com', desc: 'Malware & adult content filtering' },
    { id: 'quad9', name: 'Quad9', host: 'dns.quad9.net', desc: 'Security-focused threat blocking DNS' },
    { id: 'mullvad', name: 'Mullvad AdBlock', host: 'adblock.dns.mullvad.net', desc: 'Privacy-first no-log ad-blocking DNS' },
    { id: 'cleanbrowsing', name: 'CleanBrowsing', host: 'family-filter-dns.cleanbrowsing.org', desc: 'Strict family safety filter' }
  ];

  function openTool(key) {
    switch (key) {
      case 'ai_dir':
      case 'ai_mgmt':
        return openAiDirectory();
      case 'github_dir':
      case 'github_tools':
        return openGitHubDirectory();
      case 'media_studio':
        return openMediaStudio();
      case 'translate_ocr':
        return openTranslateOcr();
      case 'ai_assistant':
        return openAiAssistant();
      case 'vault':
      case 'security':
        return openVault();
      case 'vpn':
      case 'dns':
      case 'network':
        return openNetworkPrivacy();
      case 'torrent':
        return openTorrentManager();
      case 'recycle_bin':
        return openRecycleBin();
      case 'backup':
        return openBackupRestore();
      case 'file_manager':
      case 'status_saver':
        return openFileManager();
      case 'platforms':
      case 'youtube':
        return openPlatformsDirectory();
      case 'video_player':
        return RJPlayer.open('video');
      case 'music_player':
        return RJPlayer.open('audio');
      case 'browser':
        return RJApp.switchView('browser');
      case 'downloader':
      case 'site_dl':
        return RJApp.switchView('downloads');
      case 'collection':
        return RJApp.switchView('library');
      case 'updates':
        return openUpdateManager();
      case 'settings':
      case 'personalization':
      case 'performance':
        return RJApp.openSettingsModal();
      case 'notifications':
        return RJApp.openNotificationsModal();
      case 'support':
        return openAboutAndSupport();
      default:
        return RJApp.openSettingsModal();
    }
  }

  /* ---- 1. AI Website Directory ---- */
  function openAiDirectory() {
    const db = RJDB.get();
    const combined = [...db.customAiTools, ...(RJApp.data.aiSites || [])];
    const renderList = (query = '', cat = 'All') => {
      const q = query.trim().toLowerCase();
      const filtered = combined.filter((item) => {
        const matchCat = cat === 'All' || item.category === cat || item.price === cat;
        const matchQ = !q || item.name.toLowerCase().includes(q) || (item.desc || '').toLowerCase().includes(q) || (item.category || '').toLowerCase().includes(q);
        return matchCat && matchQ;
      });
      const el = document.getElementById('aiDirList');
      if (!el) return;
      el.innerHTML = filtered.length ? filtered.map((s) => `
        <div class="list-item">
          <div class="list-item-icon">${s.icon || '🤖'}</div>
          <div class="list-item-body">
            <div class="list-item-title">${s.name} <span class="tag">${s.price || 'Web'}</span></div>
            <div class="list-item-sub">${s.category} • ${s.desc || s.url}</div>
          </div>
          <button class="btn-secondary btn-sm" onclick="RJBrowser.navigate('${s.url}'); RJApp.closeModal(); RJApp.switchView('browser');">Open</button>
        </div>
      `).join('') : `<div class="muted">No matching AI websites found.</div>`;
    };

    const html = `
      <div class="form-row" style="margin-bottom:8px;">
        <input class="input" id="aiSearchInp" placeholder="Search AI tools (chat, image, coding)..." />
        <button class="btn-primary btn-sm" id="aiAddToggleBtn">＋ Add</button>
      </div>
      <div class="chip-scroll" id="aiCatChips" style="margin-bottom:10px;">
        ${['All', 'Chatbot', 'Image', 'Video', 'Audio', 'Coding', 'Research', 'Writing', 'Translation', 'Free', 'Freemium'].map((c, i) =>
          `<button class="filter-pill ${i === 0 ? 'active' : ''}" data-cat="${c}">${c}</button>`
        ).join('')}
      </div>
      <div id="aiAddForm" class="card hidden" style="margin-bottom:10px;">
        <div class="form-label">Add Custom AI Website</div>
        <div class="form-group"><input class="input" id="aiNewName" placeholder="Tool name" /></div>
        <div class="form-group"><input class="input" id="aiNewUrl" placeholder="https://example.com" /></div>
        <div class="form-row">
          <select class="select" id="aiNewCat">
            <option>Chatbot</option><option>Image</option><option>Video</option><option>Audio</option><option>Coding</option><option>Research</option><option>Writing</option>
          </select>
          <select class="select" id="aiNewPrice">
            <option>Free</option><option>Freemium</option><option>Paid</option>
          </select>
        </div>
        <button class="btn-primary" style="width:100%; margin-top:8px;" id="aiSaveNewBtn">Save AI Tool</button>
      </div>
      <div id="aiDirList"></div>
    `;
    RJApp.openModal('AI Website Directory', html);
    let activeCat = 'All';
    renderList('', activeCat);

    document.getElementById('aiSearchInp').oninput = (e) => renderList(e.target.value, activeCat);
    document.querySelectorAll('#aiCatChips .filter-pill').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('#aiCatChips .filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeCat = btn.getAttribute('data-cat');
        renderList(document.getElementById('aiSearchInp').value, activeCat);
      };
    });
    document.getElementById('aiAddToggleBtn').onclick = () => {
      document.getElementById('aiAddForm').classList.toggle('hidden');
    };
    document.getElementById('aiSaveNewBtn').onclick = () => {
      const name = document.getElementById('aiNewName').value.trim();
      const url = document.getElementById('aiNewUrl').value.trim();
      if (!name || !url) return RJApp.toast('Name and URL required');
      const item = {
        id: RJDB.uid('ai'),
        name,
        url: url.startsWith('http') ? url : `https://${url}`,
        category: document.getElementById('aiNewCat').value,
        price: document.getElementById('aiNewPrice').value,
        icon: '🤖',
        desc: 'Custom user AI tool'
      };
      db.customAiTools.unshift(item);
      RJDB.save();
      RJApp.toast('Added to AI Directory');
      openAiDirectory();
    };
  }

  /* ---- 2. GitHub AI Directory ---- */
  function openGitHubDirectory() {
    const html = `
      <div class="form-row" style="margin-bottom:10px;">
        <input class="input" id="ghSearchInp" placeholder="Search live GitHub AI repositories..." />
        <button class="btn-primary btn-sm" id="ghSearchBtn">Search</button>
      </div>
      <div id="ghStatus" class="muted" style="margin-bottom:8px;">Showing curated open-source projects (search uses GitHub REST API).</div>
      <div id="ghList"></div>
    `;
    RJApp.openModal('GitHub AI Directory', html);

    const renderRepos = (repos) => {
      const listEl = document.getElementById('ghList');
      if (!listEl) return;
      listEl.innerHTML = repos.map((r) => `
        <div class="card" style="padding:12px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:13.5px; color:var(--cyan);">🐙 ${r.full_name}</div>
              <div class="muted" style="margin-top:3px;">${r.description || 'No description'}</div>
            </div>
            <span class="tag">${r.language || 'Code'}</span>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:9px; flex-wrap:wrap; gap:6px;">
            <div class="muted" style="font-size:11.5px;">⭐ ${(r.stargazers_count || 0).toLocaleString()} &nbsp; 🍴 ${(r.forks_count || 0).toLocaleString()}</div>
            <div style="display:flex; gap:6px;">
              <button class="btn-secondary btn-sm" onclick="navigator.clipboard?.writeText('${r.html_url}.git'); RJApp.toast('Clone URL copied!');">Clone</button>
              <button class="btn-primary btn-sm" onclick="window.open('${r.html_url}', '_blank', 'noopener')">View</button>
            </div>
          </div>
        </div>
      `).join('');
    };

    renderRepos(RJApp.data.githubRepos || []);

    const doSearch = async () => {
      const q = document.getElementById('ghSearchInp').value.trim();
      if (!q) return renderRepos(RJApp.data.githubRepos || []);
      const statusEl = document.getElementById('ghStatus');
      statusEl.textContent = 'Searching GitHub REST API...';
      try {
        const res = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&per_page=10`);
        if (!res.ok) throw new Error('API limit');
        const json = await res.json();
        statusEl.textContent = `Found ${json.total_count?.toLocaleString() || 0} repositories (showing top ${json.items?.length || 0}).`;
        renderRepos(json.items || []);
      } catch {
        statusEl.textContent = 'GitHub API unavailable offline — showing filtered local catalog.';
        const local = (RJApp.data.githubRepos || []).filter((r) =>
          r.full_name.toLowerCase().includes(q.toLowerCase()) ||
          (r.description || '').toLowerCase().includes(q.toLowerCase())
        );
        renderRepos(local);
      }
    };

    document.getElementById('ghSearchBtn').onclick = doSearch;
    document.getElementById('ghSearchInp').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doSearch();
    });
  }

  /* ---- 3. Media Studio (Image Compressor / Resizer / Format Converter) ---- */
  function openMediaStudio() {
    const html = `
      <div class="card">
        <div class="form-label">Image Compressor, Resizer & Format Converter</div>
        <label class="btn-secondary" style="width:100%; cursor:pointer; margin-bottom:10px;">
          🖼️ Choose Image File
          <input type="file" id="msImgInput" accept="image/*" hidden />
        </label>
        <div class="form-row">
          <div style="flex:1;">
            <label class="form-label">Format</label>
            <select class="select" id="msFormat">
              <option value="image/jpeg">JPG</option>
              <option value="image/webp">WEBP</option>
              <option value="image/png">PNG</option>
            </select>
          </div>
          <div style="flex:1;">
            <label class="form-label">Quality (<span id="msQualVal">80</span>%)</label>
            <input type="range" id="msQual" min="20" max="100" value="80" style="width:100%;" />
          </div>
        </div>
        <div class="form-row" style="margin-top:8px;">
          <div style="flex:1;">
            <label class="form-label">Max Width (px)</label>
            <input type="number" class="input" id="msMaxW" value="1280" />
          </div>
          <div style="flex:1;">
            <label class="form-label">Rotate</label>
            <select class="select" id="msRotate">
              <option value="0">0°</option>
              <option value="90">90°</option>
              <option value="180">180°</option>
              <option value="270">270°</option>
            </select>
          </div>
        </div>
        <button class="btn-primary" id="msProcessBtn" style="width:100%; margin-top:12px;">Convert & Download</button>
        <div id="msInfo" class="muted" style="margin-top:8px;">Select an image to process locally on your device (zero uploads).</div>
        <canvas id="msCanvas" style="display:none;"></canvas>
      </div>
      <div class="card">
        <div class="form-label">Native APK Studio Engines</div>
        <p class="muted">FFmpeg-powered <strong>Video to MP3</strong>, <strong>Video Trimmer</strong>, <strong>Merger</strong>, <strong>GIF Maker</strong>, and <strong>Audio Noise Reduction</strong> connect through <code>MediaStudioPlugin.kt</code> in the Android build.</p>
      </div>
    `;
    RJApp.openModal('Media Studio', html);

    let loadedImg = null;
    let origName = 'rjflix-image';
    document.getElementById('msQual').oninput = (e) => {
      document.getElementById('msQualVal').textContent = e.target.value;
    };
    document.getElementById('msImgInput').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      origName = f.name.replace(/\.[^.]+$/, '');
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          loadedImg = img;
          document.getElementById('msInfo').textContent = `Loaded ${f.name} (${img.width}×${img.height}, ${(f.size / 1024).toFixed(1)} KB)`;
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
    };
    document.getElementById('msProcessBtn').onclick = () => {
      if (!loadedImg) return RJApp.toast('Choose an image first');
      const fmt = document.getElementById('msFormat').value;
      const qual = parseInt(document.getElementById('msQual').value, 10) / 100;
      const maxW = parseInt(document.getElementById('msMaxW').value, 10) || loadedImg.width;
      const rot = parseInt(document.getElementById('msRotate').value, 10) || 0;
      const scale = Math.min(1, maxW / loadedImg.width);
      const w = Math.round(loadedImg.width * scale);
      const h = Math.round(loadedImg.height * scale);
      const canvas = document.getElementById('msCanvas');
      const ctx = canvas.getContext('2d');
      if (rot === 90 || rot === 270) {
        canvas.width = h;
        canvas.height = w;
      } else {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(loadedImg, -w / 2, -h / 2, w, h);
      ctx.restore();
      const ext = fmt.split('/')[1] === 'jpeg' ? 'jpg' : fmt.split('/')[1];
      const dataUrl = canvas.toDataURL(fmt, qual);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${origName}-rjflix.${ext}`;
      a.click();
      document.getElementById('msInfo').textContent = `Exported ${origName}-rjflix.${ext} (${w}×${h})!`;
      RJApp.toast('Image converted & saved!');
    };
  }

  /* ---- 4. Translation & OCR (TTS / STT + Workspace) ---- */
  function openTranslateOcr() {
    const html = `
      <div class="card">
        <div class="form-label">Text-to-Speech & Speech-to-Text Hub</div>
        <textarea class="textarea" id="trInput" placeholder="Enter English or Bangla text to speak, copy, or send to translator..."></textarea>
        <div class="form-row" style="margin-top:8px; flex-wrap:wrap;">
          <button class="btn-primary btn-sm" id="trSpeakBtn">🔊 Speak (TTS)</button>
          <button class="btn-secondary btn-sm" id="trMicBtn">🎙️ Dictate (STT)</button>
          <button class="btn-secondary btn-sm" id="trCopyBtn">📋 Copy</button>
          <button class="btn-secondary btn-sm" id="trGoogleBtn">🌐 Open Translate</button>
        </div>
      </div>
      <div class="card">
        <div class="form-label">ML Kit OCR & Offline Translation</div>
        <p class="muted">Camera Text Scanner, PDF OCR, Handwriting Recognition, and offline EN ↔ BN language packs are wired to <code>OCRPlugin.kt</code> in the Android Web APK build.</p>
      </div>
    `;
    RJApp.openModal('Translation & OCR', html);

    document.getElementById('trSpeakBtn').onclick = () => {
      const text = document.getElementById('trInput').value.trim();
      if (!text) return RJApp.toast('Enter text first');
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = /[\u0980-\u09FF]/.test(text) ? 'bn-BD' : 'en-US';
        speechSynthesis.speak(utt);
      } else {
        RJApp.toast('Speech synthesis not supported on this device');
      }
    };
    document.getElementById('trMicBtn').onclick = () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return RJApp.toast('Voice dictation not supported in this WebView');
      const rec = new SR();
      rec.lang = RJDB.get().settings.language === 'bn' ? 'bn-BD' : 'en-US';
      rec.onresult = (ev) => {
        const txt = ev.results[0][0].transcript;
        document.getElementById('trInput').value += (document.getElementById('trInput').value ? ' ' : '') + txt;
      };
      rec.start();
      RJApp.toast('Listening...');
    };
    document.getElementById('trCopyBtn').onclick = () => {
      navigator.clipboard?.writeText(document.getElementById('trInput').value);
      RJApp.toast('Text copied');
    };
    document.getElementById('trGoogleBtn').onclick = () => {
      const txt = document.getElementById('trInput').value.trim();
      window.open(`https://translate.google.com/?sl=auto&tl=${RJDB.get().settings.language === 'bn' ? 'en' : 'bn'}&text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
    };
  }

  /* ---- 5. AI Assistant Hub ---- */
  function openAiAssistant() {
    const db = RJDB.get();
    const prompts = [
      'Summarize a video link into 5 bullet points',
      'Translate this paragraph into natural Bangla',
      'Explain this code snippet step by step',
      'Suggest 5 open-source AI projects for Android'
    ];
    const renderChat = () => {
      const box = document.getElementById('aiChatBox');
      if (!box) return;
      if (!db.aiChats.length) {
        box.innerHTML = `<div class="chat-msg bot">Hello! I am your RJ Flix local assistant hub. Pick a prompt below or launch Gemini, ChatGPT, Claude, or Perplexity anytime from the AI Directory.</div>`;
        return;
      }
      box.innerHTML = db.aiChats.map((m) => `<div class="chat-msg ${m.role}">${m.text}</div>`).join('');
      box.scrollTop = box.scrollHeight;
    };

    const html = `
      <div class="chat-box" id="aiChatBox"></div>
      <div class="chip-scroll" style="margin-bottom:8px;">
        ${prompts.map((p) => `<button class="filter-pill" data-prompt="${p}">${p.slice(0, 26)}…</button>`).join('')}
      </div>
      <div class="form-row">
        <input class="input" id="aiChatInp" placeholder="Ask or save a prompt note..." />
        <button class="btn-primary btn-sm" id="aiSendBtn">Send</button>
      </div>
      <div class="form-row" style="margin-top:8px; justify-content:space-between;">
        <button class="btn-secondary btn-sm" id="aiOpenDirBtn">Open AI Websites</button>
        <button class="btn-danger btn-sm" id="aiClearBtn">Clear Chat</button>
      </div>
    `;
    RJApp.openModal('AI Assistant Hub', html);
    renderChat();

    const sendMsg = (txt) => {
      const t = (txt || '').trim();
      if (!t) return;
      db.aiChats.push({ role: 'user', text: t });
      const reply = `Saved prompt in RJ Flix:\n"${t}"\n\nTip: Tap "Open AI Websites" to run live inference with Gemini, ChatGPT, Claude, or Perplexity (zero tracking inside RJ Flix).`;
      db.aiChats.push({ role: 'bot', text: reply });
      RJDB.save();
      renderChat();
    };
    document.getElementById('aiSendBtn').onclick = () => {
      const inp = document.getElementById('aiChatInp');
      sendMsg(inp.value);
      inp.value = '';
    };
    document.querySelectorAll('[data-prompt]').forEach((b) => {
      b.onclick = () => sendMsg(b.getAttribute('data-prompt'));
    });
    document.getElementById('aiOpenDirBtn').onclick = () => openAiDirectory();
    document.getElementById('aiClearBtn').onclick = () => {
      db.aiChats = [];
      RJDB.save();
      renderChat();
    };
  }

  /* ---- 6. Private Vault (SHA-256 PIN Lock) ---- */
  function openVault() {
    const db = RJDB.get();
    if (!db.settings.vaultPinHash) {
      RJApp.openModal('Setup Private Vault PIN', `
        <div class="card">
          <div style="text-align:center; font-size:32px; margin-bottom:6px;">🔐</div>
          <p class="muted" style="text-align:center; margin-bottom:12px;">Create a 4–6 digit PIN to lock your private notes & links. Stored locally as a SHA-256 hash.</p>
          <input class="input" type="password" inputmode="numeric" id="vNewPin" placeholder="Enter new PIN (min 4 digits)" />
          <button class="btn-primary" style="width:100%; margin-top:10px;" id="vSetPinBtn">Set PIN & Unlock</button>
        </div>
      `);
      document.getElementById('vSetPinBtn').onclick = async () => {
        const pin = document.getElementById('vNewPin').value.trim();
        if (pin.length < 4) return RJApp.toast('PIN must be at least 4 digits');
        const hash = await RJDB.hashPin(pin);
        RJDB.updateSettings({ vaultPinHash: hash });
        vaultUnlocked = true;
        RJApp.toast('Private Vault locked with your PIN');
        openVault();
      };
      return;
    }

    if (!vaultUnlocked) {
      RJApp.openModal('Unlock Private Vault', `
        <div class="card" style="text-align:center;">
          <div style="font-size:34px; margin-bottom:8px;">🔒</div>
          <p class="muted" style="margin-bottom:12px;">Enter your Private Vault PIN (Biometric fingerprint unlocks automatically in APK).</p>
          <input class="input" type="password" inputmode="numeric" id="vPinInp" placeholder="Enter PIN" style="text-align:center; letter-spacing:4px;" />
          <button class="btn-primary" style="width:100%; margin-top:10px;" id="vUnlockBtn">Unlock Vault</button>
        </div>
      `);
      document.getElementById('vUnlockBtn').onclick = async () => {
        const pin = document.getElementById('vPinInp').value.trim();
        const hash = await RJDB.hashPin(pin);
        if (hash === db.settings.vaultPinHash) {
          vaultUnlocked = true;
          openVault();
        } else {
          RJApp.toast('Incorrect PIN');
        }
      };
      return;
    }

    const html = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span class="tag green">Unlocked</span>
        <button class="btn-secondary btn-sm" id="vLockBtn">Lock Now</button>
      </div>
      <div class="card" style="margin-bottom:10px;">
        <div class="form-label">Add Private Note / Link</div>
        <div class="form-group"><input class="input" id="vItemTitle" placeholder="Title" /></div>
        <div class="form-group"><textarea class="textarea" id="vItemBody" placeholder="Secret note, private link, or media reference..."></textarea></div>
        <button class="btn-primary btn-sm" id="vAddBtn">Save to Vault</button>
      </div>
      <div id="vItemsList">
        ${db.vaultItems.length ? db.vaultItems.map((it) => `
          <div class="list-item">
            <div class="list-item-icon">🔏</div>
            <div class="list-item-body">
              <div class="list-item-title">${it.title}</div>
              <div class="list-item-sub">${it.body}</div>
            </div>
            <button class="btn-danger btn-sm" data-vdel="${it.id}">🗑</button>
          </div>
        `).join('') : `<div class="muted">No private items saved yet.</div>`}
      </div>
    `;
    RJApp.openModal('Private Vault', html);
    document.getElementById('vLockBtn').onclick = () => {
      vaultUnlocked = false;
      RJApp.toast('Vault locked');
      openVault();
    };
    document.getElementById('vAddBtn').onclick = () => {
      const title = document.getElementById('vItemTitle').value.trim();
      const body = document.getElementById('vItemBody').value.trim();
      if (!title && !body) return RJApp.toast('Enter a title or note');
      db.vaultItems.unshift({ id: RJDB.uid('v'), title: title || 'Private Note', body, time: Date.now() });
      RJDB.save();
      openVault();
    };
    document.querySelectorAll('[data-vdel]').forEach((b) => {
      b.onclick = () => {
        const id = b.getAttribute('data-vdel');
        const it = db.vaultItems.find((x) => x.id === id);
        if (it) RJDB.moveToRecycleBin('vault', it);
        db.vaultItems = db.vaultItems.filter((x) => x.id !== id);
        RJDB.save();
        openVault();
      };
    });
  }

  /* ---- 7. VPN, DNS & Network Diagnostics ---- */
  function openNetworkPrivacy() {
    const s = RJDB.get().settings;
    const online = navigator.onLine;
    const conn = navigator.connection || {};
    const html = `
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:700; font-size:14px;">WireGuard VPN Manager</div>
            <div class="muted">Status: ${s.vpnConnected ? 'Profile Active (Native tunnel in APK)' : 'Disconnected'}</div>
          </div>
          <span class="tag ${s.vpnConnected ? 'green' : 'amber'}">${s.vpnConnected ? 'ON' : 'OFF'}</span>
        </div>
        <div class="form-row" style="margin-top:10px;">
          <select class="select" id="npRegionSel">
            <option value="auto" ${s.vpnRegion === 'auto' ? 'selected' : ''}>Region: Auto Best</option>
            <option value="sg" ${s.vpnRegion === 'sg' ? 'selected' : ''}>Singapore</option>
            <option value="de" ${s.vpnRegion === 'de' ? 'selected' : ''}>Germany</option>
            <option value="us" ${s.vpnRegion === 'us' ? 'selected' : ''}>United States</option>
          </select>
          <button class="btn-primary btn-sm" id="npVpnBtn">${s.vpnConnected ? 'Disconnect' : 'Connect'}</button>
        </div>
      </div>

      <div class="card">
        <div class="form-label">DNS Privacy Manager</div>
        ${DNS_PROVIDERS.map((d) => `
          <label class="toggle-row" style="cursor:pointer;">
            <div>
              <div style="font-weight:600; font-size:13px;">${d.name}</div>
              <div class="muted" style="font-size:11px;">${d.host} • ${d.desc}</div>
            </div>
            <input type="radio" name="dnsProv" value="${d.id}" ${s.dnsProvider === d.id ? 'checked' : ''} />
          </label>
        `).join('')}
      </div>

      <div class="card">
        <div class="form-label">Network Diagnostics</div>
        <div class="grid-2">
          <div style="background:var(--bg-input); padding:10px; border-radius:12px;">
            <div class="muted">Connection</div>
            <div style="font-weight:700; color:${online ? 'var(--success)' : 'var(--error)'};">${online ? 'Online' : 'Offline'}</div>
          </div>
          <div style="background:var(--bg-input); padding:10px; border-radius:12px;">
            <div class="muted">Type / Est.</div>
            <div style="font-weight:700;">${(conn.effectiveType || '4G/Wi-Fi').toUpperCase()} ${conn.downlink ? `• ${conn.downlink} Mb/s` : ''}</div>
          </div>
        </div>
      </div>
    `;
    RJApp.openModal('VPN, DNS & Network', html);
    document.getElementById('npVpnBtn').onclick = () => {
      const next = !RJDB.get().settings.vpnConnected;
      RJDB.updateSettings({ vpnConnected: next, vpnRegion: document.getElementById('npRegionSel').value });
      RJApp.toast(next ? 'WireGuard profile armed (requires native APK config)' : 'VPN profile disconnected');
      openNetworkPrivacy();
    };
    document.querySelectorAll('input[name="dnsProv"]').forEach((r) => {
      r.onchange = () => {
        RJDB.updateSettings({ dnsProvider: r.value });
        RJApp.toast(`DNS profile set: ${r.value.toUpperCase()}`);
      };
    });
  }

  /* ---- 8. Torrent Manager ---- */
  function openTorrentManager() {
    const db = RJDB.get();
    const html = `
      <div class="card">
        <div class="form-label">Magnet Link & .torrent Queue</div>
        <div class="form-row">
          <input class="input" id="torInp" placeholder="magnet:?xt=urn:btih:..." />
          <button class="btn-primary btn-sm" id="torAddBtn">Add</button>
        </div>
        <p class="muted" style="margin-top:6px;">Web mode stores & inspects magnet tasks. Peer-to-peer libtorrent transfers run through <code>TorrentPlugin.kt</code> in the Android APK.</p>
      </div>
      <div id="torList" style="margin-top:10px;">
        ${db.torrents.length ? db.torrents.map((t) => `
          <div class="list-item">
            <div class="list-item-icon">🧲</div>
            <div class="list-item-body">
              <div class="list-item-title">${t.name}</div>
              <div class="list-item-sub">Queued (Hybrid APK) • ${new Date(t.time).toLocaleDateString()}</div>
            </div>
            <button class="btn-danger btn-sm" data-tdel="${t.id}">✕</button>
          </div>
        `).join('') : `<div class="muted">No magnet links queued yet.</div>`}
      </div>
    `;
    RJApp.openModal('Torrent Manager', html);
    document.getElementById('torAddBtn').onclick = () => {
      const val = document.getElementById('torInp').value.trim();
      if (!val) return RJApp.toast('Paste a magnet URI');
      const dn = (val.match(/dn=([^&]+)/) || [])[1];
      db.torrents.unshift({ id: RJDB.uid('tor'), name: dn ? decodeURIComponent(dn.replace(/\+/g, ' ')) : val.slice(0, 32), uri: val, time: Date.now() });
      RJDB.save();
      openTorrentManager();
    };
    document.querySelectorAll('[data-tdel]').forEach((b) => {
      b.onclick = () => {
        db.torrents = db.torrents.filter((x) => x.id !== b.getAttribute('data-tdel'));
        RJDB.save();
        openTorrentManager();
      };
    });
  }

  /* ---- 9. File Manager & Local Preview ---- */
  function openFileManager() {
    const html = `
      <div class="card">
        <div class="form-label">Local File Previewer</div>
        <label class="btn-secondary" style="width:100%; cursor:pointer;">
          📁 Select Local Video / Audio / Image / PDF
          <input type="file" id="fmFileInp" multiple hidden />
        </label>
        <div id="fmList" style="margin-top:10px;" class="muted">Choose files from your device to inspect size, type, and open instantly in RJ Flix.</div>
      </div>
      <div class="card">
        <div class="form-label">Status Saver (Hybrid)</div>
        <p class="muted">Android Scoped Storage access for authorized WhatsApp status media previews connects via <code>FilePlugin.kt</code> in the installed APK.</p>
      </div>
    `;
    RJApp.openModal('File Manager & Status Saver', html);
    document.getElementById('fmFileInp').onchange = (e) => {
      const files = Array.from(e.target.files || []);
      const list = document.getElementById('fmList');
      list.innerHTML = files.map((f, idx) => `
        <div class="list-item">
          <div class="list-item-icon">${f.type.startsWith('video/') ? '🎬' : f.type.startsWith('audio/') ? '🎵' : f.type.startsWith('image/') ? '🖼️' : '📄'}</div>
          <div class="list-item-body">
            <div class="list-item-title">${f.name}</div>
            <div class="list-item-sub">${(f.size / 1024).toFixed(1)} KB • ${f.type || 'file'}</div>
          </div>
          <button class="btn-primary btn-sm" data-open-f="${idx}">Open</button>
        </div>
      `).join('');
      list.querySelectorAll('[data-open-f]').forEach((b) => {
        b.onclick = () => {
          const f = files[parseInt(b.getAttribute('data-open-f'), 10)];
          const url = URL.createObjectURL(f);
          if (f.type.startsWith('video/')) RJPlayer.open('video', url, f.name);
          else if (f.type.startsWith('audio/')) RJPlayer.open('audio', url, f.name);
          else window.open(url, '_blank');
        };
      });
    };
  }

  /* ---- 10. Recycle Bin ---- */
  function openRecycleBin() {
    const db = RJDB.get();
    const html = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span class="muted">${db.recycleBin.length} deleted item(s)</span>
        <button class="btn-danger btn-sm" id="binEmptyBtn">Empty Bin</button>
      </div>
      ${db.recycleBin.length ? db.recycleBin.map((item) => `
        <div class="list-item">
          <div class="list-item-icon">🗑️</div>
          <div class="list-item-body">
            <div class="list-item-title">${item.title}</div>
            <div class="list-item-sub">${item.type} • ${new Date(item.deletedAt).toLocaleString()}</div>
          </div>
          <button class="btn-primary btn-sm" data-res="${item.id}">Restore</button>
        </div>
      `).join('') : `<div class="muted">Recycle Bin is empty.</div>`}
    `;
    RJApp.openModal('Recycle Bin', html);
    document.querySelectorAll('[data-res]').forEach((b) => {
      b.onclick = () => {
        RJDB.restoreFromBin(b.getAttribute('data-res'));
        RJApp.toast('Item restored!');
        openRecycleBin();
      };
    });
    document.getElementById('binEmptyBtn').onclick = () => {
      db.recycleBin = [];
      RJDB.save();
      RJApp.toast('Recycle Bin emptied');
      openRecycleBin();
    };
  }

  /* ---- 11. Backup & Restore ---- */
  function openBackupRestore() {
    const html = `
      <div class="card">
        <div class="form-label">Export App Data</div>
        <p class="muted" style="margin-bottom:10px;">Exports all RJ Flix settings, bookmarks, playlists, AI tools, histories, and vault metadata as a portable JSON file.</p>
        <button class="btn-primary" id="bkExportBtn" style="width:100%;">📤 Download Backup (.json)</button>
      </div>
      <div class="card">
        <div class="form-label">Restore from Backup</div>
        <label class="btn-secondary" style="width:100%; cursor:pointer;">
          📥 Import Backup (.json)
          <input type="file" id="bkImportInp" accept=".json,application/json" hidden />
        </label>
      </div>
    `;
    RJApp.openModal('Backup & Restore', html);
    document.getElementById('bkExportBtn').onclick = () => {
      const blob = new Blob([RJDB.exportBackup()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `RJ-Flix-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      RJApp.toast('Backup exported!');
    };
    document.getElementById('bkImportInp').onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          RJDB.importBackup(r.result);
          RJApp.applyThemeAndSettings();
          RJApp.renderAll();
          RJApp.toast('Backup restored successfully!');
          RJApp.closeModal();
        } catch {
          RJApp.toast('Invalid backup JSON file');
        }
      };
      r.readAsText(f);
    };
  }

  /* ---- 12. Supported Platforms Directory ---- */
  function openPlatformsDirectory() {
    const platforms = RJApp.data.platforms || [];
    const html = `
      <div class="grid-2">
        ${platforms.map((p) => `
          <button class="platform-chip" style="padding:12px;" onclick="RJBrowser.navigate('${p.url}'); RJApp.closeModal(); RJApp.switchView('browser');">
            <span style="font-size:20px;">${p.icon}</span>
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:12.5px;">${p.name}</div>
              <div class="muted" style="font-size:10.5px;">${p.category}</div>
            </div>
          </button>
        `).join('')}
      </div>
    `;
    RJApp.openModal('Supported Platforms (20+)', html);
  }

  /* ---- 13. Update Manager ---- */
  function openUpdateManager() {
    RJApp.openModal('Update Manager', `
      <div class="card" style="text-align:center;">
        <img src="./assets/icons/icon-512.svg" style="width:62px; height:62px; border-radius:16px;" alt="RJ Flix" />
        <div style="font-weight:800; font-size:17px; margin-top:8px;">RJ Flix v1.0.0</div>
        <div class="muted">com.rjflix.premium • Hybrid Web APK</div>
        <div id="updStatus" style="margin:12px 0;" class="tag green">Up to date (v1.0.0)</div>
        <button class="btn-primary" id="updCheckBtn" style="width:100%;">Check for Updates</button>
      </div>
      <div class="card">
        <div class="form-label">Changelog — v1.0.0</div>
        <ul class="muted" style="padding-left:18px; line-height:1.7;">
          <li>Initial RJ Flix Premium AMOLED Dark release</li>
          <li>34 deduplicated feature modules (zero duplicates)</li>
          <li>English default UI + live Bangla toggle</li>
          <li>Capacitor & GitHub Releases APK build pipeline</li>
        </ul>
      </div>
    `);
    document.getElementById('updCheckBtn').onclick = async () => {
      const el = document.getElementById('updStatus');
      el.textContent = 'Checking update.json...';
      try {
        const res = await fetch('../update.json');
        const info = await res.json();
        el.textContent = `Latest: v${info.versionName} (${info.apkFileName})`;
      } catch {
        el.textContent = 'Running latest local build (v1.0.0)';
      }
    };
  }

  /* ---- 14. About RJ Flix & Rate RJ Flix ---- */
  function openAboutAndSupport() {
    const rating = RJDB.get().ratings.appRating || 0;
    RJApp.openModal('About RJ Flix', `
      <div class="card" style="text-align:center;">
        <img src="./assets/logo/rj-flix-logo.svg" style="height:44px; margin-bottom:8px;" alt="RJ Flix" />
        <div class="muted">Play • Download • Discover</div>
        <div style="margin-top:8px; display:flex; justify-content:center; gap:6px; flex-wrap:wrap;">
          <span class="tag">v1.0.0</span>
          <span class="tag green">No Ads</span>
          <span class="tag">com.rjflix.premium</span>
        </div>
        <p class="muted" style="margin-top:10px;">Built by <strong>RJ Flix Team</strong> as a modular Hybrid Android Web APK combining media playback, smart browsing, authorized downloads, AI & GitHub discovery, privacy tools, and productivity in one clean AMOLED interface.</p>
      </div>
      <div class="card" style="text-align:center;">
        <div class="form-label">Rate RJ Flix</div>
        <div id="rateStars" style="font-size:26px; display:flex; justify-content:center; gap:6px; cursor:pointer;">
          ${[1, 2, 3, 4, 5].map((n) => `<span data-star="${n}" style="opacity:${n <= rating ? 1 : 0.35};">⭐</span>`).join('')}
        </div>
      </div>
    `);
    document.querySelectorAll('[data-star]').forEach((s) => {
      s.onclick = () => {
        const val = parseInt(s.getAttribute('data-star'), 10);
        RJDB.get().ratings.appRating = val;
        RJDB.save();
        RJApp.toast(`Thank you for rating RJ Flix ${val}/5!`);
        openAboutAndSupport();
      };
    });
  }

  return { openTool, openAiDirectory, openGitHubDirectory, openMediaStudio, openVault, openAboutAndSupport };
})();
