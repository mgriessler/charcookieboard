/* Seeded random numbers, so a cookie code always redraws the exact same cookie. */
(function (CK) {
  'use strict';

  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  CK.rng = function (seed) {
    const r = mulberry32(seed);
    r.range = (a, b) => a + (b - a) * r();
    r.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.chance = (p) => r() < p;
    return r;
  };

  /** A fresh seed (the only place real randomness is used). */
  CK.newSeed = () => (Math.floor(Math.random() * 0x7ffffffe) + 1);
})(window.CK = window.CK || {});
