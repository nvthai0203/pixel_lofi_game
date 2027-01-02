import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { fitView } from '../world/geometry';

export interface StageView {
  /** Shows the whole width of the picture for one frame, and calls `look` right after it was drawn. */
  wholeFrame(look: () => void): Promise<void>;
}

/** Makes the picture as large as the stage allows, and narrower where that helps. */
export function bindStageView(game: Phaser.Game, stage: HTMLElement): StageView {
  let box = { w: stage.clientWidth, h: stage.clientHeight };
  const fit = () => {
    const { width, zoom } = fitView(box, { w: GAME_WIDTH, h: GAME_HEIGHT }, window.devicePixelRatio);
    if (game.scale.width !== width) game.scale.resize(width, GAME_HEIGHT);
    game.scale.setZoom(zoom);
  };
  game.events.once(Phaser.Core.Events.READY, () => {
    new ResizeObserver(([entry]) => {
      // Without the padding, which is for the buttons around the picture.
      const { width, height } = entry!.contentRect;
      box = { w: width, h: height };
      fit();
    }).observe(stage);
  });

  return {
    wholeFrame: (look) =>
      new Promise((done) => {
        if (game.scale.width !== GAME_WIDTH) game.scale.resize(GAME_WIDTH, GAME_HEIGHT);
        // Right after drawing, because WebGL clears its picture once it has been shown.
        game.events.once(Phaser.Core.Events.POST_RENDER, () => {
          look();
          fit();
          done();
        });
      }),
  };
}
