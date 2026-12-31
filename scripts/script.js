(() => {
  'use strict';

  // ---- Tuning -------------------------------------------------------------
  const RPM_SPEED = 200;   // degrees per second at 33 1/3 rpm
  const MAX_SPEED = 1500;  // cap for fast flicks (degrees per second)
  const SPIN_UP = 4;       // how quickly the motor brings the platter back to speed
  const COAST = 1.2;       // how quickly a paused platter slows to a stop

  const SLIDE_TIME = 700;  // how long records take to slide when changing track (milliseconds)
  const SCROLL_GRIP = 260; // how far to scroll before the record lets go (pixels, higher = stickier)
  const SCROLL_LEAN = 0.12; // how far the record gives while it is held (1 = a whole record)
  const SCRATCH_VOLUME = 0.35; // loudness of the scratch effect (0 = off, 1 = very loud)
  const SCRATCH_LAYER = 0.25;  // share of that effect kept under the song while scratching

  // ---- Elements -----------------------------------------------------------
  const audio = document.getElementById('player');
  const preview = new Audio(); // plays a record while its grid tile is hovered
  const record = document.getElementById('record');
  const turntable = document.querySelector('.turntable');
  const trackList = document.getElementById('track-list');
  const infoName = document.getElementById('info-name');
  const recordTitle = document.getElementById('record-title'); // small screens only
  const infoTime = document.getElementById('info-time');
  const infoDescription = document.getElementById('info-description');
  const infoDetails = document.getElementById('info-details');
  const grid = document.getElementById('track-grid');
  const recordView = document.getElementById('record-view');
  const gridView = document.getElementById('grid-view');
  const viewRecordBtn = document.getElementById('view-record');
  const viewGridBtn = document.getElementById('view-grid');
  const playBtn = document.getElementById('play-btn');
  const muteBtn = document.getElementById('mute-btn');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  const aboutDrawer = document.getElementById('about');

  // ---- State --------------------------------------------------------------
  let currentIndex = 0;
  let playing = false;      // user intent: play or pause
  let scratching = false;   // hand is moving the platter, or it has not yet returned to speed
  let dragging = false;     // pointer is currently down on the record
  let pointerId = null;
  let angle = 0;            // platter rotation, degrees
  let omega = 0;            // platter speed, degrees per second (negative = backwards)
  let songPos = 0;          // position in the song while scratching, seconds
  let lastPointerAngle = 0;
  let lastMoveTime = 0;
  let lastFrame = performance.now();
  let wasNormal = false;    // was the audio playing normally at the last sync?

  let previewIndex = null;  // grid tile being previewed, if any

  // ---- Helpers ------------------------------------------------------------
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const hasDuration = () => Number.isFinite(audio.duration) && audio.duration > 0;

  // Seconds as minutes:seconds:hundredths, for example 1:23:45.
  function formatTime(seconds) {
    const total = Number.isFinite(seconds) ? Math.floor(seconds * 100) : 0;
    const pad = (n) => String(n).padStart(2, '0');
    return `${Math.floor(total / 6000)}:${pad(Math.floor(total / 100) % 60)}:${pad(total % 100)}`;
  }

  // The reverse, for times typed in records.js: '1:23', '1:23:45' or seconds as a number.
  function parseTime(time = 0) {
    const parts = String(time).split(':').map(Number);
    const [minutes, seconds, hundredths = 0] = parts.length > 1 ? parts : [0, parts[0]];
    return minutes * 60 + seconds + hundredths / 100 || 0;
  }

  // SVG elements have no .hidden property, so the attribute has to be set directly.
  const setHidden = (el, hidden) => el.toggleAttribute('hidden', hidden);

  function center() {
    const r = record.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function pointerAngle(e) {
    const c = center();
    return Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI;
  }

  // Create an element with text (textContent, so any characters are safe).
  function make(tag, text = '') {
    const el = document.createElement(tag);
    el.textContent = text;
    return el;
  }

  // Center color and image, used by both the big records and the grid tiles.
  function setLabel(el, item) {
    if (item.color) el.style.setProperty('--label', item.color);
    else el.style.removeProperty('--label');
    if (item.image) {
      const url = new URL(item.image, document.baseURI).href;
      el.style.setProperty('--label-image', `url("${url}")`);
    } else {
      el.style.removeProperty('--label-image');
    }
  }

  // ---- Left menu and grid tiles (built from records.js) -------------------
  const trackButtons = RECORDS.map((item, i) => {
    const btn = make('button', item.name);
    btn.type = 'button';
    btn.addEventListener('click', () => loadTrack(i, true));
    const li = make('li');
    li.append(btn);
    trackList.append(li);
    return btn;
  });

  const tiles = RECORDS.map((item, i) => {
    const art = make('button');
    art.type = 'button';
    art.setAttribute('aria-label', `Play ${item.name}`);
    setLabel(art, item);

    // The whole tile is clickable; keyboard presses on the button bubble up to it.
    const li = make('li');
    li.addEventListener('click', () => {
      // Carry on from where the hover preview got to.
      const position = previewIndex === i ? preview.currentTime : 0;
      stopPreview();
      loadTrack(i, true);
      audio.currentTime = position;
      showView('record');
    });
    // Mouse only: a tap on a touch screen opens the record straight away.
    li.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') startPreview(i);
    });
    li.addEventListener('pointerleave', stopPreview);
    const time = make('p', `${formatTime(0)}/${formatTime(0)}`);
    time.className = 'time';
    const title = make('p', item.name);
    title.className = 'title';
    const description = make('p', (item.description || '').trim().split('\n')[0]);
    description.className = 'description';
    li.append(title, time, description);
    // These details get a labeled column each. An empty one is left out; its column stays.
    ['Year', 'Hardware', 'Software'].forEach((group) => {
      const value = [item.details?.[group] ?? []].flat().join(', ');
      if (!value) return;
      const detail = make('dl');
      detail.className = `detail ${group.toLowerCase()}`;
      detail.append(make('dt', group), make('dd', value));
      li.append(detail);
    });
    li.append(art);
    grid.append(li);
    return { li, art, time };
  });

  // ---- Info panel ---------------------------------------------------------
  function showInfo(item) {
    infoName.textContent = item.name;
    recordTitle.textContent = item.name;
    infoDescription.textContent = item.description || '';
    infoDetails.replaceChildren(...Object.entries(item.details || {}).map(([group, values]) => {
      const row = make('div');
      row.append(make('dt', group), ...[values].flat().map((v) => make('dd', v)));
      return row;
    }));
  }

  // Fetch the center images early, so a record never slides in with a blank center.
  RECORDS.forEach((item) => {
    if (item.image) new Image().src = item.image;
  });

  // ---- Strip of records ---------------------------------------------------
  // The records sit on an endless vertical strip: the current one in the middle, with
  // the edges of its neighbors showing above and below. On small screens the strip is
  // horizontal, with the neighbors to the left and right. Five elements are enough, as
  // each one is reused for the next record once it is out of view.
  const POOL = 5;
  const smallScreen = window.matchMedia('(max-width: 800px)'); // same as in styles.css
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mod = (n, m) => ((n % m) + m) % m;

  let strip = 0;            // strip position of the current record (1 = one record along)
  let scroll = 0;           // strip position now in the middle; follows strip smoothly
  let scrollSpeed = 0;      // records per second
  let spacing = 0;          // distance between records, pixels

  const discs = Array.from({ length: POOL }, () => {
    const el = make('div');
    const platter = make('div');
    const label = make('div');
    const spindle = make('div');
    const light = make('div');
    el.className = 'disc';
    platter.className = 'platter';
    label.className = 'label';
    spindle.className = 'spindle';
    light.className = 'light';
    platter.append(label, spindle);
    el.append(platter, light); // only the platter spins; the light stays still on top
    record.append(el);
    return { el, platter, label, item: null };
  });

  // The neighbors fill just under half of the space beyond the chevrons.
  function measureStrip() {
    if (!record.offsetHeight) return; // hidden
    if (smallScreen.matches) {
      // Less room at the sides, so the neighbors take a larger share of it.
      const peek = clamp(prevBtn.offsetLeft * 0.6, 0, 80);
      spacing = record.offsetLeft + record.offsetWidth - peek;
    } else {
      const peek = clamp(prevBtn.offsetTop * 0.45, 0, 80);
      spacing = record.offsetTop + record.offsetHeight - peek;
    }
  }
  const stripResize = new ResizeObserver(measureStrip);
  stripResize.observe(turntable);
  stripResize.observe(record);

  const stripMoving = () => Math.abs(scroll - strip) > 0.02;

  function updateStrip(dt) {
    if (performance.now() - wheelTime > WHEEL_PAUSE) wheelPull = 0; // not far enough: slides back
    if (recordView.hidden || reducedMotion.matches) {
      scroll = strip;
      scrollSpeed = 0;
    } else {
      // While held, the record gives a little in the direction of the scroll.
      const held = Math.min(Math.abs(wheelPull) / SCROLL_GRIP, 1);
      const target = strip + Math.sign(wheelPull) * held * (2 - held) * SCROLL_LEAN;
      // A spring without bounce, which carries on smoothly from any speed.
      const stiffness = 6600 / SLIDE_TIME;
      const offset = scroll - target;
      const pull = (scrollSpeed + stiffness * offset) * dt;
      const decay = Math.exp(-stiffness * dt);
      scroll = target + (offset + pull) * decay;
      scrollSpeed = (scrollSpeed - stiffness * pull) * decay;
      if (Math.abs(scroll - target) < 0.0005 && Math.abs(scrollSpeed) < 0.005) {
        scroll = target;
        scrollSpeed = 0;
      }
    }

    const axis = smallScreen.matches ? 'X' : 'Y';
    const first = Math.round(scroll) - Math.floor(POOL / 2);
    for (let position = first; position < first + POOL; position++) {
      const disc = discs[mod(position, POOL)];
      const item = RECORDS[mod(currentIndex + position - strip, RECORDS.length)];
      if (disc.item !== item) {
        disc.item = item;
        setLabel(disc.label, item);
      }
      const title = position === strip ? 'Drag to scratch' : 'Show this record';
      disc.el.classList.toggle('is-current', position === strip);
      if (disc.el.title !== title) disc.el.title = title;
      disc.el.style.transform = `translate${axis}(${(position - scroll) * spacing}px)`;
      disc.platter.style.transform = `rotate(${angle}deg)`;
    }
  }

  // Sticky scrolling: the record holds on until the scroll has gone SCROLL_GRIP pixels,
  // then moves on by exactly one. The rest of that scroll, including the glide of a
  // trackpad, is ignored, so one scroll never skips past a record.
  const WHEEL_PAUSE = 180;  // a gap this long ends a scroll (milliseconds)
  let wheelPull = 0;        // distance scrolled against the grip, pixels
  let wheelTime = 0;        // time of the last wheel event
  let wheelLast = 0;        // its distance
  let wheelDone = false;    // this scroll has already changed the record
  let wheelDoneTime = 0;

  function scrollStrip(e) {
    if (e.ctrlKey || smallScreen.matches) return; // zooming, or the page itself scrolls
    e.preventDefault();
    const delta = e.deltaY * [1, 40, 800][e.deltaMode]; // pixels, lines or pages
    if (!delta) return;
    const now = performance.now();
    // A glide only slows down, so speeding up or turning around is a new scroll.
    const fresh = now - wheelTime > WHEEL_PAUSE || (now - wheelDoneTime > SLIDE_TIME
      && (delta * wheelLast < 0 || Math.abs(delta) > Math.abs(wheelLast) * 1.5 + 10));
    wheelTime = now;
    wheelLast = delta;
    if (fresh) {
      wheelDone = false;
      wheelPull = 0;
    }
    if (wheelDone || dragging) return;

    wheelPull += delta;
    if (Math.abs(wheelPull) < SCROLL_GRIP) return;
    const direction = Math.sign(wheelPull);
    wheelPull = 0;
    wheelDone = true;
    wheelDoneTime = now;
    step(direction);
  }

  // ---- Track handling -----------------------------------------------------
  function setActive(index) {
    trackButtons.forEach((btn, i) => {
      const on = i === index;
      btn.classList.toggle('is-active', on);
      if (on) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
    });
    tiles.forEach(({ art }, i) => art.classList.toggle('is-active', i === index));
  }

  // The shortest way round the loop from the current record to another one.
  function shortestWay(index) {
    const count = RECORDS.length;
    const steps = mod(index - currentIndex, count);
    return steps > count / 2 ? steps - count : steps;
  }

  // Move a number of records along the strip: 1 = next, -1 = previous.
  function step(steps, autoplay = false) {
    loadTrack(currentIndex + steps, autoplay, steps);
  }

  function loadTrack(index, autoplay = false, steps = shortestWay(index)) {
    // Let go of the record if it is being scratched.
    dragging = false;
    record.classList.remove('is-scratching');
    strip += steps;
    currentIndex = mod(index, RECORDS.length);
    const item = RECORDS[currentIndex];
    if (item.audio) audio.src = item.audio;
    else audio.removeAttribute('src');
    audio.currentTime = 0;
    songPos = 0;
    loadSong(item.audio);
    showInfo(item);
    wasNormal = false;
    if (autoplay) playing = true;
    setActive(currentIndex);
    updatePlayButton();
    syncAudio();
  }

  // ---- Transport ----------------------------------------------------------
  function updatePlayButton() {
    playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Unpause');
    setHidden(playBtn.querySelector('.icon-pause'), !playing);
    setHidden(playBtn.querySelector('.icon-play'), playing);
  }

  // Start or stop the audio to match the current state. Called straight from clicks
  // as well as every frame, because browsers may block play() outside a user gesture.
  function syncAudio() {
    const normal = playing && !dragging && !scratching && previewIndex === null;
    if (normal && !wasNormal) audio.play().catch(() => {});
    if (!normal && !audio.paused) audio.pause();
    wasNormal = normal;
  }

  // Hovering a grid tile plays its song. The main song waits, then carries on.
  function startPreview(index) {
    const url = RECORDS[index].audio;
    if (!url) return;
    stopPreview();
    previewIndex = index;
    tiles[index].li.classList.add('is-previewing');
    syncAudio();
    preview.src = url;
    preview.muted = audio.muted;
    preview.play().catch(() => {});
  }

  // Previews start at the record's gridStart, and return there when the song ends.
  function seekPreview() {
    if (previewIndex === null) return;
    const start = parseTime(RECORDS[previewIndex].gridStart);
    preview.currentTime = start < preview.duration ? start : 0;
  }
  preview.addEventListener('loadedmetadata', seekPreview);
  preview.addEventListener('ended', () => {
    if (previewIndex === null) return;
    seekPreview();
    preview.play().catch(() => {});
  });

  function stopPreview() {
    if (previewIndex === null) return;
    tiles[previewIndex].li.classList.remove('is-previewing');
    previewIndex = null;
    preview.pause();
    syncAudio();
  }

  // Progress counters. While scratching, the record's position is ahead of the audio's.
  function updateTime() {
    if (previewIndex !== null) {
      tiles[previewIndex].time.textContent = `${formatTime(preview.currentTime)}/${formatTime(preview.duration)}`;
    }
    const position = scratching ? songPos : audio.currentTime;
    const songTime = `${formatTime(position)}/${formatTime(audio.duration)}`;
    if (!recordView.hidden) infoTime.textContent = songTime;
    // The current song's tile follows the main song, unless its preview is playing.
    else if (previewIndex !== currentIndex) tiles[currentIndex].time.textContent = songTime;
  }

  function togglePlay() {
    playing = !playing;
    updatePlayButton();
    syncAudio();
  }

  function toggleMute() {
    audio.muted = !audio.muted;
    preview.muted = audio.muted;
    muteBtn.setAttribute('aria-pressed', String(audio.muted));
    muteBtn.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute');
    setHidden(muteBtn.querySelector('.icon-volume'), audio.muted);
    setHidden(muteBtn.querySelector('.icon-muted'), !audio.muted);
  }

  function showView(name) {
    stopPreview();
    const onRecord = name === 'record';
    recordView.hidden = !onRecord;
    gridView.hidden = onRecord;
    viewRecordBtn.classList.toggle('is-active', onRecord);
    viewGridBtn.classList.toggle('is-active', !onRecord);
    viewRecordBtn.setAttribute('aria-pressed', String(onRecord));
    viewGridBtn.setAttribute('aria-pressed', String(!onRecord));
  }

  // Stop just short of the end, so letting go there still moves on to the next track.
  function moveSong(seconds) {
    songPos = clamp(songPos + seconds, 0, Math.max(0, audio.duration - 0.05));
  }

  // ---- Song playback while scratching -------------------------------------
  // The <audio> element cannot play backwards, so the song is also decoded into
  // memory. This small audio processor chases the position of the record through it,
  // which gives the right speed, pitch and direction. It needs the page to be served
  // over https or localhost; otherwise only the scratch effect below is heard.
  const SONG_PROCESSOR = `
    registerProcessor('song-scratch', class extends AudioWorkletProcessor {
      constructor() {
        super();
        this.channels = null;
        this.pos = 0; this.target = 0; this.speed = 0; this.gain = 0;
        this.active = false; this.muted = false;
        this.port.onmessage = ({ data }) => {
          if ('channels' in data) { this.channels = data.channels; return; }
          this.target = data.pos * sampleRate;
          if (data.active && !this.active) { this.pos = this.target; this.speed = 0; }
          this.active = data.active;
          this.muted = data.muted;
        };
      }
      process(inputs, [out]) {
        if (!this.channels) return true;
        const last = this.channels[0].length - 2;
        const chase = 1 / (0.04 * sampleRate);
        const smooth = 1 / (0.005 * sampleRate);
        for (let i = 0; i < out[0].length; i++) {
          this.speed += ((this.target - this.pos) * chase - this.speed) * smooth;
          this.pos = Math.min(last, Math.max(0, this.pos + this.speed));
          // Fade out as the record comes to rest.
          const level = this.active && !this.muted ? Math.min(1, Math.abs(this.speed) * 5) : 0;
          this.gain += (level - this.gain) * smooth;
          const n = Math.floor(this.pos), f = this.pos - n;
          for (let c = 0; c < out.length; c++) {
            const d = this.channels[c % this.channels.length];
            out[c][i] = (d[n] + (d[n + 1] - d[n]) * f) * this.gain;
          }
        }
        return true;
      }
    });`;

  let song = null;       // { node, active } once the processor is running
  let songUrl = null;    // the track that is decoded, or being decoded
  let songReady = false;
  let songRequest = null;
  let songStarting = null;

  async function startSongProcessor(ctx) {
    const url = URL.createObjectURL(new Blob([SONG_PROCESSOR], { type: 'text/javascript' }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const node = new AudioWorkletNode(ctx, 'song-scratch', { numberOfInputs: 0, outputChannelCount: [2] });
    node.connect(ctx.destination);
    song = { node, active: false };
  }

  async function loadSong(url) {
    if (url === songUrl) return;
    songRequest?.abort();
    songUrl = url;
    songReady = false;
    song?.node.port.postMessage({ channels: null });
    if (!url) return;

    const request = songRequest = new AbortController();
    try {
      const ctx = createScratch()?.ctx;
      if (!ctx?.audioWorklet) return;
      // Short pause, so skipping quickly through tracks does not download them all.
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (request.signal.aborted) return;
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (request.signal.aborted) return;
      if (!song) await (songStarting ||= startSongProcessor(ctx));
      if (request.signal.aborted) return;

      const channels = Array.from({ length: Math.min(2, buffer.numberOfChannels) },
        (_, c) => buffer.getChannelData(c).slice());
      song.node.port.postMessage({ channels }, channels.map((c) => c.buffer));
      songReady = true;
    } catch (err) {
      if (request.signal.aborted) return;
      songUrl = null; // allow another try next time this track is picked
      console.warn('Song cannot be played backwards, using the scratch effect only:', err);
    }
  }

  function updateSongScratch() {
    if (!song) return;
    const active = songReady && (dragging || scratching);
    if (!active && !song.active) return;
    song.active = active;
    song.node.port.postMessage({ active, pos: songPos, muted: audio.muted });
  }

  // ---- Scratch effect -----------------------------------------------------
  // Made in the browser (no audio file): filtered noise plus a rough tone, both of
  // which rise in pitch and volume with the speed of the record.
  let scratch = null;

  function createScratch() {
    if (!scratch) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      const ctx = new Ctx();

      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const tone = ctx.createOscillator();
      tone.type = 'sawtooth';
      const toneGain = ctx.createGain();
      toneGain.gain.value = 0.3;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      noise.connect(filter);
      tone.connect(toneGain).connect(filter);
      filter.connect(gain).connect(ctx.destination);
      noise.start();
      tone.start();
      scratch = { ctx, tone, filter, gain, silent: true };
    }
    return scratch;
  }

  // Browsers only allow sound after a user gesture, so this is called from those.
  function unlockScratch() {
    const ctx = createScratch()?.ctx;
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function updateScratchSound(now) {
    if (!scratch) return;

    let speed = 0;
    if (dragging) {
      // No recent movement means the hand is holding the record still.
      speed = now - lastMoveTime < 60 ? omega : 0;
    } else if (scratching) {
      // After a flick: keep sounding while it spins backwards or faster than normal.
      speed = omega < 0 ? omega : Math.max(0, omega - RPM_SPEED);
    }

    const amount = Math.min(Math.abs(speed) / 900, 1);
    const direction = speed < 0 ? 1 : 0.5; // rewinding is louder than pushing forward
    const level = audio.muted ? 0 : Math.pow(amount, 0.6) * direction * SCRATCH_VOLUME * (songReady ? SCRATCH_LAYER : 1);
    if (level === 0 && scratch.silent) return;
    scratch.silent = level === 0;

    const t = scratch.ctx.currentTime;
    scratch.gain.gain.setTargetAtTime(level, t, 0.015);
    if (level > 0) {
      scratch.filter.frequency.setTargetAtTime(400 + amount * 2200, t, 0.015);
      scratch.tone.frequency.setTargetAtTime(70 + amount * 420, t, 0.015);
    }
  }

  // ---- Animation loop: platter physics + audio sync -----------------------
  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const target = playing ? RPM_SPEED : 0;

    if (!dragging) {
      // Motor pulls the platter toward speed; a paused platter coasts to a stop.
      omega += (target - omega) * (1 - Math.exp(-(playing ? SPIN_UP : COAST) * dt));
      angle += omega * dt;

      if (scratching && Math.abs(omega - target) < 2) {
        scratching = false;
        // Hand the song back to the normal player at the new position.
        if (hasDuration()) audio.currentTime = songPos;
      }

      // While coasting after a flick, the song keeps following the platter.
      if (scratching && hasDuration() && Math.abs(omega) > 0.5) {
        moveSong((omega / RPM_SPEED) * dt);
      }
    }

    updateStrip(dt);

    syncAudio();
    updateTime();
    updateSongScratch();
    updateScratchSound(performance.now());

    requestAnimationFrame(frame);
  }

  // ---- Scratching (pointer drag on the record) ----------------------------
  let pressedNeighbor = 0; // -1 = the previous record, 1 = the next one
  let pressedAt = 0;
  const alongStrip = (e) => (smallScreen.matches ? e.clientX : e.clientY);

  record.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || dragging) return;
    const c = center();
    const radius = record.offsetWidth / 2;
    const outside = Math.hypot(e.clientX - c.x, e.clientY - c.y) > radius;
    pressedAt = alongStrip(e);
    pressedNeighbor = outside ? Math.sign(pressedAt - (smallScreen.matches ? c.x : c.y)) : 0;
    if (outside || stripMoving()) return;

    e.preventDefault();
    unlockScratch();
    if (!scratching) songPos = audio.currentTime;
    dragging = true;
    scratching = true;
    pointerId = e.pointerId;
    record.setPointerCapture(e.pointerId);
    record.classList.add('is-scratching');

    lastPointerAngle = pointerAngle(e);
    lastMoveTime = performance.now();
    omega = 0;
    if (!audio.paused) audio.pause();
  });

  record.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;

    const a = pointerAngle(e);
    let delta = a - lastPointerAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    lastPointerAngle = a;
    angle += delta;

    // Track hand speed so a fast flick keeps spinning after release.
    const now = performance.now();
    const elapsed = Math.max(now - lastMoveTime, 1);
    lastMoveTime = now;
    const measured = clamp((delta / elapsed) * 1000, -MAX_SPEED, MAX_SPEED);
    omega = omega * 0.5 + measured * 0.5;

    // 200 degrees = one second of audio at 33 1/3 rpm, so the audio moves with the record.
    // Dragging backwards rewinds.
    if (hasDuration()) {
      moveSong(delta / RPM_SPEED);
    }
  });

  function endScratch(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    record.classList.remove('is-scratching');
    // Held still before letting go: no fling, the platter just returns to its speed.
    if (performance.now() - lastMoveTime > 80) omega = 0;
  }

  record.addEventListener('pointerup', endScratch);
  record.addEventListener('pointercancel', endScratch);

  // A click on a neighbor brings it in. The press has to start there and stay
  // put, so dragging it, or letting go of a scratch outside the record, does not count.
  record.addEventListener('click', (e) => {
    if (pressedNeighbor && Math.abs(alongStrip(e) - pressedAt) < 10) step(pressedNeighbor);
    pressedNeighbor = 0;
  });

  recordView.addEventListener('wheel', scrollStrip, { passive: false });

  // Touch screens only unlock sound once the finger lifts, so any tap counts too.
  document.addEventListener('click', unlockScratch);

  // The animation loop stops in a hidden tab, so silence the scratch there.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) scratch?.ctx.suspend();
    else scratch?.ctx.resume().catch(() => {});
  });

  // ---- Controls -----------------------------------------------------------
  playBtn.addEventListener('click', togglePlay);
  muteBtn.addEventListener('click', toggleMute);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  viewRecordBtn.addEventListener('click', () => showView('record'));
  viewGridBtn.addEventListener('click', () => {
    // Safari only lets the previews play on hover if they are first loaded from a click.
    preview.load();
    showView('grid');
  });

  audio.addEventListener('ended', () => step(1, true));

  // Contact link: copies the address in its mailto: link and says so at the cursor.
  // If the browser refuses to copy, it opens the mail app like a normal link.
  const contactLink = document.getElementById('contact-link');
  const copyTip = document.getElementById('copy-tip');
  let copyTipTimer = 0;

  function showCopyTip(text, x, y) {
    copyTip.textContent = text;
    const left = clamp(x, 8, Math.max(8, window.innerWidth - copyTip.offsetWidth - 8));
    copyTip.style.transform = `translate(${left}px, ${y}px)`;
    copyTip.classList.add('is-visible');
    clearTimeout(copyTipTimer);
    copyTipTimer = setTimeout(() => copyTip.classList.remove('is-visible'), 1800);
  }

  contactLink.addEventListener('click', async (e) => {
    if (!navigator.clipboard) return;
    e.preventDefault();
    // A keyboard press has no cursor position, so the tooltip goes under the link.
    const box = contactLink.getBoundingClientRect();
    const [x, y] = e.detail ? [e.clientX, e.clientY + 20] : [box.left, box.bottom + 8];
    try {
      await navigator.clipboard.writeText(contactLink.href.replace('mailto:', ''));
      showCopyTip('Email copied', x, y);
    } catch {
      window.location.href = contactLink.href;
    }
  });

  // About drawer. The browser handles Escape and keeps keyboard focus inside it.
  document.getElementById('about-btn').addEventListener('click', () => aboutDrawer.showModal());
  document.getElementById('about-close').addEventListener('click', () => aboutDrawer.close());
  aboutDrawer.addEventListener('click', (e) => {
    if (e.target === aboutDrawer) aboutDrawer.close(); // clicked outside the drawer
  });

  document.addEventListener('keydown', (e) => {
    if (aboutDrawer.open) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'Space' && !e.target.closest('button, a, input, textarea')) {
      e.preventDefault();
      togglePlay();
    }
    if (!recordView.hidden) {
      if (e.key === (smallScreen.matches ? 'ArrowLeft' : 'ArrowUp')) step(-1);
      if (e.key === (smallScreen.matches ? 'ArrowRight' : 'ArrowDown')) step(1);
    }
  });

  // ---- Init ---------------------------------------------------------------
  document.getElementById('copyright-year').textContent = new Date().getFullYear();
  loadTrack(0);
  requestAnimationFrame((t) => {
    lastFrame = t;
    frame(t);
  });
})();
