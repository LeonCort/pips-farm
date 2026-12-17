(function () {
'use strict';
/* running as a home-screen app (iPhone/iPad): html.pwa, for styles that only apply there */
try { if (navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) document.documentElement.classList.add('pwa'); } catch (e) {}
/* remember where the child last played in the main game (the farm or the island, which share one story through the boat), so
   "Fortsätt" on the start page goes straight back there (Leon, 2026-11-30). The side modes (Sandlåda, Hela ön, ...) have
   their own saves and their own buttons, so they never take over Fortsätt and the real game is always one tap away. */
try { const pg = (location.pathname.split('/').pop() || '').replace(/^test-/, ''); if (/^(bondgard|isle)\.html$/.test(pg) && !/[?&](?:(?:sandbox|open|quest)=1|terrain=)/.test(location.search)) localStorage.setItem('pips-last', pg); } catch (e) {}
const $ = (id) => document.getElementById(id);
const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function hash(x, y, z) { const h = Math.sin(x * 127.1 + (y || 0) * 311.7 + (z || 0) * 74.7) * 43758.5453123; return h - Math.floor(h); }
function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
function smooth(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function fmt(n) { n = Math.floor(n); if (n < 10000) return String(n); if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0) + 'k'; return (n / 1e6).toFixed(1) + 'M'; }

/* the low-poly reference palette */
const PAL = { seaDeep: '#26579b', sea: '#1984b6', seaShallow: '#36bfce', sand: '#ecd3a0', bed: '#c9b99a', grass: '#a5bf66', meadow: '#86ad5c', forest: '#49a561', pine: '#278771', leaf: '#74a857', ochre: '#e0a646', rock: '#a3929b', snow: '#fffbf4', trunk: '#7d5e4e', cloud: '#fff8ef', cloudBase: '#c8c4dc', paper: '#fff6e4', ink: '#22303c', accent: '#e9684a', blush: '#f0907a', haze: '#f8dcc0' };

