// App-Designs und Dartscheiben. Beide sind frei kombinierbar.
// Die Kontraste aller Kombinationen aus Feld und Zahl prüft design.test.js.

const DARK = '#1b1220', LIGHT = '#ffffff';
const lum = h => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b;
};
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
export const inkOn = c => contrast(c, DARK) > contrast(c, LIGHT) ? DARK : LIGHT;

// bg Grund, up/up2 Flächen, ink/dim Text, acc Auswahl, go Hauptaktion
export const THEMES = {
  plum: { name: ['Lounge', 'Lounge'], dark: true, bg: '#1b1220', up: '#2a1d31', up2: '#3d2b46', line: '#54405f', ink: '#fbf3ea', dim: '#c0adc6', acc: '#ff6a57', go: '#f4e8d8', good: '#35c4b3', bad: '#ff8273' },
  day: { name: ['Tageslicht', 'Daylight'], dark: false, bg: '#ffffff', up: '#f1efec', up2: '#e1ddd7', line: '#c9c3bb', ink: '#17141a', dim: '#5d5663', acc: '#1c4ed8', go: '#17141a', good: '#0b6e5c', bad: '#c02a1c' },
  pub: { name: ['Pub', 'Pub'], dark: true, bg: '#10271f', up: '#1a382d', up2: '#28503f', line: '#3d6b57', ink: '#fbf1dc', dim: '#b3cbbd', acc: '#e9b44c', go: '#fbf1dc', good: '#8fd6a2', bad: '#ff9c86' },
  arena: { name: ['Arena', 'Arena'], dark: true, bg: '#000000', up: '#171717', up2: '#2b2b2b', line: '#444444', ink: '#ffffff', dim: '#b0b0b0', acc: '#e8ff3a', go: '#ffffff', good: '#5fe08a', bad: '#ff7a6b' },
  retro: { name: ['Retro', 'Retro'], dark: false, bg: '#ffc93c', up: '#ffdb7a', up2: '#ffeab3', line: '#a87400', ink: '#2b1a08', dim: '#5e4210', acc: '#b3261e', go: '#2b1a08', good: '#14532d', bad: '#9c1c12' },
  fjord: { name: ['Fjord', 'Fjord'], dark: true, bg: '#0f3440', up: '#184553', up2: '#24596a', line: '#3b7689', ink: '#f2fbfd', dim: '#b2d3dc', acc: '#ffb199', go: '#f2fbfd', good: '#8be3c9', bad: '#ffab9c' },
  market: { name: ['Markt', 'Market'], dark: true, bg: '#18211d', up: '#242f2a', up2: '#35433c', line: '#5a6e64', ink: '#ffffff', dim: '#b4c2ba', acc: '#ffcb4d', go: '#8fca7c', good: '#8fca7c', bad: '#ff9a85' },
  matchday: { name: ['Matchday', 'Matchday'], dark: false, bg: '#f7f8fd', up: '#e7ebf9', up2: '#d3dbf5', line: '#8794cf', ink: '#111c63', dim: '#465193', acc: '#ff6a35', go: '#1f37d1', good: '#0c6b58', bad: '#b8260f' },
  athlet: { name: ['Athlet', 'Athlete'], dark: true, bg: '#232427', up: '#2f3135', up2: '#42464d', line: '#686d76', ink: '#ffffff', dim: '#b6bac1', acc: '#dc292b', go: '#dc292b', good: '#7db4ff', bad: '#ff9a85' },
  glas: { name: ['Glas', 'Glass'], dark: true, bg: '#151a19', up: '#2b3130', up2: '#3b4240', line: '#75807b', ink: '#ffffff', dim: '#bfc7c2', acc: '#dcf65f', go: '#dcf65f', good: '#dcf65f', bad: '#ffa794' },
};

// s Single, d Double, t Triple: jeweils [Feld der 20, Feld der 1]; b: [Bull 50, Bull 25]
export const BOARDS = {
  lounge: { name: ['Lounge', 'Lounge'], s: ['#35243e', '#f4e8d8'], d: ['#ff6a57', '#35c4b3'], t: ['#ff6a57', '#35c4b3'], b: ['#ff6a57', '#35c4b3'], line: '#1b1220', rim: '#2a1d31' },
  classic: { name: ['Classic', 'Classic'], s: ['#17181a', '#f0e3c6'], d: ['#c8272f', '#17774a'], t: ['#c8272f', '#17774a'], b: ['#c8272f', '#17774a'], line: '#b9b9b4', rim: '#0c0d0e' },
  pub: { name: ['Holz', 'Oak'], s: ['#5a3420', '#ecd2a0'], d: ['#8c2f1f', '#e9b44c'], t: ['#8c2f1f', '#e9b44c'], b: ['#8c2f1f', '#e9b44c'], line: '#2e1a10', rim: '#3a2114' },
  ice: { name: ['Eis', 'Ice'], s: ['#164863', '#eaf7fb'], d: ['#7cc9e8', '#0c2c40'], t: ['#7cc9e8', '#0c2c40'], b: ['#ffb199', '#7cc9e8'], line: '#ffffff', rim: '#0c2c40' },
  neon: { name: ['Neon', 'Neon'], s: ['#08080c', '#1d1d29'], d: ['#3a0a24', '#06332c'], t: ['#3a0a24', '#06332c'], b: ['#3a0a24', '#06332c'], line: '#6d6d92', rim: '#08080c', ink: { d: ['#ff7ab8', '#48f0d0'], t: ['#ff7ab8', '#48f0d0'], b: ['#ff7ab8', '#48f0d0'] } },
  // Farbe nach Funktion statt im Wechsel: auch bei Rot-Grün-Schwäche eindeutig
  clear: { name: ['Klar', 'Clear'], s: ['#1d1d1f', '#ffffff'], d: ['#ffd000', '#ffe15c'], t: ['#0a5fd8', '#1a49a8'], b: ['#ffd000', '#0a5fd8'], line: '#000000', rim: '#1d1d1f' },
  market: { name: ['Markt', 'Market'], s: ['#2a3832', '#f6f2e4'], d: ['#f27b62', '#7dbb69'], t: ['#f27b62', '#7dbb69'], b: ['#ffcb4d', '#7dbb69'], line: '#18211d', rim: '#0f1613' },
  matchday: { name: ['Matchday', 'Matchday'], s: ['#1b2b9e', '#ffffff'], d: ['#ff6a35', '#a9bcff'], t: ['#ff6a35', '#a9bcff'], b: ['#ff6a35', '#a9bcff'], line: '#111c63', rim: '#111c63' },
  athlet: { name: ['Athlet', 'Athlete'], s: ['#2c2e32', '#dcdee2'], d: ['#dc292b', '#5a9bff'], t: ['#dc292b', '#5a9bff'], b: ['#dc292b', '#ff8a3c'], line: '#141517', rim: '#141517' },
  glas: { name: ['Glas', 'Glass'], s: ['#343b39', '#e9ebe8'], d: ['#dcf65f', '#8d9793'], t: ['#dcf65f', '#8d9793'], b: ['#dcf65f', '#ffffff'], line: '#1b2120', rim: '#f3f4f1' },
};
export const inks = (b, k) => b.ink?.[k] || b[k].map(inkOn);

export const themeCss = t => Object.entries({ ...t, on: inkOn(t.acc), goi: inkOn(t.go) })
  .filter(([k]) => !['name', 'dark'].includes(k)).map(([k, v]) => `--${k}:${v}`).join(';') + `;color-scheme:${t.dark ? 'dark' : 'light'};--mix:${t.dark ? '0%' : '48%'}`;
export const COLORS = ['#ffb454', '#8fc7ff', '#f59ad0', '#b8e06c', '#c9a7ff', '#ff9d8a', '#7fe0d2', '#e6d38a'];
