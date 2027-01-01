import '@fontsource/vt323/latin.css';
import '@fontsource/vt323/vietnamese.css';
import './ui/style.css';
import Phaser from 'phaser';
import { MusicPlayer } from './audio/MusicPlayer';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { Decor } from './decor/Decor';
import { bindDecorStorage, DECOR_KEY } from './decor/decorStorage';
import { bindChime } from './focus/chime';
import { FocusTimer } from './focus/FocusTimer';
import { bindProgress, STORAGE_KEY } from './focus/progress';
import { BootScene } from './scenes/BootScene';
import { RoomScene } from './scenes/RoomScene';
import { bindDecorPanel } from './ui/decorPanel';
import { byId } from './ui/dom';
import { bindFocusBar } from './ui/focusBar';
import { bindPlayerBar } from './ui/playerBar';
import { fitZoom } from './world/geometry';

const stage = byId('stage', HTMLElement);
const prompt = byId('prompt', HTMLButtonElement);

const music = new MusicPlayer();
bindPlayerBar(music);

const focus = new FocusTimer();
bindFocusBar(focus);

const storage = () => window.localStorage;
const progress = bindProgress(focus, storage);
const decor = new Decor();
const decorStorage = bindDecorStorage(decor, storage);
focus.subscribe(({ completed }) => decor.setCompleted(completed));
bindDecorPanel(decor);
// Only fires for changes made by other tabs. The key is null when everything was cleared.
window.addEventListener('storage', ({ key }) => {
  if (key === STORAGE_KEY || key === null) progress.reload();
  if (key === DECOR_KEY || key === null) decorStorage.reload();
});
bindChime(focus, music);
// Outside Phaser, which stops while the tab is hidden.
setInterval(() => focus.tick(), 250);
document.addEventListener('visibilitychange', () => focus.tick());

const room = new RoomScene({
  music,
  focus,
  decor,
  onPromptChange(label) {
    prompt.hidden = label === null;
    if (label === null) return;
    const key = document.createElement('kbd');
    key.textContent = 'E';
    prompt.replaceChildren(key, label);
  },
});
prompt.addEventListener('click', () => room.interact());

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: stage,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  pixelArt: true,
  backgroundColor: '#171226',
  scale: { mode: Phaser.Scale.NONE },
  // Music is made by MusicPlayer; Phaser's own sound system is not used.
  audio: { noAudio: true },
  physics: { default: 'arcade' },
  scene: [new BootScene(), room],
});

game.events.once(Phaser.Core.Events.READY, () => {
  new ResizeObserver(() => {
    const box = { w: stage.clientWidth, h: stage.clientHeight };
    game.scale.setZoom(fitZoom(box, { w: GAME_WIDTH, h: GAME_HEIGHT }, window.devicePixelRatio));
  }).observe(stage);
});
