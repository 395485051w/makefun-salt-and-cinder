// Hand-drawn inline SVG art for Salt & Cinder: one bold silhouette per
// creature kind, tinted by its suit. No image files, no network requests.

const SHAPES = {
  wave: '<path d="M8 62 Q28 34 48 58 T88 52" fill="none" stroke-width="9" stroke-linecap="round"/><path d="M8 80 Q28 56 48 76 T88 72" fill="none" stroke-width="7" stroke-linecap="round" opacity=".65"/><circle cx="72" cy="30" r="11"/>',
  flame: '<path d="M50 6 C62 26 78 34 78 56 a28 28 0 1 1 -56 0 C22 38 38 30 42 16 C46 26 52 30 56 30 C52 20 50 12 50 6 Z"/><path d="M50 44 C58 54 62 60 62 68 a12 12 0 1 1 -24 0 C38 58 46 52 50 44 Z" fill="#fff3d6" stroke="none"/>',
  bell: '<path d="M50 12 a6 6 0 1 1 .1 0 M50 18 C66 26 72 40 72 58 L78 74 H22 L28 58 C28 40 34 26 50 18 Z"/><circle cx="50" cy="84" r="7"/><rect x="18" y="74" width="64" height="6" rx="3"/>',
  moth: '<ellipse cx="30" cy="42" rx="24" ry="15" transform="rotate(-28 30 42)"/><ellipse cx="70" cy="42" rx="24" ry="15" transform="rotate(28 70 42)"/><ellipse cx="34" cy="68" rx="17" ry="11" transform="rotate(24 34 68)" opacity=".7"/><ellipse cx="66" cy="68" rx="17" ry="11" transform="rotate(-24 66 68)" opacity=".7"/><rect x="45" y="26" width="10" height="52" rx="5" fill="#fff3d6" stroke="none"/><circle cx="50" cy="20" r="8"/>',
  crab: '<ellipse cx="50" cy="60" rx="26" ry="18"/><circle cx="18" cy="34" r="13"/><circle cx="82" cy="34" r="13"/><path d="M26 74 L10 88 M38 78 L30 94 M74 74 L90 88 M62 78 L70 94" fill="none" stroke-width="7" stroke-linecap="round"/><circle cx="41" cy="44" r="5" fill="#10222b" stroke="none"/><circle cx="59" cy="44" r="5" fill="#10222b" stroke="none"/>',
  tower: '<path d="M34 94 V34 h8 V22 h10 v12 h10 V22 h10 v12 h8 v60 Z"/><path d="M43 94 V70 a7 9 0 0 1 14 0 V94 Z" fill="#10222b" stroke="none"/><circle cx="50" cy="48" r="6" fill="#fff3d6" stroke="none"/>',
  serpent: '<path d="M14 78 C34 78 30 52 50 52 C70 52 62 26 82 22" fill="none" stroke-width="13" stroke-linecap="round"/><path d="M82 8 L96 24 L76 30 Z"/><circle cx="84" cy="20" r="3.5" fill="#10222b" stroke="none"/><path d="M20 90 q10 -8 20 0 t20 0 t20 0" fill="none" stroke-width="6" stroke-linecap="round" opacity=".6"/>',
  lantern: '<rect x="34" y="22" width="32" height="52" rx="14"/><rect x="42" y="12" width="16" height="10" rx="3"/><rect x="42" y="74" width="16" height="8" rx="3"/><circle cx="50" cy="48" r="11" fill="#fff3d6" stroke="none"/><path d="M50 30 v36 M38 36 q12 8 24 0 M38 60 q12 -8 24 0" fill="none" stroke="#10222b" stroke-width="3" opacity=".55"/>',
  anchor: '<circle cx="50" cy="16" r="8" fill="none" stroke-width="7"/><path d="M50 24 V84 M28 38 H72" fill="none" stroke-width="8" stroke-linecap="round"/><path d="M18 58 a34 34 0 0 0 64 0 M18 58 l-4 -14 M18 58 l14 -4 M82 58 l4 -14 M82 58 l-14 -4" fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
  sprout: '<path d="M50 94 V52" fill="none" stroke-width="8" stroke-linecap="round"/><path d="M50 54 C34 54 22 42 20 24 C38 26 50 38 50 54 Z"/><path d="M50 44 C66 44 78 32 80 14 C62 16 50 28 50 44 Z" opacity=".75"/><path d="M28 94 h44" fill="none" stroke-width="7" stroke-linecap="round"/>',
  comet: '<circle cx="68" cy="34" r="16"/><path d="M56 44 L14 84 M64 52 L30 90 M48 38 L10 62" fill="none" stroke-width="8" stroke-linecap="round" opacity=".8"/><path d="M68 22 l3 8 8 1 -6 6 2 8 -7 -4 -7 4 2 -8 -6 -6 8 -1 Z" fill="#fff3d6" stroke="none"/>',
  crown: '<path d="M14 76 L20 34 L38 56 L50 26 L62 56 L80 34 L86 76 Z"/><rect x="14" y="76" width="72" height="10" rx="4"/><circle cx="20" cy="28" r="6"/><circle cx="50" cy="18" r="7"/><circle cx="80" cy="28" r="6"/><circle cx="50" cy="62" r="6" fill="#fff3d6" stroke="none"/>',
};

export function svgArt(kind, color) {
  const shape = SHAPES[kind] || SHAPES.bell;
  return `<svg viewBox="0 0 100 100" class="art-svg" aria-hidden="true">`
    + `<g fill="${color}" stroke="${color}">${shape}</g></svg>`;
}

// The nine bells that hang over the title screen and the table.
export function bellsBanner() {
  const bells = [];
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 105;
    const drop = 18 + ((i * 37) % 46);
    const tone = ['#f2c94c', '#39c2d7', '#ff8a3d', '#58d68a'][i % 4];
    bells.push(
      `<line x1="${x}" y1="0" x2="${x}" y2="${drop}" stroke="#8fb6c4" stroke-width="2" opacity=".5"/>`
      + `<g transform="translate(${x - 22} ${drop}) scale(.44)" fill="${tone}" stroke="${tone}" opacity=".92">${SHAPES.bell}</g>`,
    );
  }
  return `<svg viewBox="0 0 920 120" class="bells-svg" aria-hidden="true">${bells.join('')}</svg>`;
}
