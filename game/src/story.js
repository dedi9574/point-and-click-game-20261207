// Story, rooms, hotspots and puzzle logic for Wren & the Dark Lighthouse.
// The lamp has gone out on the darkest night of the year. Wren must find matches,
// an oil can, the shed key and a lens cloth, then clean, fill and light the lamp
// before the fishing boats come home. Miso the cat supervises.

export const ITEMS = {
  matches: {
    name: 'Box of Matches',
    examine: ['A box of long matches. "For the lamp, and only the lamp," Grandpa always says.'],
  },
  oilcan: {
    name: 'Oil Can',
    examine: ['The keeper\'s oil can, with a little gauge window in its side.'],
  },
  key: {
    name: 'Brass Key',
    examine: ['A heavy brass key. It smells faintly of dust and secrets.'],
  },
  cloth: {
    name: 'Lens Cloth',
    examine: ['A soft blue cloth, folded with great ceremony. For glass that must shine.'],
  },
};

export function newState() {
  return {
    room: 'cottage',
    flags: {},
    inventory: [],
    selected: null,
    catChats: 0,
    startedAt: Date.now(),
    clicks: 0,
    won: false,
  };
}

// Hotspot rectangles match the painting in art.js. walk = where Wren stands.
export const ROOMS = {
  cottage: {
    name: "Keeper's Cottage",
    hotspots: [
      { id: 'matches', label: 'Box of matches', rect: [196, 150, 88, 84], walk: [238, 596],
        visible: (st) => !st.flags.tookMatches },
      { id: 'fireplace', label: 'Fireplace', rect: [66, 330, 236, 208], walk: [196, 604] },
      { id: 'clock', label: 'Mantel clock', rect: [82, 148, 78, 82], walk: [150, 596] },
      { id: 'window', label: 'Window', rect: [416, 84, 208, 202], walk: [520, 596] },
      { id: 'rug', label: 'Woven rug', rect: [428, 540, 330, 96], walk: [560, 626] },
      { id: 'key', label: 'Brass key', rect: [508, 556, 84, 62], walk: [548, 624],
        visible: (st) => st.flags.rugMoved && !st.flags.tookKey },
      { id: 'teapot', label: 'Teapot & table', rect: [736, 330, 282, 150], walk: [866, 604] },
      { id: 'oilcan', label: 'Oil can', rect: [1036, 282, 92, 96], walk: [1078, 600],
        visible: (st) => !st.flags.tookOilcan },
      { id: 'shelf', label: 'Pantry shelf', rect: [1000, 210, 170, 176], walk: [1078, 600] },
      { id: 'cat', label: 'Miso the cat', rect: [612, 462, 116, 104], walk: [612, 600] },
      { id: 'door', label: 'Door to the garden', rect: [1172, 288, 104, 262], walk: [1196, 600] },
    ],
  },
  garden: {
    name: 'Cliff Garden',
    hotspots: [
      { id: 'cottageDoor', label: 'Cottage door', rect: [84, 408, 70, 148], walk: [150, 604] },
      { id: 'shed', label: 'Tool shed', rect: [246, 288, 248, 268], walk: [372, 606] },
      { id: 'barrel', label: 'Oil barrel', rect: [382, 452, 76, 108], walk: [420, 606],
        visible: (st) => st.flags.shedOpen },
      { id: 'cloth', label: 'Lens cloth', rect: [300, 462, 80, 84], walk: [340, 606],
        visible: (st) => st.flags.shedOpen && !st.flags.tookCloth },
      { id: 'well', label: 'Old well', rect: [566, 340, 186, 220], walk: [658, 612] },
      { id: 'signpost', label: 'Signpost', rect: [716, 404, 240, 152], walk: [830, 612] },
      { id: 'cat', label: 'Miso the cat', rect: [884, 424, 104, 96], walk: [900, 606] },
      { id: 'lighthouseDoor', label: 'Lighthouse door', rect: [1076, 428, 92, 132], walk: [1120, 606] },
      { id: 'boats', label: 'Fishing boats', rect: [560, 428, 300, 84], walk: [700, 612] },
    ],
  },
  lamp: {
    name: 'The Lamp Room',
    hotspots: [
      { id: 'lens', label: 'The great lens', rect: [452, 36, 376, 420], walk: [640, 612] },
      { id: 'reservoir', label: 'Oil reservoir', rect: [822, 402, 146, 140], walk: [894, 612] },
      { id: 'stairs', label: 'Stairs down', rect: [36, 430, 210, 218], walk: [180, 620] },
      { id: 'crank', label: 'Clockwork crank', rect: [306, 466, 96, 96], walk: [352, 612] },
      { id: 'logbook', label: "Keeper's logbook", rect: [1000, 436, 202, 84], walk: [1096, 612] },
      { id: 'cat', label: 'Miso the cat', rect: [918, 492, 112, 100], walk: [920, 612] },
    ],
  },
};

const W = (text) => ({ who: 'Wren', text });
const M = (text) => ({ who: 'Miso', text: `Mrrp. ${text}` });
const N = (text) => ({ who: '', text });

export function objective(st) {
  const f = st.flags;
  if (st.won) return 'The light is shining. The boats are coming home safe.';
  if (f.lampLit) return 'It\'s lit!';
  if (f.lensClean && f.lampOiled) return 'Clean lens, full reservoir. Now — a match.';
  if (f.lensClean) return 'The lens gleams. It still needs oil.';
  if (f.lampOiled) return 'Oil is in. The lens is still filmed with salt.';
  if (st.inventory.includes('cloth') && st.inventory.includes('matches'))
    return 'Up to the lamp room: clean, fill, and light.';
  if (f.shedOpen) return 'The shed is open. Take what the lamp needs.';
  if (st.inventory.includes('key')) return 'A brass key! Something in the garden is locked…';
  return 'Relight the lighthouse lamp before the boats come home.';
}

export function hintFor(st) {
  const f = st.flags;
  if (!f.tookMatches) return 'Grandpa keeps the long matches on the mantelpiece, by the clock.';
  if (!f.tookOilcan) return 'The oil can lives on the pantry shelf, next to the jam.';
  if (!f.rugMoved) return 'Miso keeps staring at the rug. Cats know where things hide.';
  if (!f.tookKey) return 'Something brass is glinting where the rug used to be.';
  if (!f.shedOpen) return 'The shed padlock looks exactly key-shaped. Select the key, then click the shed.';
  if (!f.tookCloth) return 'There is a folded blue cloth in the shed. The lens will want that.';
  if (!f.oilFull && !f.lampOiled) return 'Select the oil can, then click the barrel in the shed to fill it.';
  if (!f.lensClean) return 'Select the lens cloth, then click the great lens in the lamp room.';
  if (!f.lampOiled) return 'Select the full oil can, then click the reservoir beside the lens.';
  if (!f.lampLit) return 'Select the matches, then click the lens. Mind your eyebrows.';
  return 'Just watch it shine.';
}

const CAT_LINES = [
  [M('The lamp went out. The boats will be looking for it.'), W('I know, Miso. That\'s why I\'m awake and you\'re… also awake. Supervising.')],
  [M('Grandpa snores. The night is ours.'), W('Then we\'d better fix this before he wakes up and makes tea about it.')],
  [M('I hid nothing under the rug. Nothing at all.'), W('…That is exactly what someone who hid something under a rug would say.')],
  [M('Salt on glass. Oil in cans. Fire in boxes.'), W('Clean, fill, light. You make it sound easy, supervisor.')],
];

function catTalk(st, api) {
  api.sfx('meow');
  if (st.won || st.flags.lampLit) {
    api.say([M('We did that.'), W('We did. Best supervisor on the whole coast.')]);
    return;
  }
  const lines = CAT_LINES[Math.min(st.catChats, CAT_LINES.length - 1)];
  st.catChats++;
  api.say(lines);
}

// Wrong-item combinations get a gentle joke instead of silence.
function wrongItem(st, item, api) {
  const jokes = {
    matches: 'I am not setting that on fire. Grandpa has rules, and most of them are about fire.',
    oilcan: 'Pouring oil on that would help exactly nobody.',
    key: 'The key doesn\'t fit that. It barely fits my pocket.',
    cloth: 'I could polish it. It would still not be a lamp.',
  };
  api.sfx('denied');
  api.say([W(jokes[item] || 'That doesn\'t seem right.')]);
}

export function interact(st, id, mode, api) {
  const f = st.flags;
  const item = st.selected;
  const look = mode === 'look';

  // --- item-on-hotspot combinations first ---------------------------------
  if (item && !look) {
    if (item === 'key' && id === 'shed' && !f.shedOpen) {
      f.shedOpen = true;
      api.sfx('unlock');
      api.deselect();
      api.say([
        N('The brass key turns with a deep, satisfied clunk.'),
        W('Ha! Grandpa\'s "emergency supplies". A lens cloth, and the oil barrel.'),
        M('I supervised the unlocking.'),
      ]);
      return;
    }
    if (item === 'oilcan' && id === 'barrel') {
      if (f.oilFull) { api.say([W('The can is already full to the brim. Any more and I\'ll be wearing it.')]); return; }
      f.oilFull = true;
      api.sfx('pour');
      api.deselect();
      api.say([N('Glug… glug… glug. The little gauge window fills with amber.'), W('Full. Careful now, Wren. No tripping over cats.')]);
      return;
    }
    if (item === 'cloth' && id === 'lens') {
      if (f.lensClean) { api.say([W('It already gleams. I can see my own worried face in it.')]); return; }
      f.lensClean = true;
      api.sfx('pickup');
      api.deselect();
      api.say([
        N('Round and round, ring by ring, the salt film melts away.'),
        W('There you are. A hundred glass eyes, all open.'),
      ]);
      return;
    }
    if (item === 'oilcan' && id === 'reservoir') {
      if (f.lampOiled) { api.say([W('The reservoir is full. The gauge says so, smugly.')]); return; }
      if (!f.oilFull) {
        api.sfx('denied');
        api.say([W('The can is empty — listen. *tink tink*. The barrel in the shed will fix that.')]);
        return;
      }
      f.oilFull = false;
      f.lampOiled = true;
      api.sfx('pour');
      api.deselect();
      api.say([N('Amber oil threads down into the reservoir until the gauge stands tall.'), W('Fed and ready. Now it just needs a spark.')]);
      return;
    }
    if (item === 'matches' && id === 'lens') {
      if (!f.lensClean) {
        api.sfx('denied');
        api.say([W('Not yet. A flame behind all that salt grime would shine about as far as my socks.'), M('Clean first. Then fire.')]);
        return;
      }
      if (!f.lampOiled) {
        api.sfx('strike');
        api.say([N('The match flares… and the dry wick only sighs a thread of smoke.'), W('No oil, no light. Right. Reservoir first.')]);
        return;
      }
      f.lampLit = true;
      api.sfx('strike');
      api.deselect();
      api.say([
        N('The match kisses the wick. For one heartbeat, nothing—'),
        N('—then the great lens blooms with light, and the whole night steps back.'),
        W('YES! Shine, you beautiful old thing. Shine all the way home.'),
        M('We did that.'),
      ], () => api.win());
      return;
    }
    if (item === 'matches' && id === 'fireplace') {
      api.say([W('The fire is already lit, and the lamp is the one that matters tonight.')]);
      return;
    }
    wrongItem(st, item, api);
    return;
  }

  // --- plain clicks and looks ---------------------------------------------
  switch (id) {
    case 'matches':
      if (look) { api.say([W('Long matches, for lighting the lamp without singeing my eyebrows. Usually.')]); return; }
      f.tookMatches = true; api.give('matches'); api.sfx('pickup');
      api.say([W('Matches. One step closer to not being in trouble.')]);
      return;
    case 'oilcan':
      if (look) { api.say([W('The keeper\'s oil can. Empty, by the sound of it.')]); return; }
      f.tookOilcan = true; api.give('oilcan'); api.sfx('pickup');
      api.say([W('The oil can. Light as a promise — it needs filling from the shed barrel.')]);
      return;
    case 'key':
      if (look) { api.say([W('A brass key was hiding under the rug. Grandpa, you old fox.')]); return; }
      f.tookKey = true; api.give('key'); api.sfx('pickup');
      api.say([W('Got it! Heavy, brass, and absolutely shed-shaped.')]);
      return;
    case 'cloth':
      if (look) { api.say([W('The lens cloth, folded like a flag. Grandpa irons it. I have seen him.')]); return; }
      f.tookCloth = true; api.give('cloth'); api.sfx('pickup');
      api.say([W('The lens cloth. Soft enough to polish moonlight.')]);
      return;
    case 'rug':
      if (!f.rugMoved) {
        f.rugMoved = true; api.sfx('blip');
        api.say([
          N('Wren drags the heavy rug aside. Dust motes dance in the firelight.'),
          W('Well well. What have we here, Miso?'),
          M('I know nothing. I am a cat.'),
        ]);
      } else api.say([W('The rug can stay there. It has seen things tonight.')]);
      return;
    case 'fireplace':
      api.say([W('Warm toes, warm heart. Shame the lamp can\'t borrow a little of this.')]);
      return;
    case 'clock':
      api.say([W('Nearly midnight. The boats come in with the tide, lamp or no lamp.')]);
      return;
    case 'window':
      api.say([W('Black sea, bright stars, and not one beam of light. That\'s the problem, right there.')]);
      return;
    case 'teapot':
      api.say([W('Tea first? No. Lamp first, tea after. …Grandpa would be so proud. And so thirsty.')]);
      return;
    case 'shelf':
      api.say([W('Jam, pickles, lamp oil supplies, and a jar labelled "DO NOT" in Grandpa\'s handwriting.')]);
      return;
    case 'cat':
      catTalk(st, api);
      return;
    case 'door':
      api.goto('garden', 180);
      return;
    case 'cottageDoor':
      api.goto('cottage', 1120);
      return;
    case 'shed':
      if (!f.shedOpen) {
        api.sfx('denied');
        api.say([W('Locked. The padlock is new, the shed is ancient, and the key is… somewhere a cat would know about.')]);
      } else api.say([W('Grandpa\'s emergency supplies: oil barrel, lens cloth, and three kinds of rope.')]);
      return;
    case 'barrel':
      api.say([W(f.oilFull || f.lampOiled
        ? 'The barrel gurgles, content. So does the can.'
        : 'A whole barrel of lamp oil. I just need to select the can and use it here.')]);
      return;
    case 'well':
      api.say([W('The well water is black glass tonight. It reflects the stars and keeps its secrets.')]);
      return;
    case 'signpost':
      api.say([W('"Lighthouse →" and "← Cottage". Grandpa carved it himself. The arrow to the lighthouse is bigger. Priorities.')]);
      return;
    case 'boats':
      api.say([
        N('Three little lanterns bob on the dark water, waiting.'),
        W('Hold on, everyone. Your light is coming back.'),
      ]);
      return;
    case 'lighthouseDoor':
      api.goto('lamp', 300);
      return;
    case 'lens':
      if (f.lampLit) api.say([W('Look at it go. Every ring awake, sweeping the sea clean of dark.')]);
      else if (!f.lensClean) api.say([W('The great lens, filmed white with salt. It needs the cloth before it needs the flame.')]);
      else if (!f.lampOiled) api.say([W('Clean as spring water. Now the reservoir wants oil, and then a match.')]);
      else api.say([W('Clean, fed, and waiting. One match, Wren. You\'ve got this.')]);
      return;
    case 'reservoir':
      api.say([W(f.lampOiled
        ? 'Full of amber oil. The gauge stands tall and proud.'
        : 'The reservoir is dry as a biscuit. It drinks from the oil can — a full one.')]);
      return;
    case 'stairs':
      api.goto('garden', 1080);
      return;
    case 'crank':
      api.say([W('The clockwork that turns the lens. It ticks even in the dark, patient as anything.')]);
      return;
    case 'logbook':
      api.say([
        N('"Wind NE. Sea calm. Lamp lit at dusk. Wren on watch — she\'ll do." — Grandpa'),
        W('…She\'ll do. Right. Back to work, then.'),
      ]);
      return;
    default:
      api.say([W('Hmm.')]);
  }
}

export const INTRO = [
  N('The darkest night of the year. Grandpa is asleep, the tide is turning—'),
  N('—and the lighthouse lamp has just gone out.'),
  W('Okay, Wren. No panicking. Matches, oil, a clean lens, one brave little flame.'),
  M('I will supervise.'),
];
