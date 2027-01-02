import '@fontsource/vt323/latin.css';
import '@fontsource/vt323/vietnamese.css';
import './ui/style.css';
import Phaser from 'phaser';
import { MusicPlayer } from './audio/MusicPlayer';
import { bindMusicStorage } from './audio/musicStorage';
import { TRACKS } from './audio/tracks';
import { REPLACED_KEY } from './backup/backup';
import { GAME_HEIGHT, GAME_WIDTH } from './config';
import { Decor } from './decor/Decor';
import { bindDecorStorage, DECOR_KEY } from './decor/decorStorage';
import { Diary } from './diary/Diary';
import { bindDiaryStorage, DIARY_KEY } from './diary/diaryStorage';
import { bindChime } from './focus/chime';
import { bindFocusStorage } from './focus/focusStorage';
import { FocusTimer } from './focus/FocusTimer';
import { Fishing } from './fishing/Fishing';
import { bindFishingStorage, FISHING_KEY } from './fishing/fishingStorage';
import { Garden } from './garden/Garden';
import { bindGardenStorage, GARDEN_KEY } from './garden/gardenStorage';
import { bindCatStorage, CATS_KEY } from './pets/catStorage';
import { CatGifts } from './pets/CatGifts';
import { Cats } from './pets/Cats';
import { bindGiftStorage, GIFTS_KEY } from './pets/giftStorage';
import { Outfit } from './outfit/Outfit';
import { bindOutfitStorage, OUTFIT_KEY } from './outfit/outfitStorage';
import { BookshopScene } from './scenes/BookshopScene';
import { BootScene } from './scenes/BootScene';
import { CafeScene } from './scenes/CafeScene';
import { OfficeScene } from './scenes/OfficeScene';
import { PhoScene } from './scenes/PhoScene';
import { MarketScene } from './scenes/MarketScene';
import { RoofScene } from './scenes/RoofScene';
import { RoomScene } from './scenes/RoomScene';
import { StreetScene } from './scenes/StreetScene';
import { TrainScene } from './scenes/TrainScene';
import { workOffline } from './offline/register';
import { watchForUpdate } from './offline/update';
import { Scenery } from './scenery/Scenery';
import { bindSceneryStorage, SCENERY_KEY } from './scenery/sceneryStorage';
import type { PlaceKey, SceneOptions } from './scenes/WalkScene';
import { Wallet } from './shop/Wallet';
import { bindWalletStorage, WALLET_KEY } from './shop/walletStorage';
import { Mailbox } from './mail/Mailbox';
import { bindMailStorage, MAIL_KEY } from './mail/mailStorage';
import { Neighbours } from './neighbours/Neighbours';
import { currentMoment } from './neighbours/moment';
import { bindNeighbourStorage, NEIGHBOURS_KEY } from './neighbours/neighbourStorage';
import { NEIGHBOURS, type NeighbourId } from './neighbours/people';
import { Radio } from './radio/Radio';
import { Stargazing } from './stars/Stargazing';
import { bindStarStorage, STARS_KEY } from './stars/starStorage';
import { Tapes } from './tapes/Tapes';
import { bindTapeStorage, TAPES_KEY } from './tapes/tapeStorage';
import { Tasks } from './tasks/Tasks';
import { bindTaskStorage, TASKS_KEY } from './tasks/taskStorage';
import { bindBackupButtons } from './ui/backupButtons';
import { bindDecorPanel } from './ui/decorPanel';
import { bindDiaryPanel } from './ui/diaryPanel';
import { byId } from './ui/dom';
import { bindFishPanel } from './ui/fishPanel';
import { bindGiftsPanel } from './ui/giftsPanel';
import { bindTapesPanel } from './ui/tapesPanel';
import { bindFocusBar } from './ui/focusBar';
import { bindGardenPanel } from './ui/gardenPanel';
import { bindMailPanel } from './ui/mailPanel';
import { bindNeighboursPanel } from './ui/neighboursPanel';
import { bindNotice } from './ui/notice';
import { bindOutfitPanel } from './ui/outfitPanel';
import { bindPhotoButtons } from './ui/photoButtons';
import { bindPlayerBar } from './ui/playerBar';
import { bindMiniWindow } from './ui/miniWindow';
import { bindRadio } from './ui/radioBox';
import { bindSceneryPicker } from './ui/sceneryPicker';
import { bindCoins, bindShopPanel } from './ui/shopPanel';
import { bindSpeech } from './ui/speech';
import { bindStageView } from './ui/stageView';
import { bindStarsPanel } from './ui/starsPanel';
import { bindStatsPanel } from './ui/statsPanel';
import { bindStick } from './ui/stick';
import { bindTasksPanel } from './ui/tasksPanel';

const stage = byId('stage', HTMLElement);
const prompt = byId('prompt', HTMLButtonElement);

let isOver = false;
const storage = () => {
  // This page still has the old data in memory.
  if (isOver) throw new Error('Everything was replaced');
  return window.localStorage;
};
/** After everything was replaced by a backup, here or in another tab. */
const startAgain = () => {
  isOver = true;
  location.reload();
};
const tapes = new Tapes();
const tapeStorage = bindTapeStorage(tapes, storage);
const music = new MusicPlayer();
tapes.subscribe(({ found }) => music.setLibrary([...TRACKS, ...found.map(({ track }) => track)]));
bindMusicStorage(music, storage);
bindPlayerBar(music);

const focus = new FocusTimer();
bindFocusBar(focus);
// Nobody gets up in the middle of a session.
focus.subscribe(({ phase, running }) => (byId('stick', HTMLDivElement).hidden = phase === 'focus' && running));

const focusStorage = bindFocusStorage(focus, storage);
const decor = new Decor();
const decorStorage = bindDecorStorage(decor, storage);
focus.subscribe(({ completed }) => decor.setCompleted(completed));
focus.subscribe(({ completed }) => tapes.setCompleted(completed));
const wallet = new Wallet();
const walletStorage = bindWalletStorage(wallet, storage);
focus.subscribe((state) => wallet.setSessions(state));
const outfit = new Outfit(wallet);
const outfitStorage = bindOutfitStorage(outfit, storage);
const tasks = new Tasks();
const taskStorage = bindTaskStorage(tasks, storage);
const diary = new Diary();
const diaryStorage = bindDiaryStorage(diary, storage);
tasks.subscribe(({ list }) => diary.followTasks(list));
const cats = new Cats(wallet);
const catStorage = bindCatStorage(cats, storage);
const gifts = new CatGifts(wallet);
const giftStorage = bindGiftStorage(gifts, storage);
const fishing = new Fishing(wallet);
const fishingStorage = bindFishingStorage(fishing, storage);
focus.subscribe(({ completed }) => fishing.setCompleted(completed));
const garden = new Garden(wallet);
const gardenStorage = bindGardenStorage(garden, storage);
focus.subscribe(({ completed }) => garden.setCompleted(completed));
const stars = new Stargazing(wallet);
const starStorage = bindStarStorage(stars, storage);
const neighbours = new Neighbours(wallet);
const neighbourStorage = bindNeighbourStorage(neighbours, storage);
focus.subscribe(({ completed }) => neighbours.setCompleted(completed));
const mailbox = new Mailbox(wallet);
const mailStorage = bindMailStorage(mailbox, storage);
wallet.subscribe(({ owned }) => decor.setOwned(owned));
const scenery = new Scenery(() => music.state.rain > 0);
const sceneryStorage = bindSceneryStorage(scenery, storage);
bindDecorPanel(decor);
bindSceneryPicker(scenery);
bindStatsPanel(focus);
bindDiaryPanel(diary, focus);
bindFishPanel(fishing);
bindGiftsPanel(gifts);
bindTapesPanel(tapes, music);
bindGardenPanel(garden);
bindStarsPanel(stars);
bindNeighboursPanel(neighbours);
bindBackupButtons(storage, startAgain);
const notify = bindNotice();

const updateFocus = () => {
  if (isOver) return;
  focusStorage.sync();
  focus.tick();
  tasks.setCompleted(focus.state.completed);
  tasks.tidy();
};
// First catch up with what ended while the page was closed, so that it does not ring now.
updateFocus();
bindCoins(wallet);
const chime = bindChime(focus, music);
const radio = new Radio(music, () => ({
  ...currentMoment({ focus, scenery, wallet, cats }),
  focusing: focus.state.phase === 'focus' && focus.state.running,
  met: NEIGHBOURS.map(({ id }) => id).filter((id) => neighbours.told(id) > 0),
}));
bindRadio(radio, music);
let lastFocus = focus.state;
focus.subscribe((state) => {
  radio.follow(lastFocus, state);
  lastFocus = state;
});
let isDark = scenery.look.blackout;
setInterval(() => {
  if (scenery.look.blackout === isDark) return;
  isDark = !isDark;
  radio.tellPower(isDark);
}, 500);
for (const type of ['pointerup', 'touchend', 'keydown']) {
  window.addEventListener(
    type,
    () => {
      if (music.unlocked) return;
      // The rain may be on from the last visit, or from dragging its slider by touch, which
      // only counts as a tap once the finger is lifted.
      if (music.state.rain > 0) music.unlock();
      chime.rebook();
    },
    { capture: true },
  );
}
const told = (id: NeighbourId) => neighbours.told(id);
/** Letters and gifts the player knows about. The tapes remember it themselves. */
let announced = 0;
let announcedGift = false;
const updateNews = () => {
  if (isOver) return;
  mailbox.deliver(new Date(), () => ({ moment: currentMoment({ focus, scenery, wallet, cats }), told }));
  gifts.deliver(new Date(), scenery.look);
  // The news can wait until the end of the session.
  if (focus.state.phase === 'focus' && focus.state.running) return;
  // One after the other, so that both can be read.
  if (mailbox.waiting > announced) {
    notify('Có thư mới trong hòm thư trước nhà!');
  } else if (gifts.waiting && !announcedGift) {
    notify('Mèo vừa tha quà về, để gần cửa phòng.');
    announcedGift = true;
  } else {
    const tape = tapes.tell();
    if (tape) notify(`Ai đó để quên một cuộn băng cassette ở ${tape.where}.`);
  }
  if (!gifts.waiting) announcedGift = false;
  announced = mailbox.waiting;
};
updateNews();
setInterval(updateNews, 5000);
document.addEventListener('visibilitychange', updateNews);
// Outside Phaser, which stops while the tab is hidden.
setInterval(updateFocus, 250);
document.addEventListener('visibilitychange', updateFocus);
// Only fires for changes made by other tabs. The key is null when everything was cleared.
window.addEventListener('storage', ({ key, newValue }) => {
  if (key === REPLACED_KEY && newValue !== null) startAgain();
  if (isOver || key === REPLACED_KEY) return;
  // Before counting sessions: the other tab may have counted them already.
  if (key === TASKS_KEY || key === null) taskStorage.reload();
  updateFocus();
  if (key === DECOR_KEY || key === null) decorStorage.reload();
  if (key === WALLET_KEY || key === null) walletStorage.reload();
  if (key === OUTFIT_KEY || key === null) outfitStorage.reload();
  if (key === DIARY_KEY || key === null) diaryStorage.reload();
  if (key === CATS_KEY || key === null) catStorage.reload();
  if (key === GIFTS_KEY || key === null) giftStorage.reload();
  if (key === TAPES_KEY || key === null) tapeStorage.reload();
  if (key === FISHING_KEY || key === null) fishingStorage.reload();
  if (key === GARDEN_KEY || key === null) gardenStorage.reload();
  if (key === STARS_KEY || key === null) starStorage.reload();
  if (key === NEIGHBOURS_KEY || key === null) neighbourStorage.reload();
  if (key === MAIL_KEY || key === null) mailStorage.reload();
  if (key === SCENERY_KEY || key === null) sceneryStorage.reload();
});

const sceneOptions: SceneOptions = {
  music,
  focus,
  decor,
  diary,
  wallet,
  cats,
  gifts,
  fishing,
  tapes,
  garden,
  stars,
  neighbours,
  mailbox,
  scenery,
  steering: bindStick(),
  openShop: bindShopPanel(wallet, (id) => diary.note(`decor:${id}`)),
  openMail: bindMailPanel(mailbox, () => diary.note('wrote')),
  openTasks: bindTasksPanel(tasks),
  openOutfit: bindOutfitPanel(outfit, wallet),
  notify,
  say: bindSpeech(() => currentPlace()?.interact()),
  onPromptChange(label) {
    prompt.hidden = label === null;
    if (label === null) return;
    const key = document.createElement('kbd');
    key.textContent = 'E';
    prompt.replaceChildren(key, label);
  },
};
const places = [RoomScene, RoofScene, StreetScene, MarketScene, CafeScene, BookshopScene, PhoScene, OfficeScene, TrainScene].map(
  (Place) => new Place(sceneOptions),
);
const currentPlace = () => places.find((place) => place.scene.isActive());
/** Writes down where the player is and what it is like there, as long as somebody is looking. */
setInterval(() => {
  const place = currentPlace();
  if (isOver || document.hidden || !place) return;
  const { raining, snowing, blackout } = scenery.look;
  diary.note(`at:${place.scene.key as PlaceKey}`);
  if (raining) diary.note('sky:rain');
  if (snowing) diary.note('sky:snow');
  if (blackout) diary.note('sky:dark');
}, 1000);
let pressedAt = -Infinity;
prompt.addEventListener('pointerup', ({ isPrimary, timeStamp }) => {
  // While the other thumb holds the stick, browsers may not count this as a click.
  if (isPrimary) return;
  pressedAt = timeStamp;
  currentPlace()?.interact();
});
prompt.addEventListener('click', ({ timeStamp }) => {
  if (timeStamp - pressedAt > 500) currentPlace()?.interact();
});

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
  scene: [new BootScene(outfit), ...places],
});

const view = bindStageView(game, stage);
bindPhotoButtons(game, view, () => currentPlace()?.playerOnScreen ?? GAME_WIDTH / 2);
bindMiniWindow({ game, focus, music, tasks, updateFocus });
workOffline();

const update = byId('update', HTMLButtonElement);
update.addEventListener('click', () => location.reload());
watchForUpdate(() => (update.hidden = false));
