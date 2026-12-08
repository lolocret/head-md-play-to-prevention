// ONE DEVICE: the story and Nexus share the phone. One red thread: STORY screen, then SELECTION screen, then STORY, then SELECTION…
// The story (scene + text) is the main screen. When it asks for an answer, a button opens the selection (Nexus: choices, messages).
// When the player answers, we are back to the story. The selection only receives its question when it is opened.
(() => {
  if (!SOLO) return;
  const $ = id => document.getElementById(id);
  const body = document.body;
  const fr = () => new URLSearchParams(location.search).get("lang") !== "en";
  let held = null;          // the latest question of the story, kept until the player opens the selection
  const deliver = PhoneLink.onMessage;   // phone.js
  const open = on => { body.classList.toggle("sel", on); };

  const label = m => m.token === "end" ? (fr() ? "Voir mon journal" : "See my journal")
    : m.ui === "chat" ? (fr() ? "Ouvrir Nexus" : "Open Nexus")
    : (fr() ? "Choisir" : "Choose");
  const isContinue = m => !m.ui && m.token !== "end" && m.choices && m.choices.length === 1;   // only "Continue": no need to open the selection

  function offer(m) {
    held = m;
    const b = $("toChoose");
    b.textContent = isContinue(m) ? (fr() ? "Continuer" : "Continue") : label(m);
    b.hidden = false;
    b.classList.toggle("ping", m.ui === "chat");   // un petit point lumineux : un nouveau message t’attend dans Nexus
  }

  PhoneLink.onMessage = m => {
    if (m.type === "ready") { open(true); return deliver(m); }          // the introduction is over: log in to Nexus
    if (m.type === "state" && !body.classList.contains("sel")) {
      if (m.mode === "choose") { offer(m); deliver({ ...m, mode: "wait", choices: [], timer: 0, fallback: 0, ui: undefined }); return; }
      held = null; $("toChoose").hidden = true;
    }
    deliver(m);
  };

  const send = PhoneLink.send;
  PhoneLink.send = m => {
    if (m.type === "open" || m.type === "choose") { open(false); held = null; $("toChoose").hidden = true; }
    send(m);
  };

  $("toChoose").onclick = () => {
    const m = held; if (!m) return;
    $("toChoose").hidden = true; held = null;
    if (isContinue(m)) return PhoneLink.send({ type: "choose", token: m.token, index: 0 });
    open(true);
    deliver(m);
  };

  // Première ouverture de Nexus : on explique à quoi il sert (une seule fois par partie de navigateur)
  function explain() {
    if (sessionStorage.getItem("nexusExplained")) return;
    sessionStorage.setItem("nexusExplained", "1");
    const T = fr() ? {
      sub: "Ta manette",
      l: ["Dans l’histoire, tu regardes et tu lis.", "Quand tu dois agir, Nexus s’ouvre : <b>tous tes choix passent par ici</b>.", "Réponses, messages, réactions… ce que tu choisis change Echo, et sa fleur."],
      ok: "Compris" } : {
      sub: "Your controller",
      l: ["In the story, you watch and read.", "When you must act, Nexus opens: <b>all your choices go through here</b>.", "Replies, messages, reactions… what you choose changes Echo, and her flower."],
      ok: "Got it" };
    const o = document.createElement("div"); o.id = "nexusIntro";
    o.innerHTML = `<div class="ni-card"><div class="ni-logo">NEXUS</div><p class="ni-sub">${T.sub}</p>
      <svg class="ni-pad" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="#8980bf" stroke-opacity=".5" stroke-width="2"/><circle cx="60" cy="60" r="20" fill="url(#niG)"/><defs><radialGradient id="niG" cx="35%" cy="30%"><stop offset="0" stop-color="#dee1f4"/><stop offset="1" stop-color="#8980bf"/></radialGradient></defs><path d="M60 14l7 10H53zM60 106l7-10H53zM14 60l10-7v14zM106 60l-10-7v14z" fill="#8daebd"/></svg>
      ${T.l.map(x => `<p class="ni-line">${x}</p>`).join("")}<button class="ni-ok" type="button">${T.ok}</button></div>`;
    o.querySelector(".ni-ok").onclick = () => { o.classList.add("out"); setTimeout(() => o.remove(), 400); };
    document.body.appendChild(o);
  }
})();
