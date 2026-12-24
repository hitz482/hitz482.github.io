(() => {
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('site-menu');
  if (toggle && menu) {
    const set = (open) => { toggle.setAttribute('aria-expanded', String(open)); menu.classList.toggle('is-open', open); };
    toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { set(false); toggle.focus(); } });
  }
  /* videos */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  const player = (link, params) => {
    const box = document.createElement('div'); box.className = 'player';
    const f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.yt + '?' + new URLSearchParams({ autoplay: 1, playsinline: 1, rel: 0, ...params });
    f.title = (link.getAttribute('aria-label') || 'Play video: trailer').replace('Play video: ', 'Video: ');
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    box.append(f); return box;
  };
  document.querySelectorAll('a[data-yt]').forEach((link) => {
    const holder = document.createElement('div'); holder.className = link.className.replace('video', '').trim();
    let looping = false;
    const show = (params) => { holder.replaceChildren(player(link, params)); link.replaceWith(holder); };
    link.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); io2 && io2.disconnect(); show({}); holder.querySelector('iframe').focus();
    });
    let io2 = null;
    if ('loop' in link.dataset && !calm && matchMedia('(min-width: 1024px)').matches && 'IntersectionObserver' in window) {
      io2 = new IntersectionObserver((en) => {
        const on = en[en.length - 1].isIntersecting;
        if (on && !looping) { looping = true; show({ mute: 1, loop: 1, playlist: link.dataset.yt, start: link.dataset.loop }); io2.observe(holder); }
        else if (!on && looping && !holder.contains(document.activeElement)) { looping = false; holder.replaceWith(link); io2.observe(link); }
      }, { threshold: 0.6 });
      io2.observe(link);
    }
  });

  /* opening reel: short moments from the real trailers, one after another */
  const reel = document.getElementById('reel');
  if (reel) {
    const clips = [
      ['NNx7tQpRFV0', 11, 29, 'The Cursed Hour', 'Co-op horror on Steam, Unreal', 'cursed-3.jpg'],
      ['q7uJzIs1DbQ', 9.5, 23, 'FINAL CUT (NOT FINAL)', 'Epic AI MegaJam 2026 entry, Unreal', 'final-cut.jpg'],
      ['omyN94HxDB8', 76, 90, 'Space Wars', 'Multiplayer space prototype, Unreal', 'proto-space.jpg'],
      ['JrFEw-OiJsM', 29, 42, 'Ktrl Smash', 'Online arena brawler, Unity', 'ktrl-2.jpg'],
      ['yQ0lV96mrG4', 21, 38, 'Vehicle Racing', 'Racing prototype, Unreal', 'proto-racing.jpg']
    ];
    const poster = reel.querySelector('.reel__poster'), video = reel.querySelector('.reel__video');
    const name = reel.querySelector('b'), what = reel.querySelector('.reel__now span'), link = reel.querySelector('.reel__link'), btn = reel.querySelector('.reel__pause');
    const dir = poster.getAttribute('src').replace(/[^/]*$/, '');
    let n = 0, yt, paused = false, visible = true, errors = 0, shown = -1;
    const label = () => { const c = clips[n]; name.textContent = c[3]; what.textContent = c[4]; link.href = 'https://www.youtube.com/watch?v=' + c[0]; poster.src = dir + c[5]; poster.alt = 'Gameplay from ' + c[3]; };
    const load = () => { video.classList.remove('is-on'); label(); yt.loadVideoById({ videoId: clips[n][0], startSeconds: clips[n][1] }); };
    const next = () => { n = (n + 1) % clips.length; load(); };
    window.onYouTubeIframeAPIReady = () => {
      yt = new YT.Player('reel-player', {
        host: 'https://www.youtube-nocookie.com', videoId: clips[0][0],
        playerVars: { autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, disablekb: 1, fs: 0, iv_load_policy: 3, start: clips[0][1] },
        events: {
          onReady: () => { yt.mute(); yt.playVideo(); yt.getIframe().title = 'Gameplay reel'; yt.getIframe().tabIndex = -1; btn.hidden = false; setInterval(() => { if (!paused && visible && yt.getCurrentTime && yt.getVideoUrl().includes(clips[n][0]) && yt.getCurrentTime() >= clips[n][2]) next(); }, 250); },
          onStateChange: (e) => { if (e.data === 1) { const k = n; try { yt.unloadModule('captions'); } catch (_) {} setTimeout(() => { if (k === n) video.classList.add('is-on'); }, shown === n ? 0 : 3200); shown = n; } if (e.data === 0) next(); },
          onError: () => { if (++errors < clips.length) next(); }
        }
      });
    };
    let started = false;
    const start = () => { started = true; btn.hidden = true; btn.textContent = 'Pause'; const api = document.createElement('script'); api.src = 'https://www.youtube.com/iframe_api'; document.head.append(api); };
    btn.addEventListener('click', () => { if (!started) return start(); paused = !paused; paused ? yt.pauseVideo() : yt.playVideo(); btn.textContent = paused ? 'Play' : 'Pause'; });
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (yt && yt.pauseVideo && !paused) visible ? yt.playVideo() : yt.pauseVideo(); }, { threshold: 0.2 }).observe(reel);
    const room = document.getElementById('theatre'), open = document.getElementById('watch');
    if (room && open && room.showModal) {
      open.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); room.showModal(); if (!started) start(); });
      room.querySelector('.reel__close').addEventListener('click', () => room.close());
      room.addEventListener('click', (e) => { if (e.target === room) room.close(); });
    }
  }

  /* the header stays clear over the opening scene */
  const bar = document.querySelector('.nav'), night = document.getElementById('night');
  if (night) {
    new IntersectionObserver((en) => bar.classList.toggle('is-down', !en[0].isIntersecting), { rootMargin: '-90px 0px 0px 0px', threshold: 0.12 }).observe(night);
    /* the pointer is the torch */
    const lit = night.querySelector('.night__lit'); let tx, ty, x, y, raf = 0;
    const step = () => {
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      night.style.setProperty('--x', (x - lit.offsetLeft).toFixed(1) + 'px'); night.style.setProperty('--y', (y - lit.offsetTop).toFixed(1) + 'px');
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(step) : 0;
    };
    night.addEventListener('pointermove', (e) => {
      const r = night.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (x === undefined) { x = r.width * (innerWidth > 780 ? 0.78 : 0.5); y = r.height * (innerWidth > 780 ? 0.66 : 0.4); }
      if (calm) { x = tx; y = ty; }
      if (!raf) raf = requestAnimationFrame(step);
    });
  } else document.body.classList.add('page');
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  if (!('IntersectionObserver' in window)) { items.forEach((el) => el.classList.add('is-in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  items.forEach((el) => io.observe(el));
})();
