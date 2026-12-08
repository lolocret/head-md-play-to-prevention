// PEINTURE DES DÉCORS : transforme chaque image de lieu en « peinture » une seule fois (filtre de Kuwahara + dégradé de couleurs de la palette),
// puis la garde en mémoire. Rien n'est recalculé pendant le jeu : seul le résultat final est affiché.
// Aucun asset externe : tout est calculé ici, en JavaScript, à partir de tes images.
const Paint = (() => {
  // ------------------------------------------------------------ RÉGLAGES (à ajuster toi-même)
  const PAINT = {
    on: false,       // true = décors « peints » (texture) ; false = images d'origine, nettes, sans texture (aucun calcul)
    radius: 2,       // taille des « coups de pinceau » (1 = très fin, 4 = très gros). Plus c'est grand, plus c'est lent et plus on voit des blocs.
    keep: 0.4,       // part des détails de l'image d'origine gardée par-dessus la peinture (0 = peinture pure, 0.6 = très net). Évite l'effet mosaïque.
    width: 560,      // largeur de calcul en pixels, sur la zone réellement visible à l'écran. Plus petit = plus rapide, plus flou.
    bright: 1.35,    // éclaircit la peinture (1 = tel quel, 1.5 = nettement plus clair) : évite un décor trop sombre
    grade: 0.55,     // part de la palette dans les couleurs : 0 = couleurs d'origine, 1 = tout en indigo/bleu nuit/lavande
  };
  // Palette : du plus sombre au plus clair (position 0 à 1 dans la luminosité de l'image)
  const RAMP = [[0, [11, 19, 34]], [0.3, [30, 46, 72]], [0.55, [76, 91, 146]], [0.8, [141, 174, 189]], [1, [222, 225, 244]]];

  // Téléphone lent ? (peu de cœurs ou peu de mémoire) : version allégée, plus petite et plus rapide
  const cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
  const LITE = cores <= 4 || mem <= 2;
  if (LITE) { PAINT.radius = 1; PAINT.width = 380; document.documentElement.classList.add("lite"); }
  if (mem <= 1) PAINT.radius = 0;   // appareil très lent : seulement les couleurs, sans le filtre de pinceau

  const ramp = l => {
    for (let i = 1; i < RAMP.length; i++) if (l <= RAMP[i][0]) {
      const a = RAMP[i - 1], b = RAMP[i], t = (l - a[0]) / (b[0] - a[0]);
      return [a[1][0] + (b[1][0] - a[1][0]) * t, a[1][1] + (b[1][1] - a[1][1]) * t, a[1][2] + (b[1][2] - a[1][2]) * t];
    }
    return RAMP[RAMP.length - 1][1];
  };

  // Filtre de Kuwahara : chaque pixel prend la couleur moyenne du quart de voisinage le plus « calme » (le moins contrasté).
  // Résultat : des aplats peints avec des bords nets, comme des coups de pinceau.
  function kuwahara(src, W, H, r) {
    const S = W + 1, size = S * (H + 1);
    const sR = new Float32Array(size), sG = new Float32Array(size), sB = new Float32Array(size), sL = new Float32Array(size), sQ = new Float32Array(size);
    for (let y = 0; y < H; y++) {
      let r0 = 0, g0 = 0, b0 = 0, l0 = 0, q0 = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, R = src[i], G = src[i + 1], B = src[i + 2], L = 0.299 * R + 0.587 * G + 0.114 * B;
        r0 += R; g0 += G; b0 += B; l0 += L; q0 += L * L;
        const k = (y + 1) * S + x + 1, up = y * S + x + 1;
        sR[k] = sR[up] + r0; sG[k] = sG[up] + g0; sB[k] = sB[up] + b0; sL[k] = sL[up] + l0; sQ[k] = sQ[up] + q0;
      }
    }
    const out = new Uint8ClampedArray(src.length);
    const box = (a, x0, y0, x1, y1) => a[(y1 + 1) * S + x1 + 1] - a[y0 * S + x1 + 1] - a[(y1 + 1) * S + x0] + a[y0 * S + x0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let bestV = 1e30, br = 0, bg = 0, bb = 0;
      for (let q = 0; q < 4; q++) {
        const x0 = Math.max(0, q & 1 ? x : x - r), x1 = Math.min(W - 1, q & 1 ? x + r : x);
        const y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(H - 1, q & 2 ? y + r : y);
        const n = (x1 - x0 + 1) * (y1 - y0 + 1), mL = box(sL, x0, y0, x1, y1) / n, v = box(sQ, x0, y0, x1, y1) / n - mL * mL;
        if (v < bestV) { bestV = v; br = box(sR, x0, y0, x1, y1) / n; bg = box(sG, x0, y0, x1, y1) / n; bb = box(sB, x0, y0, x1, y1) / n; }
      }
      const i = (y * W + x) * 4; out[i] = br; out[i + 1] = bg; out[i + 2] = bb; out[i + 3] = 255;
    }
    return out;
  }

  // Halos lilas : on repère les sources de lumière (les zones les plus claires) et on y pose une lueur lilas AVANT le filtre de pinceau,
  // pour que la lumière soit « peinte » avec le reste et pas une lueur numérique collée dessus.
  const HALO = { count: 6, strength: 0.38, size: 0.09 };   // nombre de halos, intensité (0 à 1), taille (part de la largeur)
  function halos(g, W, H, data) {
    const cell = 24, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), cells = [];
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
      let sum = 0, n = 0;
      for (let y = cy * cell; y < Math.min(H, (cy + 1) * cell); y += 3) for (let x = cx * cell; x < Math.min(W, (cx + 1) * cell); x += 3) { const i = (y * W + x) * 4; sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]; n++; }
      cells.push({ x: cx * cell + cell / 2, y: cy * cell + cell / 2, l: sum / n });
    }
    cells.sort((a, b) => b.l - a.l);
    const picked = [];
    for (const c of cells) { if (c.l < 190 || picked.length >= HALO.count) break; if (picked.every(p => Math.hypot(p.x - c.x, p.y - c.y) > W * 0.16)) picked.push(c); }
    g.save(); g.globalCompositeOperation = "screen";
    picked.forEach(c => { const r = W * HALO.size * (0.7 + (c.l - 190) / 130), gr = g.createRadialGradient(c.x, c.y, 0, c.x, c.y, r); gr.addColorStop(0, `rgba(137,128,191,${HALO.strength})`); gr.addColorStop(1, "rgba(137,128,191,0)"); g.fillStyle = gr; g.fillRect(c.x - r, c.y - r, r * 2, r * 2); });
    g.restore();
  }

  const cache = {}, pending = {};
  // get(url, apply) : apply(url) tout de suite avec l'image d'origine, puis apply(urlPeinte) quand la peinture est prête
  // aspect = largeur / hauteur de l'écran : on peint seulement la partie visible (recadrage centré, comme « cover »), donc pas de pixels perdus
  function get(url, apply, aspect) {
    if (!PAINT.on || !url) return apply(url);
    const key = url + "@" + (aspect ? aspect.toFixed(2) : "0");
    if (cache[key]) return apply(cache[key]);
    apply(url);
    if (pending[key]) return pending[key].push(apply);   // déjà en cours de calcul : on attend le même résultat
    pending[key] = [apply];
    const img = new Image();
    img.onload = () => {
      // on laisse le jeu respirer : le calcul se fait quand le téléphone est libre
      (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => {
        try {
          const ia = img.naturalWidth / img.naturalHeight, ratio = aspect || ia;
          let sw = img.naturalWidth, sh = img.naturalHeight;
          if (ia > ratio) sw = sh * ratio; else sh = sw / ratio;
          const W = Math.min(PAINT.width, Math.round(sw)), H = Math.round(W / ratio);
          const c = document.createElement("canvas"); c.width = W; c.height = H;
          const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H);
          halos(g, W, H, g.getImageData(0, 0, W, H).data);
          const d = g.getImageData(0, 0, W, H);
          const orig = new Uint8ClampedArray(d.data);
          const px = PAINT.radius > 0 ? kuwahara(d.data, W, H, PAINT.radius) : d.data;
          if (PAINT.radius > 0) for (let i = 0; i < px.length; i += 4) { const k = PAINT.keep; px[i] = px[i] * (1 - k) + orig[i] * k; px[i + 1] = px[i + 1] * (1 - k) + orig[i + 1] * k; px[i + 2] = px[i + 2] * (1 - k) + orig[i + 2] * k; }
          for (let i = 0; i < px.length; i += 4) {
            const l0 = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255, l = Math.min(1, Math.pow(l0, 1 / PAINT.bright) * 1.1), m = ramp(l), k = PAINT.grade, gain = l0 > 0.01 ? Math.min(2.2, (l * 255) / (l0 * 255)) : 1;
            px[i] = Math.min(255, px[i] * gain); px[i + 1] = Math.min(255, px[i + 1] * gain); px[i + 2] = Math.min(255, px[i + 2] * gain);
            d.data[i] = px[i] * (1 - k) + m[0] * k; d.data[i + 1] = px[i + 1] * (1 - k) + m[1] * k; d.data[i + 2] = px[i + 2] * (1 - k) + m[2] * k; d.data[i + 3] = 255;
          }
          g.putImageData(d, 0, 0);
          c.toBlob(b => { if (!b) return; cache[key] = URL.createObjectURL(b); (pending[key] || []).forEach(f => f(cache[key])); delete pending[key]; }, "image/jpeg", 0.88);
        } catch (err) { window.PAINT_ERR = String(err); /* image non lisible (ex. ouverte en fichier) : on garde l'original */ }
      });
    };
    img.src = url;
  }
  return { get, settings: PAINT, lite: LITE, cache };
})();
