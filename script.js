/* =========================================================
   WEBPROFILE SCRIPT — HAND DRAWN ANIME EDITION
   Created by Bocah Newbie
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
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
        card.className = 'project-card';
        card.setAttribute('data-tooltip', `Klik detail: ${project.title}`);
        card.innerHTML = `
          <div>
            <span class="project-tag">${escapeHtml(project.tag)}</span>
            <h3 class="project-title">${escapeHtml(project.title)}</h3>
            <p class="project-desc">${escapeHtml(project.description)}</p>
          </div>
          <button type="button" class="btn-link anime-btn open-modal-btn" data-id="${escapeHtml(project.id)}" data-tooltip="Buka info lengkap proyek">Detail Project</button>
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
      decorateJapaneseTitles();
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

  // --- 2. ORNAMEN MEREDUP SETELAH DIKLIK AGAR TIDAK MENGGANGGU ---
  document.addEventListener('click', (e) => {
    const clockBox = e.target.closest('.jp-clock-widget');
    if (clockBox) {
      clockBox.classList.add('is-clicked');
      clockBox.classList.toggle('ornament-dismissed');
    }

    const cardBox = e.target.closest('.project-card');
    if (cardBox) {
      cardBox.classList.add('is-clicked');
    }

    const musicBox = e.target.closest('.music-bar');
    if (musicBox) {
      musicBox.classList.add('is-clicked');
    }
  });

  // --- 3. INISIALISASI JAM INDONESIA, ORNAMEN JUDUL, TOAST & TOOLTIP ---
  initIndonesiaAnimeClock();
  decorateJapaneseTitles();
  initToastAndTooltip();
  applyAnimeButtonAndTooltipDefaults();

  // --- 4. MUSIC PLAYER & YOUTUBE PLAYER INTEGRATION ---
  let currentTrackIndex = 0;
  let isPlaying = false;
  let currentSource = 'audio';
  let ytPlayer = null;
  let ytInterval = null;

  const audioElement = document.getElementById('audio-element');
  const progressBar = document.getElementById('progress-bar');
  const currentTimeEl = document.getElementById('current-time');
  const durationEl = document.getElementById('duration');
  const trackTitle = document.getElementById('track-title');
  const trackArtist = document.getElementById('track-artist');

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

    if (event.data === 3) {
      if (trackTitle) trackTitle.innerHTML = `<span class="buffering-spinner"></span> Memuat YouTube...`;
      if (trackArtist) trackArtist.innerText = 'Mengambil data stream...';
    } else if (event.data === 1) {
      if (trackTitle) trackTitle.innerText = 'Custom YouTube Audio';
      if (trackArtist) trackArtist.innerText = 'Streaming dari Link';
      setPlayStateUI(true);
      startYTProgressTracking();
      showToast('Streaming YouTube mulai diputar!', 'success');
    } else if (event.data === 2 || event.data === 0) {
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
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'playlist-item';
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

  function extractYoutubeId(url) {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  }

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
// ORNAMEN JUDUL, JAM INDONESIA, TOAST & TOOLTIP HELPER
// =========================================================

function decorateJapaneseTitles() {
  const jpLabels = ['最高!', 'ワクワク', 'ファイト', 'キラキラ', 'すごい', 'ゴーゴー'];

  document.querySelectorAll('.project-title').forEach((titleNode, idx) => {
    if (titleNode.querySelector('.jp-ornament-tag')) return;
    const badge = document.createElement('span');
    const colorClass = idx % 3 === 0 ? 'sun' : idx % 3 === 1 ? 'pink' : '';
    badge.className = `jp-ornament-tag ${colorClass}`.trim();
    badge.textContent = jpLabels[idx % jpLabels.length];
    titleNode.appendChild(badge);
  });

  const modalTitleEl = document.getElementById('modal-title');
  if (modalTitleEl && !modalTitleEl.querySelector('.jp-ornament-tag')) {
    const badge = document.createElement('span');
    badge.className = 'jp-ornament-tag pink';
    badge.textContent = '詳細 • ファイト!';
    modalTitleEl.appendChild(badge);
  }
}

function initIndonesiaAnimeClock() {
  if (document.getElementById('jp-indonesia-clock')) return;

  const clockEl = document.createElement('aside');
  clockEl.id = 'jp-indonesia-clock';
  clockEl.className = 'jp-clock-widget';
  clockEl.setAttribute('aria-label', 'Jam Indonesia WIB');
  clockEl.setAttribute('data-tooltip', 'Waktu Indonesia Barat (WIB) • Klik untuk redupkan');

  clockEl.innerHTML = `
    <div class="jp-clock-top">
      <span class="jp-clock-kanji">時間 • 今</span>
      <span class="jp-clock-zone">ID • WIB</span>
    </div>
    <div class="jp-clock-time" id="jp-clock-time">--:--:--</div>
    <div class="jp-clock-date" id="jp-clock-date">Memuat...</div>
  `;

  document.body.appendChild(clockEl);

  function updateClock() {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    }).format(now);

    const dateStr = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(now);

    const timeNode = document.getElementById('jp-clock-time');
    const dateNode = document.getElementById('jp-clock-date');
    if (timeNode) {
      timeNode.textContent = timeStr.replace(/\./g, ':');
      timeNode.classList.remove('tick-pulse');
      void timeNode.offsetWidth;
      timeNode.classList.add('tick-pulse');
    }
    if (dateNode) {
      dateNode.textContent = dateStr;
    }
  }

  updateClock();
  setInterval(updateClock, 1000);
}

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
  const buttons = document.querySelectorAll('button:not(.playlist-item), .btn-link, .primary-btn, .modal-btn-link, .action-pill-btn');
  buttons.forEach((btn) => {
    btn.classList.add('anime-btn');
    if (!btn.getAttribute('data-tooltip') && btn.textContent.trim()) {
      btn.setAttribute('data-tooltip', btn.textContent.trim());
    }
  });
}

function initToastAndTooltip() {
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
