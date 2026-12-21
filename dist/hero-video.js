(() => {
  const video = document.querySelector('.hero-art video');
  if (!video) return;

  const art = video.parentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const chromium = /(?:Chrome|Chromium|Edg|OPR)\//.test(navigator.userAgent);
  const supported = chromium && video.canPlayType('video/webm; codecs="vp9"') !== '';
  let visible = false;
  let posterReady = false;
  video.playbackRate = 0.8;

  const syncPlayback = () => {
    if (!supported || reducedMotion.matches) {
      art.classList.remove('hero-art-playing');
      video.pause();
      return;
    }
    if (!posterReady || !visible || document.hidden) {video.pause();return;}
    if (!video.getAttribute('src') && video.dataset.src) video.src = video.dataset.src;
    video.play().catch(() => art.classList.remove('hero-art-playing'));
  };

  video.addEventListener('playing', () => {
    if (supported && !reducedMotion.matches) art.classList.add('hero-art-playing');
  });
  video.addEventListener('error', () => art.classList.remove('hero-art-playing'));
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(art);
  const poster = art.querySelector('img');
  Promise.resolve(poster?.decode?.()).catch(() => {}).then(() => {
    posterReady = true;
    syncPlayback();
  });
})();

(() => {
  const video = document.querySelector('.education-video');
  const source = video?.querySelector('source[data-src]');
  if (!source) return;

  // Keep the original video and its timing. Start loading as the section approaches.
  let nearby = false;
  const syncPlayback = () => {
    if (!nearby || document.hidden) {video.pause();return;}
    if (!source.getAttribute('src')) {
      source.src = source.dataset.src;
      video.load();
    }
    video.play().catch(() => {});
  };
  new IntersectionObserver(([entry]) => {
    nearby = entry.isIntersecting;
    syncPlayback();
  }, {rootMargin:'600px 0px'}).observe(video);
  document.addEventListener('visibilitychange', syncPlayback);
})();
