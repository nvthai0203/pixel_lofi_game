import type { GiftId } from '../pets/giftKinds';
import type { Picture } from './fish';
import type { PixelMap } from './sprites';

/** a: main colour, b: light, c: dark, d: something else. */
const gift = (map: PixelMap, a: string, b: string, c: string, d = a): Picture => ({
  map,
  colors: { o: '#2b1d33', a, b, c, d },
});

/** What the cats bring. All of them stand on the last row. */
export const GIFT_PICTURES: Record<GiftId, Picture> = {
  button: gift(
    ['..ooooo..', '.obbbaao.', 'obaaaaaco', 'obaoaoaco', 'obaaaaaco', 'oaaoaoaco', 'oaaaaaaco', '.oaaacco.', '..ooooo..'],
    '#5fb0a8', '#a8e0d4', '#3a7a80',
  ),
  sock: gift(
    ['..oooooo.', '..obbbbo.', '..occcco.', '..oaaaao.', '..occcco.', '.ooaaaao.', 'odaaaaao.', 'oddaaaoo.', '.ooooo...'],
    '#f4ead8', '#ffffff', '#d8686a', '#d8686a',
  ),
  pencil: gift(
    ['........oo.', '.......oddo', '......ocdo.', '.....oaco..', '....oaao...', '...obao....', '..obbo.....', '.obbo......', '.oco.......', 'oo.........'],
    '#f2b23e', '#f7dcae', '#9aa3c0', '#ee8a92',
  ),
  bow: gift(
    ['.oo.....oo.', 'obaoo.ooabo', 'obaaaoaaabo', 'oaaccdccaao', 'ocaaodoaaco', '.ooocooooo.', '..oao.oao..', '..oo...oo..'],
    '#e0524e', '#ff9a8c', '#a83440', '#ffcf6a',
  ),
  toyMouse: gift(
    ['.oo........', 'obbo.ooo...', 'obaooaaaoo.', '.oaaaaaaaao', 'ooaaaaaaaao', 'doacaaaaaao', '.ooooooooco', '.........oc', '........cc.'],
    '#a9a6c4', '#f0b4b8', '#5c567c', '#ee8a92',
  ),
  key: gift(
    ['.oooo......', 'oabbao.....', 'oao.oaooooo', 'obo.obaaaao', 'oao.oaocooo', 'ocaaco.oo..', '.oooo......'],
    '#d8a24a', '#ffe08a', '#96662e',
  ),
  feather: gift(
    ['.......ooo.', '.....oobbo.', '....obbbao.', '...obbaaao.', '..obbaaao..', '..obaaco...', '.oaacoo....', '.oaoo......', 'oco........', 'oo.........'],
    '#7fa8dc', '#d4e6fb', '#4f6ea8',
  ),
  driedFish: gift(
    ['....oooo....', '.oooaacaoo.o', 'oaadacacaaoo', 'oabbbacacaao', '.oobbbbbaooo', '...ooooo..oo'],
    '#c98f5a', '#f0cf9a', '#8c5836', '#2b1d33',
  ),
  ticket: gift(
    ['oooooooooooo', 'obbbbbbcbbbo', 'obaaaabbbabo', '.obbbbbcbbo.', 'obaaabbbbabo', 'obbbbbbcbbbo', 'oooooooooooo'],
    '#7a8fc4', '#f7e6c4', '#b08a6a',
  ),
  shell: gift(
    ['....ooo....', '...obbao...', '..obacao...', '..oacaaoo..', '.obaacaaao.', '.obbaacaaco', 'obddbaacaco', 'oadddoaaaco', '.oooooooooo'],
    '#eeb48c', '#ffe6cc', '#b8704e', '#f49aa0',
  ),
  cap: gift(
    ['..oooooo..', '.obbaaaao.', 'obaaddaaco', 'oaadaadaao', 'ocaaaaaaco', 'oooaooaooo', '.o.oo.oo..'],
    '#d8504c', '#ff9a8c', '#9c3440', '#fff4e0',
  ),
  bell: gift(
    ['...ddd...', '..ddodd..', '..ooooo..', '.obbaaco.', 'obbaaaaco', 'obaaaaaco', 'occcoccco', 'oaacocaco', '.ooocooo.', '...ooo...'],
    '#f2b84a', '#fff0b0', '#b07a30', '#d8504c',
  ),
  blossom: gift(
    ['.ob....ob..', 'obdb..obdb.', '.obo...obo.', '..co.co.c..', '..cocc..c..', '.b.cc..c...', 'bdbcc.c....', '.b.cco.....', '...cc......', '..cc.......'],
    '#f49ab4', '#ffc4d4', '#7d5148', '#ffe27a',
  ),
  cicada: gift(
    ['..o...o..', '...ooo...', '.oobaboo.', 'o.oaaao.o', '.ooacaoo.', 'o.obaao.o', '..oacao..', '.ooaaaoo.', 'o..oco..o', '....o....'],
    '#c98f4a', '#f4d08a', '#8c5836',
  ),
  leaf: gift(
    ['.....o.....', '..o.oao.o..', '.oaoabaoao.', '.oaaabaaao.', 'oaaabcbaaao', '.oaaacaaao.', 'oaabacabaao', '.ooaacaaoo.', '...oocoo...', '.....c.....', '.....c.....'],
    '#dc5a3c', '#ffa05a', '#96382e',
  ),
  pinecone: gift(
    ['...ooo...', '..obaao..', '.obcacao.', '.oacacao.', 'obacacaao', 'oacacacao', 'obacacaao', '.oacacao.', '..oaaao..', '...ooo...'],
    '#a8713f', '#d8a468', '#6a4030',
  ),
  envelope: gift(
    ['ooooooooo', 'oabbbbbao', 'oaabbbaao', 'oaaabaaao', 'oaaddaaao', 'oaaddaaao', 'oaaaaaaao', 'oadddddao', 'occccccco', 'ooooooooo'],
    '#dc3c3c', '#ff7a62', '#a02834', '#ffd35a',
  ),
  bauble: gift(
    ['...ddd...', '...odo...', '..ooooo..', '.obbaaco.', 'obbaaaaco', 'obdadadco', 'oadadaaco', '.oaaacco.', '..ooooo..'],
    '#5a9ad8', '#c4e6ff', '#386aa4', '#ffe08a',
  ),
};
