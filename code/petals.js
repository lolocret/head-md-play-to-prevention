// LES PÉTALES : plus on harcèle Echo, plus des pétales se détachent de la fleur (en haut de l'écran), tombent en s'animant
// et RESTENT au bas de l'écran. Ils s'effacent quand on recommence la partie.
// Réglages en haut : nombre de pétales, durée de chute, taille, couleurs.
const Petals = (() => {
  const SET = { total: 6, fall: [3200, 4800], size: [12, 17], colors: ["#a69fd6", "#8980bf", "#b9b2e6", "#dee1f4"], extra: 2 };   // total = pétales de la fleur ; fall = durée (ms) ; extra = petits pétales en plus à l'arrivée
  const layer = document.createElement("div"); layer.id = "petals"; document.body.appendChild(layer);
  const items = [];            // les pétales déjà tombés : { el, anim }
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shape = c => `<svg viewBox="0 0 20 30" width="100%" height="100%"><path d="M10 1C17 9 18 21 10 29C2 21 3 9 10 1Z" fill="${c}"/><path d="M10 5V25" stroke="rgba(255,255,255,.4)" stroke-width="1" fill="none"/></svg>`;

  // d'où partent les pétales : la fleur visible (en haut à gauche dans l'histoire, en haut à droite dans Nexus)
  function origin(lr) {
    const hair = !document.body.classList.contains("sel") && document.querySelector(".hairFlower"), el = hair || document.getElementById("gFlowerOpen");
    const r = el && el.getBoundingClientRect();
    if (r && r.width) return { x: r.left + r.width / 2 - lr.left, y: r.top + r.height / 2 - lr.top };
    return { x: lr.width - 40, y: 40 };
  }

  function drop(big) {
    const lr = layer.getBoundingClientRect(), o = origin(lr), s = big ? rnd(SET.size[0], SET.size[1]) : rnd(8, 12);
    const el = document.createElement("div"); el.className = "petal"; el.style.cssText = `width:${s}px;height:${s * 1.5}px`;
    el.innerHTML = shape(SET.colors[Math.floor(Math.random() * SET.colors.length)]);
    layer.appendChild(el);
    const x1 = rnd(16, lr.width - 16), y1 = lr.height - s * 1.5 - rnd(2, 6), rot = rnd(-160, 160), amp = rnd(14, 34), dir = Math.random() < .5 ? -1 : 1;
    const pt = t => `translate(${(o.x + (x1 - o.x) * t + Math.sin(t * Math.PI * 3) * amp * dir * (1 - t * .4)).toFixed(1)}px, ${(o.y + (y1 - o.y) * Math.pow(t, 1.5)).toFixed(1)}px) rotate(${(rot * t + Math.sin(t * 9) * 25).toFixed(0)}deg)`;
    const rest = `translate(${x1.toFixed(1)}px, ${y1.toFixed(1)}px) rotate(${rot.toFixed(0)}deg)`;
    if (still) { el.style.transform = rest; items.push({ el }); return; }
    const frames = []; for (let k = 0; k <= 12; k++) frames.push({ transform: pt(k / 12), opacity: k === 0 ? 0 : 1 });
    frames[12].transform = rest;
    const anim = el.animate(frames, { duration: rnd(SET.fall[0], SET.fall[1]), easing: "cubic-bezier(.3,0,.6,1)", fill: "forwards", delay: big ? 0 : rnd(150, 700) });
    items.push({ el, anim });
  }

  let count = 0;
  return {
    settings: SET,
    // n = nombre de pétales tombés (0 à total). Si ça monte, des pétales tombent ; si ça baisse (on rejoue une scène), les derniers disparaissent.
    set(n) {
      n = Math.max(0, Math.min(SET.total, n | 0));
      while (count < n) { drop(true); for (let k = 0; k < SET.extra; k++) drop(false); count++; }
      while (count > n) { for (let k = 0; k <= SET.extra; k++) { const it = items.pop(); if (it) { if (it.anim) it.anim.cancel(); it.el.remove(); } } count--; }
    },
    clear() { items.splice(0).forEach(it => { if (it.anim) it.anim.cancel(); it.el.remove(); }); count = 0; },
  };
})();
