// Une fleur d'Echo. o = 1 : grande ouverte (Echo va bien) ... 0 : fanée, tête penchée (Echo ne va pas bien).
// La fleur est un SVG avec des variables CSS (--a angle, --s taille, --pc couleur) : quand on la met à jour avec render(),
// les pétales se referment, la tête se penche et la couleur se ternit en douceur (transition CSS) : on VOIT la fleur se faner.
const Flower = (() => {
  const GONE_ORDER = [2, 5, 0, 3, 1, 4];   // l'ordre dans lequel les pétales tombent (petals.js)
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const PET = "M24 26 C16.5 20 17 8 24 3 C31 8 31.5 20 24 26Z", INN = "M24 26 C20 22.5 20.5 15 24 11.5 C27.5 15 28 22.5 24 26Z";
  function vars(o, gone) {
    o = Math.max(0, Math.min(1, o));
    const away = GONE_ORDER.slice(0, Math.max(0, Math.min(6, gone | 0)));
    const out = [], inn = [];
    for (let i = 0; i < 6; i++) {
      const base = -150 + i * 60, a = base * (0.16 + 0.84 * o), s = away.includes(i) ? 0 : 0.7 + 0.3 * o;
      out.push(`--a:${a.toFixed(1)}deg;--s:${s.toFixed(2)}`);
      inn.push(`--a:${(base + 30) * (0.16 + 0.84 * o) + 0}deg;--s:${(0.65 + 0.35 * o).toFixed(2)}`);
    }
    return { out, inn,
      root: `--pc:${mix("#4c5b92", "#a69fd6", o)};--pc2:${mix("#5f6d9e", "#dee1f4", o)};--tilt:${((1 - o) * 62).toFixed(0)}deg;--glow:${(0.15 + 0.6 * o).toFixed(2)};--core:${mix("#8daebd", "#fff6d6", o)}` };
  }
  function svg(o, size, gone = 0) {
    const v = vars(o, gone), dim = size ? ` width="${size}" height="${size}"` : "";
    const outer = v.out.map(s => `<path class="pet" d="${PET}" style="${s}"/>`).join(""), inner = v.inn.map(s => `<path class="pet in" d="${INN}" style="${s}"/>`).join("");
    return `<svg class="fl" viewBox="0 0 48 48"${dim} style="${v.root}"><defs><radialGradient id="flg" cx="50%" cy="45%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
      + `<g class="head"><path class="stem" d="M24 47.5 C24 40 24 33 24 27" fill="none" stroke="#6f93a3" stroke-width="2" stroke-linecap="round"/><path class="stem" d="M24 41 C28 40 30.5 37.5 31 34.5 C27.5 35 25 37 24 41Z" fill="#6f93a3" stroke="none"/><circle class="halo" cx="24" cy="26" r="20" fill="#a69fd6"/>${outer}${inner}<circle class="core" cx="24" cy="26" r="3.4"/><circle cx="24" cy="26" r="9" fill="url(#flg)"/></g></svg>`;
  }
  // Met à jour une fleur déjà affichée SANS la recréer (sinon pas d'animation) ; la crée si besoin
  function render(el, o, size, gone = 0) {
    if (!el) return;
    const s = el.firstElementChild;
    if (!s || !s.classList || !s.classList.contains("fl")) { el.innerHTML = svg(o, size, gone); return; }
    const v = vars(o, gone);
    s.setAttribute("style", v.root);
    s.querySelectorAll(".pet:not(.in)").forEach((p, i) => p.setAttribute("style", v.out[i]));
    s.querySelectorAll(".pet.in").forEach((p, i) => p.setAttribute("style", v.inn[i]));
  }
  // A withered flower: bent stem, head hanging down, a petal fallen on the ground
  function wilted(size) {
    const dim = size ? ` width="${size}" height="${size}"` : "";
    let petals = "";
    for (let i = 0; i < 5; i++) petals += `<ellipse cx="31" cy="16" rx="2.3" ry="5.6" transform="rotate(${-48 + i * 24} 31 22)" fill="#5f6d9e" opacity=".85"/>`;
    return `<svg viewBox="0 0 40 40"${dim}>
      <path d="M13 39 C13 19 17 8 26 9 C30 10 31 13 31 18" fill="none" stroke="#5d7a6a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M13.5 30 C9 29 7 26 7 23 C11 23 13 25 13.5 30Z" fill="#5d7a6a" opacity=".7"/>
      <g transform="rotate(180 31 22)">${petals}<circle cx="31" cy="22" r="2.2" fill="#8daebd"/></g>
      <ellipse cx="24" cy="37.5" rx="2.6" ry="1.3" transform="rotate(-20 24 37.5)" fill="#5f6d9e" opacity=".7"/>
    </svg>`;
  }
  return { svg, render, wilted };
})();
