import Phaser from 'phaser';
import type { MusicPlayer } from '../audio/MusicPlayer';
import { formatTime, type FocusTimer } from '../focus/FocusTimer';
import type { Tasks } from '../tasks/Tasks';
import { byId } from './dom';
import { phaseLabel, toggleLabel } from './focusBar';
import { showPlaying } from './playerBar';

/** Not in TypeScript's library yet, because only Chromium has it. */
declare global {
  interface Window {
    documentPictureInPicture?: { requestWindow(size: { width: number; height: number }): Promise<Window> };
  }
}

const SIZE = { width: 400, height: 281 };
/** About 30 pictures a second are plenty for a small window. */
const FRAME_MS = 30;

interface MiniWindowOptions {
  game: Phaser.Game;
  focus: FocusTimer;
  music: MusicPlayer;
  tasks: Tasks;
  updateFocus: () => void;
}

/**
 * A small window that stays on top of all others, with the picture of the game, the time and
 * two buttons. Its button stays hidden in browsers that can't do this, and inside a frame.
 */
export function bindMiniWindow({ game, focus, music, tasks, updateFocus }: MiniWindowOptions): void {
  const open = byId('mini-open', HTMLButtonElement);
  const template = byId('mini-template', HTMLTemplateElement);
  const pictureInPicture = window.documentPictureInPicture;
  if (!pictureInPicture || window !== window.top) return;
  open.hidden = false;

  const fill = (mini: Window) => {
    const content = template.content.cloneNode(true) as DocumentFragment;
    const find = <T extends HTMLElement>(name: string) => content.querySelector<T>(`.mini-${name}`)!;
    const view = find<HTMLCanvasElement>('view');
    const time = find('time');
    const text = find('text');
    const toggle = find('toggle');
    const play = find('play');

    for (const style of document.querySelectorAll('link[rel="stylesheet"], style')) {
      mini.document.head.append(style.cloneNode(true));
    }
    mini.document.documentElement.lang = document.documentElement.lang;
    mini.document.title = document.title;
    mini.document.body.className = 'mini';
    mini.document.body.append(content);

    toggle.addEventListener('click', () => focus.toggle());
    play.addEventListener('click', () => music.toggle());

    const showText = () => {
      const { state } = focus;
      time.textContent = formatTime(state.remainingMs);
      text.textContent = (state.phase === 'focus' && state.running && tasks.current?.text) || phaseLabel(state);
      toggle.textContent = toggleLabel(state);
    };
    const context = view.getContext('2d')!;
    context.imageSmoothingEnabled = false;
    // Right after drawing, because WebGL clears its picture once it has been shown.
    const copy = () => {
      // The page may show only a part of the width.
      const w = (game.canvas.width * view.height) / game.canvas.height;
      context.clearRect(0, 0, view.width, view.height);
      context.drawImage(game.canvas, (view.width - w) / 2, 0, w, view.height);
    };
    game.events.on(Phaser.Core.Events.POST_RENDER, copy);

    // Browsers may stop or slow down a hidden tab. Then this window keeps the game and the
    // timer going. As long as the tab draws by itself, there is nothing to do here.
    const frame = () => {
      if (window.performance.now() - game.loop.lastTime >= FRAME_MS) game.loop.tick();
      mini.requestAnimationFrame(frame);
    };
    mini.requestAnimationFrame(frame);
    mini.setInterval(updateFocus, 250);

    const stop = [
      focus.subscribe(showText),
      tasks.subscribe(showText),
      music.subscribe((state) => showPlaying(play, state)),
      () => game.events.off(Phaser.Core.Events.POST_RENDER, copy),
    ];
    open.hidden = true;
    mini.addEventListener('pagehide', () => {
      for (const end of stop) end();
      open.hidden = false;
    });
  };

  open.addEventListener('click', () => {
    pictureInPicture.requestWindow(SIZE).then(fill, () => {
      // Refused by the browser: the game simply stays in its tab.
    });
  });
}
