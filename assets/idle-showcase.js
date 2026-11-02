/* Exhibition playback; normal interaction is owned by the existing page. */
window.createIdleShowcase = function ({ onStart, onExit, onCycleIntro }) {
  const entries = [
    ["SONIC FLOW", "intro-logo-clean-white.mp4"],
    ["비 소리", "rain/touchdesigner-particle-rain-60fps.mp4"],
    ["파도 소리", "ocean/touchdesigner-balanced-blue-60fps.mp4"],
    ["바람 소리", "wind/touchdesigner-wind-green-flow-60fps.mp4"],
    ["숲 환경음", "forest/touchdesigner-forest-reference-filaments-30fps.mp4"],
    ["책 넘기는 소리", "book/touchdesigner-book-random-lines-60fps.mp4", "book"],
    ["키보드 소리", "keyboard/touchdesigner-keyboard-finale-60fps.mp4", "keyboard"],
    ["화이트 노이즈", "white-noise/touchdesigner-white-noise-60fps.mp4", "white-noise"],
    ["앰비언트", "ambient/touchdesigner-ambient-afterglow-30fps.mp4"],
    ["로파이", "lofi/touchdesigner-lofi-soft-fullframe-60fps.mp4"],
    ["리드미컬 앰비언트", "rhythmic-ambient/recorded-motion-jade-sharp-56s.mp4"],
    ["명상 음악", "meditation/touchdesigner-moktak-temple-smoke-60fps.mp4"]
  ];
  const overlay = document.createElement("section");
  overlay.id = "idleShowcase";
  overlay.hidden = true;
  overlay.setAttribute("aria-label", "Sonic Flow 자동 상영");
  overlay.innerHTML = '<video id="idleShowcaseVideo" playsinline webkit-playsinline preload="auto"></video><audio loop preload="metadata"></audio><div class="idle-showcase-bar"><span id="idleShowcaseLabel"></span><button type="button">시작하기</button></div>';
  const style = document.createElement("style");
  style.textContent = '#idleShowcase[hidden]{display:none!important}#idleShowcase{position:fixed;inset:0;z-index:100000;background:#000;color:#fff}#idleShowcase video{display:block;width:100%;height:100%;object-fit:contain}#idleShowcase .idle-showcase-bar{position:absolute;top:max(24px,env(safe-area-inset-top));left:6%;right:6%;display:flex;align-items:center;justify-content:space-between;gap:20px;font:12px/1.4 sans-serif;letter-spacing:.08em}#idleShowcase button{border:1px solid #ffffff55;border-radius:40px;padding:12px 24px;background:#111b;color:#fff;cursor:pointer}#idleShowcase button:focus-visible{outline:2px solid white;outline-offset:4px}';
  document.head.appendChild(style);
  document.body.appendChild(overlay);
  const video = overlay.querySelector("video");
  const audio = overlay.querySelector("audio");
  const label = overlay.querySelector("span");
  const button = overlay.querySelector("button");
  let active = false, index = 0, revision = 0, gesture = false;
  let watchdog = null, skipTimer = null, lastProgress = 0;

  async function playEntry() {
    if (!active) return;
    const request = ++revision;
    clearTimeout(skipTimer);
    const entry = entries[index];
    overlay.dataset.index = String(index);
    label.textContent = entry[0];
    video.pause();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    video.src = "assets/" + entry[1];
    video.loop = false;
    video.muted = !gesture || Boolean(entry[2]);
    video.load();
    lastProgress = Date.now();
    try {
      await video.play();
    } catch (error) {
      if (!active || request !== revision) return;
      video.muted = true;
      try { await video.play(); } catch (ignored) { scheduleSkip(); return; }
    }
    if (!active || request !== revision) return;
    if (entry[2] && gesture) {
      audio.src = "audio/" + entry[2] + ".mp3";
      audio.muted = false;
      try { await audio.play(); } catch (ignored) {}
    }
  }
  function advance() {
    if (!active) return;
    index = (index + 1) % entries.length;
    if (index === 0 && onCycleIntro) {
      stop(false);
      onCycleIntro();
      return;
    }
    playEntry();
  }
  function scheduleSkip() {
    if (!active) return;
    clearTimeout(skipTimer);
    skipTimer = setTimeout(advance, 1000);
  }
  function start(startIndex = 0) {
    if (active) return;
    active = true;
    index = startIndex;
    onStart();
    overlay.hidden = false;
    playEntry();
    watchdog = setInterval(() => {
      if (!document.hidden && Date.now() - lastProgress > 20000) advance();
    }, 5000);
  }
  function stop(notify = true) {
    if (!active) return;
    active = false;
    ++revision;
    clearInterval(watchdog);
    clearTimeout(skipTimer);
    video.pause();
    audio.pause();
    video.removeAttribute("src");
    audio.removeAttribute("src");
    video.load();
    audio.load();
    overlay.hidden = true;
    if (notify) onExit();
  }
  video.addEventListener("ended", advance);
  video.addEventListener("error", scheduleSkip);
  video.addEventListener("timeupdate", () => { lastProgress = Date.now(); });
  button.addEventListener("click", () => stop());
  return { start, stop, isActive: () => active, noteGesture: () => { gesture = true; } };
};
