/* Color palettes. Keys are stored in cookie codes, so never rename or remove one. */
(function (CK) {
  'use strict';
  CK.palettes = {
    classic:   { name: 'Classic',           colors: ['#c8102e', '#1b6b3a', '#ffffff', '#f2c14e', '#8b1e2b', '#3c9d5d'] },
    nordic:    { name: 'Nordic',            colors: ['#1f4e79', '#4f86c6', '#ffffff', '#a9cce3', '#0b2545', '#d6e6f2'] },
    classy:    { name: 'Classy gold',       colors: ['#c9a227', '#f5ecd3', '#fffaf0', '#8c6d1f', '#e6cf8b', '#3b2f2f'] },
    candycane: { name: 'Candy cane',        colors: ['#e4002b', '#ffffff', '#ff8fa3', '#b5001f', '#ffd1dc', '#7ac143'] },
    frost:     { name: 'Winter frost',      colors: ['#7fb3d5', '#e3d5f5', '#ffffff', '#9fd8cb', '#bfe3f2', '#8a7fb8'] },
    ginger:    { name: 'Gingerbread house', colors: ['#e23d28', '#ffffff', '#2f7d32', '#f4c430', '#ff9ec4', '#7b3f00'] },
  };
  /** The guest's own palette: key 'custom', its six colors stored in the design (S.cpal). */
  CK.CUSTOM_PAL = { name: 'Custom', colors: ['#c8102e', '#1b6b3a', '#ffffff', '#f2c14e', '#4f86c6', '#ff9ec4'] };
  /** The colors of palette `key` in design S (a preset, or S's custom palette). */
  CK.palColors = (S, key) => (key === 'custom' ? (S && S.cpal) || CK.CUSTOM_PAL.colors : (CK.palettes[key] || CK.palettes.classic).colors);
  /** Always offered alongside the palette: icing white and chocolates. */
  CK.EXTRA_COLORS = ['#fbf7ef', '#4a2a1a', '#2b1a10', '#f3e9d2', '#1c1c1c'];
})(window.CK = window.CK || {});
