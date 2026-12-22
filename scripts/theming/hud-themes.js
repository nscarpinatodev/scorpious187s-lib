/**
 * Color schemes matching the devices and looks of Scorpious187's HUD UI
 * (scorpious187s-scifi-character-hud).
 *
 * Each row below is one HUD palette: the --sfh-* colors the HUD gives that
 * device or look (styles/device.css and styles/looks.css there), with its
 * see-through panels and lines flattened to solid colors. toTheme() derives the
 * full set of --s187-* variables from it. To match a new HUD look, add a row
 * whose id is the HUD's own id for it; to follow a changed one, update its
 * colors. A "-dark" row is that look with the HUD's dark interface setting on.
 *
 * They are ordinary family themes, so they can be chosen without the HUD. Its
 * typefaces load with it, so without it the headings and text use the next font
 * in each stack. With the HUD active, hud-follow.js picks the scheme of the
 * device the player is wearing.
 *
 * Optional fields cover what the HUD has no color for. avail, good, done and
 * fail set the quest status colors where the palette's own would be too alike to
 * tell apart; header sets the title bar.
 */

const FONT = {
  rajdhani:  "Rajdhani, 'Arial Narrow', sans-serif",
  chakra:    "'Chakra Petch', 'Trebuchet MS', sans-serif",
  oxanium:   "Oxanium, 'Segoe UI', sans-serif",
  michroma:  "Michroma, Rajdhani, 'Segoe UI', sans-serif",
  audiowide: "Audiowide, 'Chakra Petch', 'Trebuchet MS', sans-serif",
  orbitron:  "Orbitron, Oxanium, 'Segoe UI', sans-serif",
  vt323:     "VT323, 'Courier New', monospace",
  monofonto: "Monofonto, 'Share Tech Mono', 'Courier New', monospace",
  alegreya:  "Alegreya, Georgia, serif",
  cinzel:    "Cinzel, 'Palatino Linotype', Georgia, serif",
  garamond:  "'EB Garamond', Georgia, serif",
  fell:      "'IM Fell English SC', 'EB Garamond', Georgia, serif",
};

const SCIFI = [
  {
    id: 'omni', label: 'Mass Effect Omni-tool', description: 'Orange hologram from a forearm tool', icon: 'fas fa-hand-sparkles', noteStyle: 'hologram',
    panel: '#080b11', cell: '#05080c', hover: '#302015', line: '#90521f', lineLight: '#3e2717',
    hot: '#ff9a3c', acc: '#5ec8ff', bright: '#fff0de', text: '#ffdcb8', dim: '#e0985a', bad: '#ff5a4a',
    heading: FONT.michroma, body: FONT.rajdhani, radius: '0px',
  },
  {
    id: 'wrist', label: 'Wrist Computer', description: 'Synthwave screen in pink, violet and cyan', icon: 'fas fa-laptop', noteStyle: 'datapad',
    panel: '#160930', cell: '#110726', hover: '#1b2d4f', line: '#27869b', lineLight: '#1d3b5b',
    hot: '#ff4fb4', acc: '#35ecf2', bright: '#ffffff', text: '#eadcff', dim: '#c79bff', bad: '#ff6b6b',
    heading: FONT.audiowide, body: FONT.chakra, radius: '10px',
  },
  {
    id: 'gdi', label: 'EVA: GDI', description: 'Green and gold command console', icon: 'fas fa-satellite-dish', noteStyle: 'datapad',
    panel: '#0a1009', cell: '#070b06', hover: '#183114', line: '#407335', lineLight: '#20381a',
    hot: '#6dff5a', acc: '#f2c230', bright: '#effde8', text: '#d6f2c9', dim: '#8fbf7c', bad: '#ff4a3a',
    avail: '#6fc0ff', done: '#f2c230',
    heading: FONT.oxanium, body: FONT.oxanium, radius: '0px',
  },
  {
    id: 'nod', label: 'EVA: Nod', description: 'Red and bone command console', icon: 'fas fa-crosshairs', noteStyle: 'datapad',
    panel: '#140707', cell: '#0d0404', hover: '#350e0d', line: '#8a221d', lineLight: '#431210',
    hot: '#ff3b30', acc: '#efe6d2', bright: '#fff3f0', text: '#f5d9d4', dim: '#c9847c', bad: '#ffd060',
    done: '#8fb8e8',
    heading: FONT.oxanium, body: FONT.oxanium, radius: '0px',
  },
  {
    id: 'tron', label: 'TRON: Identity Disc', description: 'Light lines on black', icon: 'fas fa-circle-notch', noteStyle: 'hologram',
    panel: '#020a10', cell: '#01070b', hover: '#112931', line: '#4ea6b7', lineLight: '#214853',
    hot: '#6fe9ff', acc: '#ff9d2e', bright: '#f0feff', text: '#c9f6ff', dim: '#74c8dc', bad: '#ff6a2a',
    heading: FONT.orbitron, body: FONT.oxanium, radius: '3px',
  },
  {
    id: 'holoprojector', label: 'Holoprojector', description: 'Flickering blue hologram', icon: 'fas fa-broadcast-tower', noteStyle: 'hologram',
    panel: '#081626', cell: '#07121f', hover: '#162f44', line: '#41789d', lineLight: '#1f3d56',
    hot: '#6fc8ff', acc: '#a8f0ff', bright: '#eaf8ff', text: '#bfe6ff', dim: '#6fa9d4', bad: '#ff8a7a',
    heading: FONT.orbitron, body: FONT.rajdhani, radius: '2px',
  },
  {
    id: 'datapad', label: 'Datapad', description: 'Amber readout on a dark screen', icon: 'fas fa-tablet-alt', noteStyle: 'datapad',
    panel: '#1e1a0c', cell: '#141108', hover: '#392c0b', line: '#835e07', lineLight: '#47350a',
    hot: '#ffb000', acc: '#ffe08a', bright: '#ffd27a', text: '#ffbe3a', dim: '#bd8a2c', bad: '#ff6a3a',
    avail: '#8fd0ff',
    heading: FONT.vt323, body: FONT.vt323, radius: '3px',
  },
  {
    id: 'gauntlet', label: 'Armored gauntlet', description: 'Gunmetal and silver with a red display', icon: 'fas fa-fist-raised', noteStyle: 'datapad',
    panel: '#1e2227', cell: '#16191d', hover: '#352528', line: '#747a81', lineLight: '#40454b',
    hot: '#ff3b2f', acc: '#c9d1da', bright: '#f6f8fa', text: '#dfe4ea', dim: '#8c96a2', bad: '#ffb02e',
    done: '#8fb8e8',
    heading: FONT.oxanium, body: FONT.oxanium, radius: '2px',
  },
  {
    id: 'comm', label: 'Comm unit', description: 'Teal light and orange signals', icon: 'fas fa-headset', noteStyle: 'hologram',
    panel: '#0a181e', cell: '#071116', hover: '#0f3236', line: '#1e7f7a', lineLight: '#124143',
    hot: '#ff8a2a', acc: '#2fd3c6', bright: '#effffd', text: '#c8f4ef', dim: '#6fb3ac', bad: '#ff5a4a',
    heading: FONT.michroma, body: FONT.chakra, radius: '0px',
  },
  {
    id: 'crystal', label: 'Crystal core', description: 'White ceramic and frosted glass', icon: 'fas fa-gem', noteStyle: 'hologram',
    panel: '#ecf4fa', cell: '#f9fcfe', hover: '#c8ecfa', line: '#81c5df', lineLight: '#c1e1ef',
    hot: '#005d7e', acc: '#4e3fd6', bright: '#0b2238', text: '#183650', dim: '#405a74', bad: '#a8231a',
    heading: FONT.michroma, body: FONT.rajdhani, radius: '4px',
  },
  {
    id: 'retro', label: 'Retro terminal', description: 'Old green-phosphor terminal', icon: 'fas fa-terminal', noteStyle: 'datapad',
    panel: '#020a03', cell: '#000201', hover: '#07230d', line: '#166c2b', lineLight: '#0a3113',
    hot: '#39ff6a', acc: '#9dffb4', bright: '#b8ffc8', text: '#39ff6a', dim: '#1fa844', bad: '#b8ffc8',
    avail: '#e8ff6a', done: '#7ad9f5', fail: '#ff7a5a',
    heading: FONT.vt323, body: FONT.vt323, radius: '0px',
  },
  {
    id: 'cyberdeck', label: 'Cyberdeck', description: 'Neon magenta and cyan', icon: 'fas fa-microchip', noteStyle: 'datapad',
    panel: '#100618', cell: '#0b0411', hover: '#310b33', line: '#9f1c8a', lineLight: '#490f46',
    hot: '#19f0ff', acc: '#ff2bd6', bright: '#ffffff', text: '#f6d8ff', dim: '#b07ac8', bad: '#ffe04a',
    done: '#8fb8e8',
    heading: FONT.audiowide, body: FONT.chakra, radius: '0px',
  },
  {
    id: 'lonestar', label: 'Pip-Boy Lonestar Edition', description: 'Pip-Boy green with an amber lamp', icon: 'fas fa-radiation', noteStyle: 'datapad',
    panel: '#08100a', cell: '#050b07', hover: '#0d2a16', line: '#1b7439', lineLight: '#10381d',
    hot: '#35ff7b', acc: '#ffb43c', bright: '#d8ffe2', text: '#9ff0b5', dim: '#4f9a64', bad: '#ff5f57',
    avail: '#7ad0ff',
    heading: FONT.rajdhani, body: FONT.monofonto, radius: '2px',
  },
  {
    id: 'highrise', label: 'High-rise', description: 'Brass and smoked glass at night', icon: 'fas fa-building', noteStyle: 'datapad',
    panel: '#090d18', cell: '#050810', hover: '#252320', line: '#846b3c', lineLight: '#3a3326',
    hot: '#f2c35a', acc: '#ff5a36', bright: '#fff6e0', text: '#efe6d2', dim: '#b9a77c', bad: '#ff5a36',
    avail: '#8fb8e8',
    heading: FONT.michroma, body: FONT.rajdhani, radius: '2px',
  },
];

const FANTASY = [
  {
    id: 'vambrace', label: 'Runic Vambrace', description: 'Spell-light runes on dark steel', icon: 'fas fa-hat-wizard', noteStyle: 'scroll-dark',
    panel: '#0d101a', cell: '#090b13', hover: '#1a2435', line: '#44648d', lineLight: '#233248',
    hot: '#7ab8ff', acc: '#b48cff', bright: '#f4f8ff', text: '#dfe6f2', dim: '#8e9bb8', bad: '#ff7a7a',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'reliquary', label: 'Reliquary', description: 'White gold and stained glass', icon: 'fas fa-cross', noteStyle: 'scroll-dark',
    panel: '#160e1e', cell: '#110b17', hover: '#2f2425', line: '#896c36', lineLight: '#443328',
    hot: '#e8c25a', acc: '#e0577f', bright: '#fff8e8', text: '#f2e8d6', dim: '#b8a68a', bad: '#ff7a7a',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'runeforge', label: 'Runeforge', description: 'Stone and brass lit by coals', icon: 'fas fa-hammer', noteStyle: 'scroll-dark',
    panel: '#282624', cell: '#1d1b19', hover: '#3e3226', line: '#8d6f3d', lineLight: '#51432e',
    hot: '#ff9a3c', acc: '#c4964a', bright: '#fff6ea', text: '#ece4d8', dim: '#a59a8a', bad: '#ff6a5a',
    avail: '#8fb8e8',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '2px',
  },
  {
    id: 'witchfire', label: 'Witchfire', description: 'Bone and green witch-fire', icon: 'fas fa-fire', noteStyle: 'scroll-dark',
    panel: '#0c0e0a', cell: '#080a06', hover: '#172614', line: '#757264', lineLight: '#36362e',
    hot: '#7dff6a', acc: '#d8d0b4', bright: '#fbf8ee', text: '#e8e4d4', dim: '#9a9a86', bad: '#ff6a5a',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'orb', label: 'Scrying Orb', description: 'Violet velvet, moons and stars', icon: 'fas fa-moon', noteStyle: 'scroll-dark',
    panel: '#180d2a', cell: '#0f081c', hover: '#2e2144', line: '#735f95', lineLight: '#3c2e55',
    hot: '#cdb0ff', acc: '#f0d27a', bright: '#fbf8ff', text: '#e9e2f6', dim: '#ab9dc8', bad: '#ff8a8a',
    avail: '#cdb0ff',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'astrolabe', label: 'Astrolabe', description: 'Star-reader\'s brass on the night sky', icon: 'fas fa-star', noteStyle: 'scroll-dark',
    panel: '#090e22', cell: '#050917', hover: '#25262d', line: '#796f56', lineLight: '#363537',
    hot: '#f0d27a', acc: '#9cc4ff', bright: '#fffaf0', text: '#e8e6dc', dim: '#a9afc4', bad: '#ff8a7a',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'cards', label: 'Fortune Cards', description: 'Black lacquer and amethyst', icon: 'fas fa-clone', noteStyle: 'scroll-dark',
    panel: '#0e0916', cell: '#08050d', hover: '#251b37', line: '#695196', lineLight: '#332649',
    hot: '#c3a2f2', acc: '#ece6f6', bright: '#ffffff', text: '#ece6f6', dim: '#a99cc0', bad: '#ff8a8a',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '4px',
  },
  {
    id: 'lantern', label: 'Lantern', description: 'Warm lantern light on flagstones', icon: 'fas fa-lightbulb', noteStyle: 'scroll-dark',
    panel: '#1a130b', cell: '#0f0b06', hover: '#352813', line: '#8d6b2b', lineLight: '#483618',
    hot: '#ffc24a', acc: '#8fd0c0', bright: '#fffaec', text: '#f6e6c4', dim: '#c4a878', bad: '#ff7a64',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '3px',
  },
  {
    id: 'shield', label: 'Raised Shield', description: 'Hide, oak boards and iron', icon: 'fas fa-shield-alt', noteStyle: 'scroll-dark',
    panel: '#24180d', cell: '#170f08', hover: '#3e2814', line: '#797878', lineLight: '#463e38',
    hot: '#ff9a4a', acc: '#d8dde3', bright: '#fff6e0', text: '#f0e2c4', dim: '#c8ae82', bad: '#ff7a64',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '2px',
  },
  {
    id: 'banner', label: 'War Banner', description: 'Red cloth printed in black', icon: 'fas fa-flag', noteStyle: 'scroll-dark',
    panel: '#100909', cell: '#090505', hover: '#2d1411', line: '#823327', lineLight: '#3e1a15',
    hot: '#ef6a52', acc: '#f0e4e0', bright: '#ffffff', text: '#f0e4e0', dim: '#b8a09a', bad: '#ffb02e',
    done: '#8fb8e8',
    heading: FONT.cinzel, body: FONT.alegreya, radius: '0px',
  },
  {
    id: 'journal', label: 'Adventurer\'s Journal', description: 'Leather-bound paper and red ink', icon: 'fas fa-book-open', noteStyle: 'scroll',
    panel: '#ecdfc0', cell: '#f5edd9', hover: '#e3cfb2', line: '#9e8d72', lineLight: '#cdbea1',
    hot: '#a3271c', acc: '#7a5c10', bright: '#1d150d', text: '#2b2118', dim: '#5e4c38', bad: '#b0281c',
    avail: '#2f5f9e',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'journal-dark', label: 'Adventurer\'s Journal (dark)', description: 'Dark leather with pale ink', icon: 'fas fa-book', noteStyle: 'scroll-dark',
    panel: '#241811', cell: '#332319', hover: '#4a3022', line: '#725d46', lineLight: '#433426',
    hot: '#e26a4f', acc: '#d9b44a', bright: '#fbf3df', text: '#ecdfc0', dim: '#b39a78', bad: '#ff7a64',
    avail: '#8fb8e8',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'grove', label: 'Grove', description: 'A druid\'s herbarium in leaf-green ink', icon: 'fas fa-leaf', noteStyle: 'scroll',
    panel: '#e9e4c6', cell: '#f3efdb', hover: '#d8dcb8', line: '#939877', lineLight: '#c6c6a6',
    hot: '#3f6b2a', acc: '#8a6a14', bright: '#141a0d', text: '#232a18', dim: '#4a5438', bad: '#b0281c',
    avail: '#2f5f9e',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'grove-dark', label: 'Grove (dark)', description: 'Dark green leather with pale ink', icon: 'fas fa-seedling', noteStyle: 'scroll-dark',
    panel: '#182011', cell: '#212d17', hover: '#2e4220', line: '#5b6747', lineLight: '#333d27',
    hot: '#8fc46a', acc: '#d9b44a', bright: '#f6f8e4', text: '#e6e8cc', dim: '#a3ad84', bad: '#ff7a64',
    avail: '#8fb8e8',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'chart', label: 'Chart Case', description: 'Navigator\'s atlas in sea-blue ink', icon: 'fas fa-map', noteStyle: 'scroll',
    panel: '#e8e4ce', cell: '#f1efdf', hover: '#d2dcd4', line: '#889293', lineLight: '#c2c3b6',
    hot: '#1f5670', acc: '#8a3a1c', bright: '#0c1a28', text: '#18283a', dim: '#3c4e62', bad: '#b0281c',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'chart-dark', label: 'Chart Case (dark)', description: 'Deep-water blue with pale ink', icon: 'fas fa-compass', noteStyle: 'scroll-dark',
    panel: '#111f2a', cell: '#182b39', hover: '#1f3a4c', line: '#475f6e', lineLight: '#273945',
    hot: '#8fc4dc', acc: '#e6b06a', bright: '#f2f6f4', text: '#dfe8e6', dim: '#9fb2bc', bad: '#ff7a64',
    avail: '#8fc4dc',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'logbook', label: 'Smuggler\'s Log', description: 'Black ink on sea-green pages', icon: 'fas fa-anchor', noteStyle: 'scroll',
    panel: '#469e92', cell: '#5bafa3', hover: '#5cb3a6', line: '#1e4b45', lineLight: '#367d73',
    hot: '#0b0b0b', acc: '#3a0a10', bright: '#000000', text: '#07110f', dim: '#0e2824', bad: '#4a0008',
    avail: '#0a2a6a', good: '#06400f', done: '#4a2a00', fail: '#5a0010', header: '#5cb3a6',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
  {
    id: 'logbook-dark', label: 'Smuggler\'s Log (dark)', description: 'Black oilskin with sea-green ink', icon: 'fas fa-skull-crossbones', noteStyle: 'scroll-dark',
    panel: '#0d1212', cell: '#131d1c', hover: '#16302c', line: '#2e5953', lineLight: '#1a2e2c',
    hot: '#5fc4b4', acc: '#e6c06a', bright: '#f0faf8', text: '#d8e8e4', dim: '#94b0aa', bad: '#ff7a64',
    avail: '#8fb8e8',
    heading: FONT.fell, body: FONT.garamond, radius: '2px',
  },
];

// ── Palette → theme ────────────────────────────────────────────────────────

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** `amount` (0–1) of color `b` mixed into color `a`. */
function mix(a, b, amount) {
  const [from, to] = [channels(a), channels(b)];
  return '#' + from
    .map((v, i) => Math.round(v + (to[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('');
}

/** WCAG relative luminance. */
function luminance(hex) {
  const [r, g, b] = channels(hex)
    .map(v => v / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Near-black or near-white, whichever reads better on `bg`. */
const inkOn = bg => (luminance(bg) > 0.179 ? '#0b0b0b' : '#ffffff');

function toTheme(p) {
  const isLight = luminance(p.panel) > 0.179;
  const good = p.good ?? (isLight ? '#2c6428' : '#6fd89a');
  const done = p.done ?? (isLight ? '#7a5200' : '#e8b84a');
  const hotHover = mix(p.hot, isLight ? '#000000' : '#ffffff', 0.25);
  const [r, g, b] = channels(isLight ? '#000000' : p.hot);

  return {
    id: `hud-${p.id}`,
    label: p.label,
    description: p.description,
    noteStyle: p.noteStyle,
    icon: p.icon,
    vars: {
      '--s187-bg-primary':     p.panel,
      '--s187-bg-secondary':   p.cell,
      '--s187-bg-header':      p.header ?? (isLight ? mix(p.panel, p.line, 0.15) : mix(p.cell, '#000000', 0.3)),
      '--s187-bg-item':        mix(p.panel, isLight ? '#ffffff' : p.text, isLight ? 0.35 : 0.05),
      '--s187-bg-item-hover':  p.hover,
      '--s187-text-primary':   p.text,
      '--s187-text-secondary': p.dim,
      '--s187-text-header':    p.bright,
      '--s187-accent':         p.hot,
      '--s187-accent-hover':   hotHover,
      '--s187-border':         p.line,
      '--s187-border-light':   p.lineLight,
      '--s187-shadow':         `rgba(${r},${g},${b},${isLight ? 0.3 : 0.2})`,
      '--s187-badge-bg':       p.acc,
      '--s187-badge-text':     inkOn(p.acc),
      '--s187-btn-bg':         p.hot,
      '--s187-btn-text':       inkOn(p.hot),
      '--s187-btn-hover':      hotHover,
      '--s187-inactive-col':   p.dim,
      '--s187-available-col':  p.avail ?? p.acc,
      '--s187-active-col':     good,
      '--s187-completed-col':  done,
      '--s187-failed-col':     p.fail ?? p.bad,
      '--s187-font-heading':   p.heading,
      '--s187-font-body':      p.body,
      '--s187-radius':         p.radius,
      '--s187-header-texture': 'none',
      '--s187-buy':            good,
      '--s187-sell':           p.bad,
      '--s187-infinite':       good,
    },
  };
}

export const HUD_THEME_CATEGORIES = [
  { id: 'hud-scifi',   label: 'HUD Sci-Fi',  icon: 'fas fa-microchip', themes: SCIFI.map(toTheme) },
  { id: 'hud-fantasy', label: 'HUD Fantasy', icon: 'fas fa-book-open', themes: FANTASY.map(toTheme) },
];
