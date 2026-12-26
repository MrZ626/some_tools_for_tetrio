'use strict';

// Deferred until the guide, synthesizer and projects are available.
(function ({ t, floors, getMusicState, getExpert }) {
  // One-based BeepBox channel numbers.
  const expertTracks = { Home:[6], F0:[7], F1:[7], F2:[6], F3:[7], F4:[7], F5:[8],
    F6:[8], F7:[9], F8:[8], F9:[6], F10:[8], HYPER:[7,8] };
  if (!window.beepbox?.Synth || !window.beepbox?.Song || typeof qp2Songs === 'undefined' ||
      !Object.keys(expertTracks).every(name => qp2Songs[name])) return;

  let music = null;
  function createMusic() {
    const songs = new Map();
    return new class extends beepbox.Synth {
      select(name) {
        if (!songs.has(name)) songs.set(name, new beepbox.Song(qp2Songs[name]));
        // Home temporarily interrupts the game, including any pending bar-line change.
        if (name === 'Home' && this.current && this.current !== 'Home') {
          this.gameResume = { current: this.current, target: this.target,
            playhead: this.playhead, introSamples: this.introSamples };
        }
        if (this.current === 'Home' && name !== 'Home' && this.gameResume) {
          const resume = this.gameResume;
          this.gameResume = null;
          if (name === resume.current) {
            this.target = name;
            this.resetEffects();
            this.current = resume.current;
            this.setSong(songs.get(this.current));
            this.playhead = resume.playhead;
            this.introSamples = resume.introSamples;
            this.applyExpert();
            updateMusicTheme(this.current);
            return;
          }
        }
        this.target = name;
        const switchHome = name !== this.current && (name === 'Home' || this.current === 'Home');
        if (switchHome || (!this.playing && name !== this.current)) this.startSong();
        else this.applyExpert();
      }
      applyExpert() {
        for (const n of expertTracks[this.current]) this.song.channels[n - 1].muted = !(getMusicState()?.expert ?? getExpert());
      }
      startSong() {
        this.resetEffects();
        this.current = this.target;
        updateMusicTheme(this.current);
        this.setSong(songs.get(this.current));
        this.snapToStart();
        this.introSamples = 0;
        if (this.current === 'F0') {
          // Tracks 1 and 5 always play. Pick one from each pair once per start.
          for (const [a, b] of [[2, 3], [4, 6]]) {
            const playFirst = Math.random() < 0.5;
            this.song.channels[a - 1].muted = !playFirst;
            this.song.channels[b - 1].muted = playFirst;
          }
        } else if (this.current === 'F1') {
          // Six four-beat pickups occupy the first three eight-beat bars.
          this.playhead = Math.floor(Math.random() * 6) / 2;
          this.introSamples = Math.ceil(this.getSamplesPerBar() / 2);
        } else if (this.current === 'HYPER') {
          // The first half-block is one second of silence.
          this.playhead = 0.5;
        }
        this.applyExpert();
      }
      // Each BeepBox block contains two musical bars. Switch at the next half-block boundary.
      synthesize(left, right, count, playing) {
        if (playing && (this.introSamples || this.target !== this.current)) {
          const split = this.introSamples || Math.ceil((0.5 - this.playhead % 0.5) * this.getSamplesPerBar());
          if (split <= count) {
            super.synthesize(left.subarray(0, split), right.subarray(0, split), split, true);
            if (this.target !== this.current) this.startSong();
            else {
              this.introSamples = 0;
              this.playhead = this.song.loopStart;
            }
            if (split < count) this.synthesize(left.subarray(split), right.subarray(split), count - split, true);
            return;
          }
          if (this.introSamples) this.introSamples -= count;
        }
        super.synthesize(left, right, count, playing);
      }
    }();
  }
  const musicButton = document.querySelector('.book-music');
  const musicVolume = document.getElementById('music-volume');
  const musicControl = musicButton.closest('.music-control');
  let lastVolume = 62;
  let selectedMusic = 'Home';
  function updateMusicTheme(name) {
    if (musicButton.dataset.song === name) return;
    musicButton.dataset.song = name;
    musicControl.classList.toggle('hyper', name === 'HYPER');
    if (name === 'HYPER') musicControl.style.removeProperty('--music-color');
    else {
      const floor = name === 'Home' ? floors.length : Math.max(1, Number(name.slice(1)));
      musicControl.style.setProperty('--music-color', floors[floor - 1][4]);
    }
  }
  function syncMusic(home) {
    const live = getMusicState();
    selectedMusic = home ? 'Home' : !live ? 'F0' : live.hyper ? 'HYPER' : 'F' + live.floor;
    if (music?.playing) music.select(selectedMusic);
    updateMusicButton();
  }
  function updateMusicButton() {
    const on = !!music?.playing;
    musicVolume.setAttribute('aria-label', t('Music volume', '音乐音量'));
    if (!on) updateMusicTheme(selectedMusic);
    musicButton.setAttribute('aria-pressed', String(on));
    musicButton.setAttribute('aria-label', on ? t('Pause music', '暂停音乐') : music?.current === selectedMusic ? t('Resume music', '继续播放') : t('Play music', '播放音乐'));
  }
  function setMusicVolume(percent) {
    musicVolume.value = percent;
    musicControl.style.setProperty('--volume', `${percent}%`);
    musicVolume.nextElementSibling.textContent = `${percent}%`;
    if (percent === 0) {
      music?.pause();
    } else {
      lastVolume = percent;
      music ??= createMusic();
      music.volume = percent / 100;
      if (!music.playing) {
        music.select(selectedMusic);
        music.play();
      }
    }
    updateMusicButton();
  }
  musicButton.onclick = () => setMusicVolume(music?.playing ? 0 : lastVolume);
  musicVolume.oninput = () => setMusicVolume(musicVolume.valueAsNumber);

  musicPlayer = { sync: syncMusic, applyExpert: () => music?.applyExpert() };
  syncMusic(musicHome);
  musicControl.hidden = false;
})({ t, floors, getMusicState: () => lab?.musicState(), getExpert: () => booster.expert });
