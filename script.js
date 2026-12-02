/* =========================================================
   WEBPROFILE SCRIPT - ANIME HAND DRAWN EDITION
   Created by Bocah Newbie
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  // --- 0. INJEKSI STYLE TEMA HAND DRAWN ANIME & MICRO-INTERACTIONS ---
  injectAnimeHandDrawnStyles();

  // --- 1. RENDER PROFILE & PROJECTS ---
  if (typeof CONFIG !== 'undefined') {
    const titleEl = document.getElementById('profile-title');
    const subtitleEl = document.getElementById('profile-subtitle');
    const descEl = document.getElementById('profile-desc');

    if (titleEl && CONFIG.profile?.title) titleEl.textContent = CONFIG.profile.title;
    if (subtitleEl && CONFIG.profile?.subtitle) subtitleEl.textContent = CONFIG.profile.subtitle;
    if (descEl && CONFIG.profile?.description) descEl.textContent = CONFIG.profile.description;

    const projectsGrid = document.getElementById('projects-grid');
    const modal = document.getElementById('project-modal');
    const modalClose = document.getElementById('modal-close');
    const modalTag = document.getElementById('modal-tag');
    const modalTitle = document.getElementById('modal-title');
    const modalDesc = document.getElementById('modal-desc');
    const modalLinks = document.getElementById('modal-links');

    if (projectsGrid && Array.isArray(CONFIG.projects)) {
      projectsGrid.innerHTML = '';
      CONFIG.projects.forEach((project) => {
        const card = document.createElement('article');
        card.className = 'project-card anime-handdrawn-card';
        card.setAttribute('data-tooltip', `Klik detail: ${project.title}`);
        card.innerHTML = `
          <div>
            <span class="project-tag">${escapeHtml(project.tag)}</span>
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
            <p class="project-desc">${escapeHtml(project.description)}</p>
          </div>
          <button class="btn-link anime-btn open-modal-btn" data-id="${escapeHtml(project.id)}" data-tooltip="Buka info lengkap proyek">Detail Project</button>
        `;
        projectsGrid.appendChild(card);
      });
    }

    function openModal(projectId) {
      if (!modal || !Array.isArray(CONFIG.projects)) return;
      const project = CONFIG.projects.find((p) => String(p.id) === String(projectId));
      if (!project) return;

      if (modalTag) modalTag.textContent = project.tag || '';
      if (modalTitle) modalTitle.textContent = project.title || '';
      if (modalDesc) modalDesc.textContent = project.fullDescription || project.description || '';
      if (modalLinks && Array.isArray(project.links)) {
        modalLinks.innerHTML = project.links
          .map(
            (link) =>
              `<a href="${escapeAttr(link.url)}" target="_blank" rel="noopener noreferrer" class="modal-btn-link anime-btn">${escapeHtml(link.label)} &rarr;</a>`
          )
          .join('');
      }
      modal.classList.add('active');
      showToast(`Membuka detail: ${project.title}`, 'info');
    }

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.open-modal-btn');
      if (btn) {
        const projectId = btn.getAttribute('data-id');
        openModal(projectId);
      }
    });

    if (modalClose && modal) {
      modalClose.addEventListener('click', () => modal.classList.remove('active'));
    }
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
      });
    }
  }

  // --- 2. PANEL MICRO-INTERACTIONS ANIME (CHECKBOX, RATING, PROGRESS, TOGGLE, SLIDER, TOAST, TOOLTIP) ---
  initAnimeMicroInteractions();

  // --- 3. MUSIC PLAYER & YOUTUBE PLAYER INTEGRATION ---
  let currentTrackIndex = 0;
  let isPlaying = false;
  let currentSource = 'audio'; // 'audio' atau 'youtube'
  let ytPlayer = null;
  let ytInterval = null;

  const audioElement = document.getElementById('audio-element');
  const progressBar = document.getElementById('progress-bar');
  const currentTimeEl = document.getElementById('current-time');
  const durationEl = document.getElementById('duration');
  const trackTitle = document.getElementById('track-title');
  const trackArtist = document.getElementById('track-artist');

  // Terapkan micro-interaction Button & Tooltip pada tombol player yang sudah ada
  applyAnimeButtonAndTooltipDefaults();

  // Load YouTube IFrame Player API secara dinamis
  if (!window.YT) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    if (firstScriptTag && firstScriptTag.parentNode) {
      firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    } else {
      document.head.appendChild(tag);
    }
  }

  window.onYouTubeIframeAPIReady = function () {
    if (!document.getElementById('youtube-player-container')) return;
    ytPlayer = new YT.Player('youtube-player-container', {
      height: '0',
      width: '0',
      videoId: '',
      playerVars: {
        playsinline: 1,
        controls: 0
      },
      events: {
        onStateChange: onPlayerStateChange,
        onError: onPlayerError
      }
    });
  };

  function onPlayerStateChange(event) {
    if (currentSource !== 'youtube') return;

    // YT.PlayerState.BUFFERING = 3
    if (event.data === 3) {
      if (trackTitle) trackTitle.innerHTML = `<span class="buffering-spinner"></span> Memuat YouTube...`;
      if (trackArtist) trackArtist.innerText = 'Mengambil data stream...';
    }
    // YT.PlayerState.PLAYING = 1
    else if (event.data === 1) {
      if (trackTitle) trackTitle.innerText = 'Custom YouTube Audio';
      if (trackArtist) trackArtist.innerText = 'Streaming dari Link';
      setPlayStateUI(true);
      startYTProgressTracking();
      showToast('Streaming YouTube mulai diputar!', 'success');
    }
    // YT.PlayerState.PAUSED = 2 atau ENDED = 0
    else if (event.data === 2 || event.data === 0) {
      setPlayStateUI(false);
      stopYTProgressTracking();
    }
  }

  function onPlayerError() {
    showToast('Gagal memuat video YouTube. Pastikan link valid & tidak private.', 'error');
    if (trackTitle) trackTitle.innerText = 'Pilih atau Masukkan Lagu';
    if (trackArtist) trackArtist.innerText = 'Rumah Bocah Music';
    setPlayStateUI(false);
  }

  function setPlayStateUI(playing) {
    isPlaying = playing;
    const iconPlay = document.getElementById('icon-play');
    const iconPause = document.getElementById('icon-pause');
    if (iconPlay && iconPause) {
      iconPlay.style.display = playing ? 'none' : 'block';
      iconPause.style.display = playing ? 'block' : 'none';
    }
  }

  // Satu fungsi loadTrack tunggal yang bersih & menampilkan info cover
  function loadTrack(index) {
    if (typeof MUSIC_PLAYLIST === 'undefined' || !Array.isArray(MUSIC_PLAYLIST) || MUSIC_PLAYLIST.length === 0) {
      return;
    }
    const safeIndex = ((index % MUSIC_PLAYLIST.length) + MUSIC_PLAYLIST.length) % MUSIC_PLAYLIST.length;
    currentTrackIndex = safeIndex;
    const track = MUSIC_PLAYLIST[safeIndex];

    if (audioElement && track.src) {
      audioElement.src = track.src;
    }
    if (trackTitle) {
      trackTitle.innerText = track.cover ? `${track.title} (Cover)` : track.title;
    }
    if (trackArtist) {
      trackArtist.innerText = track.cover
        ? `Asli: ${track.artist} • Cover: ${track.cover}`
        : track.artist || 'Rumah Bocah Music';
    }
  }

  function initMusicPlayer() {
    const playlistContainer = document.getElementById('playlist-list');
    if (!playlistContainer) return;

    playlistContainer.innerHTML = '';
    if (typeof MUSIC_PLAYLIST !== 'undefined' && Array.isArray(MUSIC_PLAYLIST)) {
      MUSIC_PLAYLIST.forEach((track, index) => {
        const item = document.createElement('div');
        item.className = 'playlist-item anime-btn';
        item.setAttribute('data-tooltip', `Putar ${track.title}`);
        const coverLine = track.cover
          ? `<small class="playlist-meta">Asli: ${escapeHtml(track.artist)} | Cover oleh: ${escapeHtml(track.cover)}</small>`
          : `<small class="playlist-meta">${escapeHtml(track.artist || '')}</small>`;

        item.innerHTML = `
          <div>
            <strong>${index + 1}. ${escapeHtml(track.title)}</strong>${track.cover ? ' (Cover)' : ''}<br>
            ${coverLine}
          </div>
          <span class="play-badge">▶</span>
        `;
        item.onclick = () => playTrackFromPlaylist(index);
        playlistContainer.appendChild(item);
      });
      loadTrack(currentTrackIndex);
    }
  }

  function stopYoutubeIfActive() {
    if (ytPlayer && typeof ytPlayer.stopVideo === 'function') {
      ytPlayer.stopVideo();
    }
    stopYTProgressTracking();
  }

  function playTrackFromPlaylist(index) {
    currentSource = 'audio';
    stopYoutubeIfActive();
    loadTrack(index);
    if (audioElement) {
      audioElement
        .play()
        .then(() => {
          setPlayStateUI(true);
          const chosen = MUSIC_PLAYLIST?.[currentTrackIndex];
          if (chosen) showToast(`Memutar: ${chosen.title}`, 'info');
        })
        .catch((e) => console.log('Play error:', e));
    }
    closeMusicModal();
  }

  function togglePlay() {
    if (currentSource === 'youtube' && ytPlayer && typeof ytPlayer.getPlayerState === 'function') {
      const state = ytPlayer.getPlayerState();
      if (state === 1) {
        ytPlayer.pauseVideo();
      } else {
        ytPlayer.playVideo();
      }
      return;
    }

    if (!audioElement) return;
    if (isPlaying) {
      audioElement.pause();
      setPlayStateUI(false);
    } else {
      audioElement
        .play()
        .then(() => {
          setPlayStateUI(true);
        })
        .catch((e) => console.log('Audio play error:', e));
    }
  }

  const toggleBtn = document.getElementById('player-toggle-btn');
  if (toggleBtn) toggleBtn.onclick = togglePlay;

  const nextBtn = document.getElementById('next-btn');
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (typeof MUSIC_PLAYLIST === 'undefined' || !MUSIC_PLAYLIST.length) return;
      currentTrackIndex = (currentTrackIndex + 1) % MUSIC_PLAYLIST.length;
      playTrackFromPlaylist(currentTrackIndex);
    };
  }

  const prevBtn = document.getElementById('prev-btn');
  if (prevBtn) {
    prevBtn.onclick = () => {
      if (typeof MUSIC_PLAYLIST === 'undefined' || !MUSIC_PLAYLIST.length) return;
      currentTrackIndex = (currentTrackIndex - 1 + MUSIC_PLAYLIST.length) % MUSIC_PLAYLIST.length;
      playTrackFromPlaylist(currentTrackIndex);
    };
  }

  // --- PROGRESS BAR & WAKTU AUDIO LOKAL ---
  if (audioElement) {
    audioElement.addEventListener('loadedmetadata', () => {
      if (currentSource === 'audio' && durationEl) {
        durationEl.innerText = formatTime(audioElement.duration);
      }
    });

    audioElement.ontimeupdate = () => {
      if (currentSource !== 'audio') return;
      if (audioElement.duration && !isNaN(audioElement.duration)) {
        const progressPercent = (audioElement.currentTime / audioElement.duration) * 100;
        if (progressBar) progressBar.value = progressPercent;
        if (currentTimeEl) currentTimeEl.innerText = formatTime(audioElement.currentTime);
        if (durationEl) durationEl.innerText = formatTime(audioElement.duration);
      }
    };

    audioElement.onended = () => {
      if (typeof MUSIC_PLAYLIST !== 'undefined' && MUSIC_PLAYLIST.length > 0) {
        currentTrackIndex = (currentTrackIndex + 1) % MUSIC_PLAYLIST.length;
        playTrackFromPlaylist(currentTrackIndex);
      } else {
        setPlayStateUI(false);
      }
    };
  }

  // --- PROGRESS BAR & WAKTU YOUTUBE ---
  function startYTProgressTracking() {
    stopYTProgressTracking();
    ytInterval = setInterval(() => {
      if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
        const currentTime = ytPlayer.getCurrentTime() || 0;
        const duration = ytPlayer.getDuration() || 0;
        if (currentTimeEl) currentTimeEl.innerText = formatTime(currentTime);
        if (durationEl) durationEl.innerText = formatTime(duration);
        if (duration > 0 && progressBar) {
          progressBar.value = (currentTime / duration) * 100;
        }
      }
    }, 500);
  }

  function stopYTProgressTracking() {
    if (ytInterval) {
      clearInterval(ytInterval);
      ytInterval = null;
    }
  }

  // Handle Seek/Scrub pada Progress Bar
  if (progressBar) {
    progressBar.oninput = (e) => {
      const percent = Number(e.target.value);
      if (currentSource === 'audio' && audioElement && audioElement.duration) {
        audioElement.currentTime = (percent / 100) * audioElement.duration;
      } else if (currentSource === 'youtube' && ytPlayer && typeof ytPlayer.getDuration === 'function') {
        const totalDuration = ytPlayer.getDuration();
        if (totalDuration > 0) {
          const seekTime = (percent / 100) * totalDuration;
          ytPlayer.seekTo(seekTime, true);
        }
      }
    };
  }

  function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  // --- KONTROL MODAL MUSIK ---
  const musicModal = document.getElementById('music-modal');
  const playlistBtn = document.getElementById('playlist-btn');
  const youtubeCustomBtn = document.getElementById('youtube-custom-btn');
  const musicModalClose = document.getElementById('music-modal-close');

  function openMusicModal(tabTarget) {
    if (!musicModal) return;
    musicModal.classList.add('active');
    document.querySelectorAll('.music-tabs .tab-btn').forEach((b) => {
      if (b.getAttribute('data-target') === tabTarget) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });
    document.querySelectorAll('.music-tab-content').forEach((c) => {
      if (c.id === tabTarget) {
        c.style.display = 'block';
      } else {
        c.style.display = 'none';
      }
    });
  }

  function closeMusicModal() {
    if (musicModal) musicModal.classList.remove('active');
  }

  if (playlistBtn) playlistBtn.onclick = () => openMusicModal('playlist-section');
  if (youtubeCustomBtn) youtubeCustomBtn.onclick = () => openMusicModal('youtube-section');
  if (musicModalClose) musicModalClose.onclick = closeMusicModal;
  if (musicModal) {
    musicModal.addEventListener('click', (e) => {
      if (e.target === musicModal) closeMusicModal();
    });
  }

  const tabButtons = document.querySelectorAll('.music-tabs .tab-btn');
  tabButtons.forEach((btn) => {
    btn.onclick = (e) => {
      tabButtons.forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.music-tab-content').forEach((c) => {
        c.style.display = 'none';
      });
      e.currentTarget.classList.add('active');
      const targetId = e.currentTarget.getAttribute('data-target');
      const targetEl = document.getElementById(targetId);
      if (targetEl) targetEl.style.display = 'block';
    };
  });

  // Ekstraksi Video ID YouTube
  function extractYoutubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  }

  // Fitur Pemutaran YouTube via Player API
  const playYoutubeBtn = document.getElementById('play-youtube-btn');
  if (playYoutubeBtn) {
    playYoutubeBtn.onclick = () => {
      const urlInput = document.getElementById('youtube-url-input');
      if (!urlInput) return;
      const videoId = extractYoutubeId(urlInput.value.trim());
      if (videoId && ytPlayer && typeof ytPlayer.loadVideoById === 'function') {
        currentSource = 'youtube';
        if (audioElement) audioElement.pause();
        if (trackTitle) {
          trackTitle.innerHTML = `<span class="buffering-spinner"></span> Memuat YouTube...`;
        }
        if (trackArtist) {
          trackArtist.innerText = 'Mengambil data stream...';
        }
        closeMusicModal();
        ytPlayer.loadVideoById(videoId);
      } else {
        showToast('Link YouTube tidak valid! Contoh: youtube.com/watch?v=xxxxxx', 'error');
      }
    };
  }

  initMusicPlayer();
});

// =========================================================
// FUNGSI MICRO-INTERACTION ANIME & TOAST HELPER
// =========================================================

function showToast(message, type = 'info') {
  let container = document.getElementById('anime-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'anime-toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `anime-toast toast-${type}`;
  const iconMap = {
    info: '✦',
    success: '★',
    error: '⚡'
  };
  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || '✦'}</span>
    <span class="toast-text">${escapeHtml(message)}</span>
  `;

  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));

  setTimeout(() => {
    toast.classList.remove('show');
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 320);
  }, 2800);
}

function applyAnimeButtonAndTooltipDefaults() {
  const buttons = document.querySelectorAll('button, .btn-link, .primary-btn, .modal-btn-link, .action-pill-btn');
  buttons.forEach((btn) => {
    btn.classList.add('anime-btn');
    if (!btn.getAttribute('data-tooltip') && btn.textContent.trim()) {
      btn.setAttribute('data-tooltip', btn.textContent.trim());
    }
  });
}

function initAnimeMicroInteractions() {
  // Buat host Toast dan Tooltip global
  if (!document.getElementById('anime-toast-container')) {
    const toastBox = document.createElement('div');
    toastBox.id = 'anime-toast-container';
    document.body.appendChild(toastBox);
  }

  let tooltipEl = document.getElementById('anime-floating-tooltip');
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'anime-floating-tooltip';
    document.body.appendChild(tooltipEl);
  }

  // Delegasi event Tooltip (muncul saat hover / fokus pada elemen ber-data-tooltip)
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('[data-tooltip]');
    if (!target) return;
    const text = target.getAttribute('data-tooltip');
    if (!text) return;

    tooltipEl.textContent = text;
    tooltipEl.classList.add('visible');
    positionTooltip(target, tooltipEl);
  });

  document.addEventListener('mousemove', (e) => {
    if (!tooltipEl.classList.contains('visible')) return;
    const target = e.target.closest('[data-tooltip]');
    if (target) positionTooltip(target, tooltipEl);
  });

  document.addEventListener('mouseout', (e) => {
    const target = e.target.closest('[data-tooltip]');
    if (target && !target.contains(e.relatedTarget)) {
      tooltipEl.classList.remove('visible');
    }
  });

  // Buat panel interaktif Anime Hand Drawn di bawah #projects-grid (jika belum ada)
  const projectsGrid = document.getElementById('projects-grid');
  if (!projectsGrid || document.getElementById('anime-micro-panel')) return;

  const panel = document.createElement('section');
  panel.id = 'anime-micro-panel';
  panel.className = 'anime-handdrawn-card';
  panel.innerHTML = `
    <div class="micro-header">
      <span class="project-tag">ANIME SKETCH LAB</span>
      <h3 class="project-title">Interactive Mood &amp; Vibe Controls</h3>
    </div>

    <div class="micro-grid">
      <!-- 1. Toggle -->
      <div class="micro-box">
        <span class="micro-label">Toggle Sketch Glow</span>
        <label class="anime-toggle" data-tooltip="Aktifkan/matikan aura sketsa">
          <input type="checkbox" id="anime-glow-toggle" checked>
          <span class="toggle-track"><span class="toggle-thumb"></span></span>
          <span class="toggle-state-text">ON</span>
        </label>
      </div>

      <!-- 2. Checkbox -->
      <div class="micro-box">
        <span class="micro-label">Checkbox Quest</span>
        <label class="anime-checkbox" data-tooltip="Tandai quest harian selesai">
          <input type="checkbox" id="anime-quest-check">
          <span class="checkbox-box"><span class="checkbox-spark">✦</span></span>
          <span class="checkbox-text">Daily Sketch Done</span>
        </label>
      </div>

      <!-- 3. Rating -->
      <div class="micro-box">
        <span class="micro-label">Star Rating</span>
        <div class="anime-rating" id="anime-star-rating" role="radiogroup" aria-label="Rating Anime">
          ${[1, 2, 3, 4, 5]
            .map(
              (n) =>
                `<button type="button" class="star-btn ${n <= 4 ? 'active' : ''}" data-value="${n}" data-tooltip="Beri ${n} bintang">★</button>`
            )
            .join('')}
        </div>
      </div>

      <!-- 4. Slider -->
      <div class="micro-box">
        <div class="micro-label-row">
          <span class="micro-label">Hype Slider</span>
          <span class="micro-value" id="anime-slider-val">75%</span>
        </div>
        <input type="range" id="anime-hype-slider" class="anime-slider" min="0" max="100" value="75" data-tooltip="Geser tingkat hype anime">
      </div>

      <!-- 5. Progress -->
      <div class="micro-box micro-box-wide">
        <div class="micro-label-row">
          <span class="micro-label">Episode / Chapter Progress</span>
          <span class="micro-value" id="anime-progress-val">75%</span>
        </div>
        <div class="anime-progress-track">
          <div class="anime-progress-fill" id="anime-progress-fill" style="width: 75%;"></div>
        </div>
      </div>

      <!-- 6. Button + Toast trigger -->
      <div class="micro-box micro-box-wide micro-actions">
        <button type="button" id="anime-toast-btn" class="btn-link anime-btn" data-tooltip="Munculkan notifikasi Toast anime">
          Trigger Anime Toast
        </button>
      </div>
    </div>
  `;

  projectsGrid.parentNode.insertBefore(panel, projectsGrid.nextSibling);

  // Event Toggle
  const glowToggle = document.getElementById('anime-glow-toggle');
  const toggleStateText = panel.querySelector('.toggle-state-text');
  if (glowToggle) {
    glowToggle.addEventListener('change', (e) => {
      const isOn = e.target.checked;
      document.body.classList.toggle('anime-glow-off', !isOn);
      if (toggleStateText) toggleStateText.textContent = isOn ? 'ON' : 'OFF';
      showToast(isOn ? 'Sketch Glow diaktifkan!' : 'Sketch Glow dimatikan', 'info');
    });
  }

  // Event Checkbox
  const questCheck = document.getElementById('anime-quest-check');
  if (questCheck) {
    questCheck.addEventListener('change', (e) => {
      if (e.target.checked) {
        showToast('Daily Sketch Quest selesai! +100 EXP', 'success');
      } else {
        showToast('Quest dikembalikan ke daftar', 'info');
      }
    });
  }

  // Event Rating
  const ratingContainer = document.getElementById('anime-star-rating');
  if (ratingContainer) {
    ratingContainer.addEventListener('click', (e) => {
      const starBtn = e.target.closest('.star-btn');
      if (!starBtn) return;
      const val = Number(starBtn.getAttribute('data-value'));
      const allStars = ratingContainer.querySelectorAll('.star-btn');
      allStars.forEach((btn) => {
        const btnVal = Number(btn.getAttribute('data-value'));
        btn.classList.toggle('active', btnVal <= val);
        btn.classList.remove('pop');
        void btn.offsetWidth;
        if (btnVal <= val) btn.classList.add('pop');
      });
      showToast(`Kamu memberi rating ${val} / 5 bintang!`, 'success');
    });
  }

  // Event Slider -> sinkron dengan Progress
  const slider = document.getElementById('anime-hype-slider');
  const sliderValEl = document.getElementById('anime-slider-val');
  const progressValEl = document.getElementById('anime-progress-val');
  const progressFillEl = document.getElementById('anime-progress-fill');

  if (slider) {
    slider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (sliderValEl) sliderValEl.textContent = `${val}%`;
      if (progressValEl) progressValEl.textContent = `${val}%`;
      if (progressFillEl) progressFillEl.style.width = `${val}%`;
    });
  }

  // Event Button Toast
  const toastBtn = document.getElementById('anime-toast-btn');
  if (toastBtn) {
    toastBtn.addEventListener('click', () => {
      showToast('Kawaii & Hand Drawn! Micro-interaction aktif.', 'success');
    });
  }
}

function positionTooltip(target, tooltipEl) {
  const rect = target.getBoundingClientRect();
  const tipRect = tooltipEl.getBoundingClientRect();
  let left = rect.left + rect.width / 2 - tipRect.width / 2;
  let top = rect.top - tipRect.height - 10;

  const pad = 8;
  if (left < pad) left = pad;
  if (left + tipRect.width > window.innerWidth - pad) {
    left = window.innerWidth - tipRect.width - pad;
  }
  if (top < pad) {
    top = rect.bottom + 10;
  }

  tooltipEl.style.left = `${left}px`;
  tooltipEl.style.top = `${top}px`;
}

function injectAnimeHandDrawnStyles() {
  if (document.getElementById('anime-handdrawn-theme-style')) return;

  const style = document.createElement('style');
  style.id = 'anime-handdrawn-theme-style';
  style.textContent = `
    :root {
      --bg-color: #f7efe2;
      --card-bg: #fffaf0;
      --border-color: #1c192b;
      --text-main: #1b1829;
      --text-muted: #524b68;
      --accent-cyan: #ff5ca8;
      --anime-sky: #4cc9f0;
      --anime-sun: #ffd166;
    }

    body {
      background-color: var(--bg-color) !important;
      color: var(--text-main) !important;
      background-image:
        radial-gradient(rgba(28, 25, 43, 0.14) 1px, transparent 1px),
        radial-gradient(circle at 12% 18%, rgba(255, 92, 168, 0.14), transparent 34%),
        radial-gradient(circle at 88% 14%, rgba(76, 201, 240, 0.16), transparent 36%) !important;
      background-size: 22px 22px, 100% 100%, 100% 100% !important;
    }

    body.anime-glow-off .hero,
    body.anime-glow-off .project-card,
    body.anime-glow-off .anime-handdrawn-card {
      box-shadow: 4px 4px 0px var(--border-color) !important;
      animation: none !important;
    }

    @keyframes animeSketchBoil {
      0%, 100% { border-radius: 255px 18px 225px 16px / 16px 225px 18px 255px; }
      50% { border-radius: 230px 22px 245px 14px / 14px 240px 20px 230px; }
    }

    .hero,
    .project-card,
    .anime-handdrawn-card,
    .modal-content,
    #music-modal .modal-content {
      background: var(--card-bg) !important;
      color: var(--text-main) !important;
      border: 2.5px solid var(--border-color) !important;
      backdrop-filter: none !important;
    }

    .hero {
      border-radius: 255px 18px 225px 16px / 16px 225px 18px 255px !important;
      box-shadow: 5px 5px 0px var(--anime-sky), 9px 9px 0px var(--border-color) !important;
      animation: animeSketchBoil 3.6s infinite ease-in-out;
    }

    .hero h1 {
      animation: none !important;
      color: #1b1829 !important;
      text-shadow: 2px 2px 0px var(--anime-sun), -1.5px -1.5px 0px var(--accent-cyan) !important;
    }

    .hero-subtitle {
      color: #d81b60 !important;
      text-shadow: 1px 1px 0px var(--anime-sun) !important;
    }

    .section-title {
      color: #1b1829 !important;
      border-left: 5px solid var(--accent-cyan) !important;
    }

    .project-card {
      border-radius: 240px 14px 215px 18px / 18px 215px 14px 240px !important;
      box-shadow: 4px 4px 0px var(--border-color) !important;
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.18s ease;
    }

    .project-card:hover {
      transform: translate(-2px, -4px) rotate(-0.7deg) !important;
      box-shadow: 5px 5px 0px var(--accent-cyan), 8px 8px 0px var(--border-color) !important;
    }

    .project-tag {
      background: var(--anime-sun) !important;
      color: #1b1829 !important;
      border: 2px solid var(--border-color) !important;
      border-radius: 18px 6px 16px 8px / 8px 16px 6px 18px !important;
      font-weight: 700;
    }

    /* 1. BUTTON MICRO-INTERACTION */
    .anime-btn {
      position: relative;
      overflow: hidden;
      background: linear-gradient(135deg, var(--accent-cyan), var(--anime-sun)) !important;
      color: #1b1829 !important;
      border: 2.5px solid var(--border-color) !important;
      border-radius: 220px 16px 200px 14px / 14px 200px 16px 220px !important;
      box-shadow: 3px 3px 0px var(--border-color) !important;
      font-weight: 700;
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.16s ease !important;
    }

    .anime-btn::after {
      content: "";
      position: absolute;
      top: 0;
      left: -120%;
      width: 60%;
      height: 100%;
      background: rgba(255, 255, 255, 0.45);
      transform: skewX(-22deg);
      transition: left 0.35s ease;
      pointer-events: none;
    }

    .anime-btn:hover {
      transform: translate(-1px, -2px) scale(1.02) !important;
      box-shadow: 4px 4px 0px var(--anime-sky), 6px 6px 0px var(--border-color) !important;
    }

    .anime-btn:hover::after {
      left: 140%;
    }

    .anime-btn:active {
      transform: scale(0.94, 0.92) translate(2px, 2px) !important;
      box-shadow: 1px 1px 0px var(--border-color) !important;
    }

    /* PANEL MICRO-INTERACTIONS */
    #anime-micro-panel {
      margin-top: 2rem;
      padding: 1.25rem;
      border-radius: 24px 10px 22px 12px / 12px 22px 10px 24px !important;
      box-shadow: 5px 5px 0px var(--anime-sky), 8px 8px 0px var(--border-color) !important;
    }

    .micro-header {
      margin-bottom: 1rem;
    }

    .micro-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 0.9rem;
    }

    .micro-box {
      background: #fff6e5;
      border: 2px solid var(--border-color);
      border-radius: 16px 8px 15px 9px;
      padding: 0.75rem 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .micro-box-wide {
      grid-column: 1 / -1;
    }

    .micro-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .micro-label {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--text-main);
    }

    .micro-value {
      font-size: 0.85rem;
      font-weight: 800;
      color: #d81b60;
    }

    /* 2. TOGGLE MICRO-INTERACTION */
    .anime-toggle {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      cursor: pointer;
      user-select: none;
    }

    .anime-toggle input {
      display: none;
    }

    .toggle-track {
      width: 50px;
      height: 26px;
      background: #d8d2e5;
      border: 2px solid var(--border-color);
      border-radius: 999px;
      position: relative;
      transition: background 0.2s ease;
    }

    .toggle-thumb {
      width: 18px;
      height: 18px;
      background: var(--anime-sun);
      border: 2px solid var(--border-color);
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: 2px;
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    .anime-toggle input:checked + .toggle-track {
      background: var(--anime-sky);
    }

    .anime-toggle input:checked + .toggle-track .toggle-thumb {
      transform: translateX(24px) scale(1.08);
      background: var(--accent-cyan);
    }

    .toggle-state-text {
      font-size: 0.8rem;
      font-weight: 800;
    }

    /* 3. CHECKBOX MICRO-INTERACTION */
    .anime-checkbox {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      cursor: pointer;
      user-select: none;
    }

    .anime-checkbox input {
      display: none;
    }

    .checkbox-box {
      width: 24px;
      height: 24px;
      background: #fffdf8;
      border: 2.2px solid var(--border-color);
      border-radius: 7px 3px 8px 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      position: relative;
      transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.2s ease;
    }

    .checkbox-spark {
      opacity: 0;
      transform: scale(0.3) rotate(-25deg);
      font-size: 0.9rem;
      color: #1b1829;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
    }

    .anime-checkbox input:checked + .checkbox-box {
      background: var(--anime-sun);
      transform: scale(1.1);
    }

    .anime-checkbox input:checked + .checkbox-box .checkbox-spark {
      opacity: 1;
      transform: scale(1.15) rotate(0deg);
    }

    .checkbox-text {
      font-size: 0.86rem;
      font-weight: 600;
    }

    /* 4. RATING MICRO-INTERACTION */
    .anime-rating {
      display: inline-flex;
      gap: 0.25rem;
    }

    .star-btn {
      background: transparent;
      border: none;
      font-size: 1.35rem;
      line-height: 1;
      cursor: pointer;
      color: #c8c0d8;
      -webkit-text-stroke: 1.2px var(--border-color);
      transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), color 0.18s ease;
      padding: 0.1rem;
    }

    .star-btn.active {
      color: var(--anime-sun);
    }

    .star-btn:hover {
      transform: scale(1.25) rotate(-8deg);
    }

    @keyframes starPop {
      0% { transform: scale(0.8); }
      50% { transform: scale(1.35) rotate(10deg); }
      100% { transform: scale(1); }
    }

    .star-btn.pop {
      animation: starPop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
    }

    /* 5. SLIDER MICRO-INTERACTION */
    .anime-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 100%;
      height: 10px;
      background: #e6def3;
      border: 2px solid var(--border-color);
      border-radius: 999px;
      outline: none;
      cursor: pointer;
    }

    .anime-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--accent-cyan);
      border: 2.5px solid var(--border-color);
      box-shadow: 2px 2px 0px var(--border-color);
      cursor: pointer;
      transition: transform 0.16s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.16s ease;
    }

    .anime-slider::-webkit-slider-thumb:hover {
      transform: scale(1.2);
      background: var(--anime-sun);
    }

    /* 6. PROGRESS MICRO-INTERACTION */
    .anime-progress-track {
      width: 100%;
      height: 16px;
      background: #ece5f6;
      border: 2px solid var(--border-color);
      border-radius: 999px;
      overflow: hidden;
      position: relative;
    }

    .anime-progress-fill {
      height: 100%;
      background: linear-gradient(90deg, var(--anime-sky), var(--accent-cyan));
      border-right: 2px solid var(--border-color);
      transition: width 0.22s ease;
      position: relative;
    }

    /* 7. TOAST MICRO-INTERACTION */
    #anime-toast-container {
      position: fixed;
      top: 18px;
      right: 18px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      pointer-events: none;
    }

    .anime-toast {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      background: var(--card-bg);
      color: var(--text-main);
      border: 2.5px solid var(--border-color);
      border-radius: 18px 8px 16px 10px;
      box-shadow: 4px 4px 0px var(--anime-sky), 7px 7px 0px var(--border-color);
      padding: 0.65rem 1rem;
      font-size: 0.88rem;
      font-weight: 700;
      opacity: 0;
      transform: translateX(35px) scale(0.92);
      transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease;
    }

    .anime-toast.show {
      opacity: 1;
      transform: translateX(0) scale(1);
    }

    .anime-toast.hide {
      opacity: 0;
      transform: translateY(-10px) scale(0.95);
    }

    .anime-toast.toast-success .toast-icon {
      color: #e67e00;
    }

    .anime-toast.toast-error {
      box-shadow: 4px 4px 0px #ff4d6d, 7px 7px 0px var(--border-color);
    }

    /* 8. TOOLTIP MICRO-INTERACTION */
    #anime-floating-tooltip {
      position: fixed;
      z-index: 9998;
      background: #1b1829;
      color: #fffaf0;
      border: 2px solid var(--anime-sun);
      border-radius: 12px 5px 12px 5px;
      box-shadow: 3px 3px 0px var(--accent-cyan);
      padding: 0.35rem 0.65rem;
      font-size: 0.76rem;
      font-weight: 700;
      pointer-events: none;
      opacity: 0;
      transform: translateY(4px) scale(0.95);
      transition: opacity 0.15s ease, transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
      white-space: nowrap;
    }

    #anime-floating-tooltip.visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }

    .music-bar {
      background: var(--card-bg) !important;
      color: var(--text-main) !important;
      border-top: 2.5px solid var(--border-color) !important;
      backdrop-filter: none !important;
    }

    .playlist-item {
      background: #fff6e5 !important;
      color: var(--text-main) !important;
      border: 2px solid var(--border-color) !important;
    }

    .playlist-meta {
      color: var(--text-muted) !important;
    }
  `;
  document.head.appendChild(style);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(url) {
  const clean = String(url ?? '').trim();
  if (!clean) return '#';
  return escapeHtml(clean);
}
