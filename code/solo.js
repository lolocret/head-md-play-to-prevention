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
})();
