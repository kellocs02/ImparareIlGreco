// TABELLE DEI VERBI — vista di sola consultazione (niente esercizi): ogni verbo con i suoi tempi,
// pronomi, pronuncia, traduzione e audio. Le desinenze sono evidenziate; c'è anche la schermata «Modelli»
// con i tre gruppi di coniugazione (λύνω, αγαπάω, έρχομαι).
//
// Le tabelle dei verbi già presenti nell'app vengono lette da window.VerbiData (verbi-data*.js): non si
// duplica nulla, e se aggiungi una tabella lì, qui compare da sola (basta che il titolo sia del tipo «verbo · tempo»).
// Gli unici dati nuovi sono i due verbi modello λύνω e αγαπάω, in fondo a questo file.
window.VerbiTabelle = (() => {
  "use strict";
  const KEY = "verbi-tabelle-v1";
  const E = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const toastSafe = (m) => { try { toast(m); } catch (e) { /* niente */ } };
  const say = (t) => { try { speak(t); } catch (e) { toastSafe("Audio non disponibile su questo dispositivo"); } };
  const sayAll = (list) => { try { speakMany(list); } catch (e) { toastSafe("Audio non disponibile su questo dispositivo"); } };
  const strip = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hasAccent = (s) => /[\u0300-\u036f]/.test(String(s).normalize("NFD"));

  // ---------- Quali verbi mostrare, e come si chiamano ----------
  const META = [
    { k: "είμαι", it: "essere" }, { k: "έχω", it: "avere" }, { k: "κάνω", it: "fare" }, { k: "πάω", it: "andare" },
    { k: "θέλω", it: "volere" }, { k: "μπορώ", it: "potere" }, { k: "λέω", it: "dire" }, { k: "βλέπω", it: "vedere" },
    { k: "τρώω", it: "mangiare" }, { k: "πίνω", it: "bere" }, { k: "ξέρω", it: "sapere" }, { k: "έρχομαι", it: "venire" },
    { k: "χρειάζομαι", it: "aver bisogno" }, { k: "να", label: "να / πρέπει", it: "«che io…» e dovere" }
  ];
  // tabelle con un titolo diverso dal verbo: a quale verbo appartengono
  const ALIAS = { "ήμουν": "είμαι", "είχα": "έχω", "έχω φάει": "έχω", "ήθελα": "θέλω", "μπορούσα": "μπορώ", "να φύγω": "να", "πρέπει να φύγω": "να" };
  const PARTS = new Set(["θα", "δεν", "να"]); // particelle che precedono la forma coniugata

  const tabLabel = (left, sub) => {
    if (left === "να φύγω") return "Να + verbo";
    if (left === "πρέπει να φύγω") return "Πρέπει να";
    const s = String(sub).toLowerCase();
    if (s.startsWith("presente")) return "Presente";
    if (s.startsWith("forma negativa")) return "Negativa";
    if (s.startsWith("passato prossimo")) return "Pass. prossimo";
    if (s.startsWith("passato")) return "Passato";
    if (s.startsWith("futuro")) return "Futuro";
    if (s.startsWith("condizionale")) return "Condizionale";
    return sub || left;
  };
  const RANK = { "Presente": 0, "Negativa": 1, "Passato": 2, "Pass. prossimo": 3, "Futuro": 4, "Condizionale": 5 };

  let VERBS = null;
  function build() {
    const map = new Map(META.map((m) => [m.k, Object.assign({ tenses: [] }, m)]));
    const D = window.VerbiData;
    (D ? D.sections : []).forEach((s) => s.lessons.forEach((l) => (l.blocks || []).forEach((b) => {
      if (b.k !== "table" || b.kind !== "conj") return;
      const parts = b.title.split(" · "), left = parts[0].trim(), sub = (parts[1] || "").trim();
      let key = left.replace(/^(θα|δεν)\s+/, "");
      key = ALIAS[key] || key;
      const v = map.get(key); if (!v) return;
      const label = tabLabel(left, sub);
      if (v.tenses.some((t) => t.label === label)) return;
      v.tenses.push({ label, sub, rows: b.rows });
    })));
    const list = [...map.values()].filter((v) => v.tenses.length);
    list.forEach((v) => v.tenses.sort((a, b) => (RANK[a.label] ?? 6) - (RANK[b.label] ?? 6)));
    // i modelli che non sono già verbi dell'elenco (λύνω, αγαπάω) vanno in fondo; έρχομαι c'è già tra i verbi
    MODELS.forEach((m) => { if (!list.some((v) => v.k === m.verb.k)) list.push({ k: m.verb.k, it: m.verb.it, tenses: m.verb.tenses, model: m.id }); });
    return list;
  }
  const verbs = () => VERBS || (VERBS = build());

  // ---------- Desinenze ----------
  // Insiemi di desinenze (senza accenti, per riconoscerle anche quando l'accento cambia posto)
  const SETS = [
    { id: "aw", e: ["αω", "ας", "αει", "αμε", "ατε", "ανε"], min: 2, label: "Gruppo 2 · -άω, -άς, -άει, -άμε, -άτε, -άνε", model: "m2" },
    { id: "m", e: ["ομαι", "εσαι", "εται", "ομαστε", "εστε", "ονται"], min: 1, label: "Gruppo 3 · -ομαι, -εσαι, -εται, -όμαστε, -εστε, -ονται", model: "m3" },
    { id: "a", e: ["ω", "εις", "ει", "ουμε", "ετε", "ουν"], min: 1, label: "Gruppo 1 · -ω, -εις, -ει, -ουμε, -ετε, -ουν", model: "m1" },
    { id: "c", e: ["ω", "εις", "ει", "ουμε", "ειτε", "ουν"], min: 1, label: "Gruppo 1 con accento sulla desinenza · -ώ, -είς, -εί, -ούμε, -είτε, -ούν", model: "m1" }, // μπορώ; stesse desinenze, ma la 5ª è -είτε (anche nei futuri: θα δείτε)
    { id: "s", e: ["ω", "ς", "ει", "με", "τε", "νε"], min: 1, label: "Desinenze brevi · -ω, -ς, -ει, -με, -τε, -νε", model: "m2" },
    { id: "p", e: ["α", "ες", "ε", "αμε", "ατε", "αν"], min: 1, label: "", model: null }
  ];
  // Per ogni tabella: se le 6 forme finiscono con le desinenze di un gruppo, restituisce quante lettere evidenziare in ciascuna riga
  function detect(rows) {
    const words = rows.map((r) => String(r[1]).trim().split(/\s+/));
    const lead = words.map((w) => { let n = 0; while (n < w.length - 1 && PARTS.has(w[n])) n++; return n; });
    if (words.some((w, i) => w.length - lead[i] !== 1)) return null; // frasi con più parole (es. «έχω φάει»): niente evidenziatura
    const last = words.map((w) => w[w.length - 1]);
    for (const set of SETS) {
      const ok = last.every((w, i) => {
        const e = set.e[i]; if (!e) return false;
        return strip(w).endsWith(e) && strip(w).length - e.length >= set.min;
      });
      if (ok) return { set, lead, ends: set.e.map((e) => e.length), accentOnEnd: hasAccent(last[0].slice(-set.e[0].length)) };
    }
    return null;
  }
  function formHTML(form, i, det) {
    if (!det) return E(form);
    const w = String(form).trim().split(/\s+/), n = det.lead[i];
    const word = w[w.length - 1], cut = word.length - det.ends[i];
    return (n ? `<span class="tt-lead">${E(w.slice(0, n).join(" "))} </span>` : "") + `<span class="tt-stem">${E(word.slice(0, cut))}</span><span class="tt-end">${E(word.slice(cut))}</span>`;
  }
  function groupLabel(det) {
    if (!det || !det.set.label) return null;
    if (det.set.id === "c" && !det.accentOnEnd) return null; // stessa forma ma senza accento sulla desinenza: è un tempo di un altro tipo (es. futuro), non il gruppo
    return { text: det.set.label, model: det.set.model };
  }

  function hintFor(t) {
    const s = t.sub.toLowerCase();
    if (t.label === "Presente") return "";
    if (t.label === "Passato") return s.includes("aoristo") ? "Aoristo: azione conclusa, come il passato prossimo italiano (ho fatto, sono andato)." : "Imperfetto: azione abituale o in corso nel passato (avevo, ero, potevo).";
    if (t.label === "Futuro") return "Futuro: θα + forma del verbo. Il θα resta uguale per tutte le persone.";
    if (t.label === "Condizionale") return "Condizionale (cortesia e desideri): θα + imperfetto.";
    if (t.label === "Negativa") return "Negazione: δεν davanti al verbo.";
    if (t.label === "Pass. prossimo") return "Passato prossimo: έχω + forma invariabile del verbo (έχω φάει = ho mangiato).";
    return "";
  }

  // ---------- Stato ----------
  let st = { mode: "verbi", verb: "είμαι", tense: "Presente", hide: false };
  try { const d = JSON.parse(localStorage.getItem(KEY) || "null"); if (d && typeof d === "object") st = Object.assign(st, { verb: String(d.verb || st.verb), tense: String(d.tense || st.tense), hide: !!d.hide }); } catch (e) { /* si riparte dai valori di base */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ verb: st.verb, tense: st.tense, hide: st.hide })); } catch (e) { /* memoria del browser bloccata: non è grave */ } };
  const findVerb = (k) => verbs().find((v) => v.k === k) || verbs()[0];

  // ---------- Schermate ----------
  function rowsHTML(rows, det) {
    return rows.map((r, i) => `<div class="vb-r conj tt-row" data-tt="row"><span class="vb-who">${E(r[0])}</span><span class="vb-gr"><b class="tt-g">${formHTML(r[1], i, det)}</b><i class="tt-g">${E(r[2])}</i></span><button class="vb-sp" data-tt="say" data-t="${E(r[1])}" aria-label="Ascolta ${E(r[1])}">🔊</button><p class="vb-it">${E(r[3])}</p></div>`).join("");
  }
  function verbView() {
    const v = findVerb(st.verb);
    if (!v.tenses.some((t) => t.label === st.tense)) st.tense = v.tenses[0].label;
    const t = v.tenses.find((x) => x.label === st.tense), det = detect(t.rows);
    const gl = t.label === "Presente" ? groupLabel(det) : null, hint = hintFor(t);
    const list = verbs().filter((x) => !x.model), models = verbs().filter((x) => x.model);
    const chip = (x) => `<button class="tt-chip${x.k === v.k ? " on" : ""}" data-tt="verb" data-k="${E(x.k)}"><b>${E(x.label || x.k)}</b><small>${E(x.it)}</small></button>`;
    return `<div class="tt-chips" role="tablist" aria-label="Verbi">${list.map(chip).join("")}<span class="tt-sep" aria-hidden="true">Modelli</span>${models.map(chip).join("")}</div>
      <h2 class="tt-vh"><span class="tt-vg">${E(v.label || v.k)}</span><span class="tt-vi">${E(v.it)}</span></h2>
      <div class="tt-tabs" role="tablist" aria-label="Tempi">${v.tenses.map((x) => `<button class="tt-tab${x.label === t.label ? " on" : ""}" data-tt="tense" data-l="${E(x.label)}">${E(x.label)}</button>`).join("")}</div>
      <p class="tt-cap">${E(t.sub ? t.sub.charAt(0).toUpperCase() + t.sub.slice(1) : t.label)}</p>
      <div class="tt-tools"><button class="vb-mini" data-tt="all">▶ Ascolta tutta la tabella</button><button class="vb-mini${st.hide ? " on" : ""}" data-tt="hide" aria-pressed="${st.hide}">${st.hide ? "Mostra il greco" : "Nascondi il greco"}</button></div>
      <div class="tt-table${st.hide ? " tt-hide" : ""}">${rowsHTML(t.rows, det)}</div>
      ${st.hide ? `<p class="tt-hint">Prova a dire la forma a voce, poi tocca la riga per controllare.</p>` : ""}
      ${det ? `<p class="tt-legend"><span class="tt-end">Evidenziato</span> = la desinenza, cioè la parte che cambia con la persona.</p>` : ""}
      ${gl ? `<div class="vb-note"><span>ℹ️</span><div>${E(gl.text)}${gl.model ? ` <button class="vb-mini" data-tt="model" data-id="${gl.model}">Vedi il modello</button>` : ""}</div></div>` : ""}
      ${hint ? `<div class="vb-note tip"><span>💡</span><div>${E(hint)}</div></div>` : ""}`;
  }
  function modelsView() {
    return `<p class="vb-lead">I verbi greci si coniugano in pochi gruppi. Impara un verbo modello per gruppo: gli altri verbi dello stesso gruppo si comportano allo stesso modo.</p>` + MODELS.map((m) => {
      const t = m.verb.tenses[0], det = detect(t.rows);
      return `<section class="tt-card" id="${m.id}">
        <p class="vb-kicker">${E(m.kicker)}</p>
        <h3 class="tt-mh"><span class="tt-vg">${E(m.verb.k)}</span><span class="tt-vi">${E(m.verb.it)}</span></h3>
        <p class="vb-p">${E(m.text)}</p>
        <div class="tt-ends">${m.ends.map((e) => `<span class="tt-end">${E(e)}</span>`).join("")}</div>
        <div class="tt-table">${rowsHTML(t.rows, det)}</div>
        <p class="tt-cap">Altri verbi dello stesso gruppo</p>
        <div class="tt-ex">${m.examples.map((x) => `<button class="tt-exb" data-tt="say" data-t="${E(x[0])}"><b>${E(x[0])}</b><small>${E(x[1])}</small></button>`).join("")}</div>
        ${m.note ? `<p class="tt-hint">${E(m.note)}</p>` : ""}
        <button class="vb-wide" data-tt="open" data-k="${E(m.verb.k)}"><b>Tutti i tempi di ${E(m.verb.k)}</b><small>presente, passato e futuro</small></button>
      </section>`;
    }).join("");
  }

  function render() {
    view.innerHTML = `<div class="vb tt">
      <button class="vb-back" data-tt="home">‹ Home</button>
      <h1>Tabelle dei verbi <small>solo consultazione: tempi, pronomi, pronuncia e audio</small></h1>
      <div class="tt-seg" role="tablist"><button class="${st.mode === "verbi" ? "on" : ""}" data-tt="mode" data-m="verbi">Verbi</button><button class="${st.mode === "modelli" ? "on" : ""}" data-tt="mode" data-m="modelli">Modelli</button></div>
      ${st.mode === "verbi" ? verbView() : modelsView()}
    </div>`;
    const root = view.querySelector(".tt");
    root.addEventListener("click", onClick);
    const on = root.querySelector(".tt-chip.on"); if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest", inline: "center" });
  }
  function onClick(e) {
    const el = e.target.closest("[data-tt]"); if (!el) return;
    e.stopPropagation(); // la schermata delle lezioni (verbi.js) ascolta i click su tutta la vista: questi sono solo nostri
    const a = el.dataset.tt;
    if (a === "say") return say(el.dataset.t);
    if (a === "home") return go("home");
    if (a === "mode") { st.mode = el.dataset.m; render(); return window.scrollTo(0, 0); }
    if (a === "verb") { st.verb = el.dataset.k; st.tense = "Presente"; save(); render(); return; }
    if (a === "tense") { st.tense = el.dataset.l; save(); render(); return; }
    if (a === "hide") { st.hide = !st.hide; save(); render(); return; }
    if (a === "all") { const v = findVerb(st.verb), t = v.tenses.find((x) => x.label === st.tense); return sayAll(t.rows.map((r) => r[1])); }
    if (a === "open") { st.mode = "verbi"; st.verb = el.dataset.k; st.tense = "Presente"; save(); render(); return window.scrollTo(0, 0); }
    if (a === "model") { st.mode = "modelli"; render(); const c = document.getElementById(el.dataset.id); if (c) c.scrollIntoView({ block: "start" }); return; }
    if (a === "row") { if (e.target.closest("button")) return; el.classList.toggle("rev"); }
  }

  const open = () => { render(); window.scrollTo(0, 0); };

  // ---------- Verbi modello (dati nuovi) ----------
  const P6 = ["εγώ", "εσύ", "αυτός / αυτή / αυτό", "εμείς", "εσείς", "αυτοί / αυτές / αυτά"];
  const mk = (forms, pron, it) => forms.map((f, i) => [P6[i], f, pron[i], it[i]]);
  const MODELS = [
    {
      id: "m1", kicker: "Modello 1 · il gruppo più numeroso",
      verb: {
        k: "λύνω", it: "sciogliere, risolvere", tenses: [
          { label: "Presente", sub: "presente", rows: mk(["λύνω", "λύνεις", "λύνει", "λύνουμε", "λύνετε", "λύνουν"], ["lìno", "lìnis", "lìni", "lìnume", "lìnete", "lìnun"], ["io risolvo", "tu risolvi", "lui / lei risolve", "noi risolviamo", "voi risolvete", "loro risolvono"]) },
          { label: "Passato", sub: "passato (aoristo)", rows: mk(["έλυσα", "έλυσες", "έλυσε", "λύσαμε", "λύσατε", "έλυσαν"], ["èlisa", "èlises", "èlise", "lìsame", "lìsate", "èlisan"], ["io ho risolto", "tu hai risolto", "lui / lei ha risolto", "noi abbiamo risolto", "voi avete risolto", "loro hanno risolto"]) },
          { label: "Futuro", sub: "futuro", rows: mk(["θα λύσω", "θα λύσεις", "θα λύσει", "θα λύσουμε", "θα λύσετε", "θα λύσουν"], ["tha lìso", "tha lìsis", "tha lìsi", "tha lìsume", "tha lìsete", "tha lìsun"], ["io risolverò", "tu risolverai", "lui / lei risolverà", "noi risolveremo", "voi risolverete", "loro risolveranno"]) }
        ]
      },
      text: "Si toglie la desinenza -ω e si aggiungono sempre le stesse sei. L'accento di solito resta sulla stessa sillaba del tema (λύνω, λύνεις, λύνουμε).",
      ends: ["-ω", "-εις", "-ει", "-ουμε", "-ετε", "-ουν"],
      examples: [["κάνω", "fare"], ["βλέπω", "vedere"], ["πίνω", "bere"], ["θέλω", "volere"], ["έχω", "avere"], ["ξέρω", "sapere"], ["γράφω", "scrivere"], ["παίζω", "giocare"], ["μένω", "restare, abitare"], ["δουλεύω", "lavorare"]],
      note: "Esiste una variante con l'accento sulla desinenza: μπορώ, μπορείς, μπορεί, μπορούμε, μπορείτε, μπορούν (anche οδηγώ, guidare)."
    },
    {
      id: "m2", kicker: "Modello 2 · verbi in -άω",
      verb: {
        k: "αγαπάω", it: "amare", tenses: [
          { label: "Presente", sub: "presente", rows: mk(["αγαπάω", "αγαπάς", "αγαπάει", "αγαπάμε", "αγαπάτε", "αγαπάνε"], ["agapào", "agapàs", "agapài", "agapàme", "agapàte", "agapàne"], ["io amo", "tu ami", "lui / lei ama", "noi amiamo", "voi amate", "loro amano"]) },
          { label: "Passato", sub: "passato (aoristo)", rows: mk(["αγάπησα", "αγάπησες", "αγάπησε", "αγαπήσαμε", "αγαπήσατε", "αγάπησαν"], ["agàpisa", "agàpises", "agàpise", "agapìsame", "agapìsate", "agàpisan"], ["io ho amato", "tu hai amato", "lui / lei ha amato", "noi abbiamo amato", "voi avete amato", "loro hanno amato"]) },
          { label: "Futuro", sub: "futuro", rows: mk(["θα αγαπήσω", "θα αγαπήσεις", "θα αγαπήσει", "θα αγαπήσουμε", "θα αγαπήσετε", "θα αγαπήσουν"], ["tha agapìso", "tha agapìsis", "tha agapìsi", "tha agapìsume", "tha agapìsete", "tha agapìsun"], ["io amerò", "tu amerai", "lui / lei amerà", "noi ameremo", "voi amerete", "loro ameranno"]) }
        ]
      },
      text: "La vocale -α- resta in tutte le persone e l'accento cade sempre sulla desinenza: -άω, -άς, -άει, -άμε, -άτε, -άνε.",
      ends: ["-άω", "-άς", "-άει", "-άμε", "-άτε", "-άνε"],
      examples: [["μιλάω", "parlare"], ["ρωτάω", "chiedere"], ["περπατάω", "camminare"], ["κοιτάω", "guardare"], ["πεινάω", "avere fame"], ["διψάω", "avere sete"]],
      note: "πάω, λέω e τρώω hanno desinenze brevi simili (-ω, -ς, -ει, -με, -τε, -νε), ma il loro tema è irregolare."
    },
    {
      id: "m3", kicker: "Modello 3 · verbi in -ομαι",
      verb: { k: "έρχομαι", it: "venire", tenses: [] },
      text: "Sono verbi con forma «medio-passiva»: in italiano si traducono con un verbo normale. Le desinenze sono -ομαι, -εσαι, -εται, -όμαστε, -εστε, -ονται; nella 4ª persona l'accento si sposta (ερχόμαστε).",
      ends: ["-ομαι", "-εσαι", "-εται", "-όμαστε", "-εστε", "-ονται"],
      examples: [["χρειάζομαι", "aver bisogno"], ["σκέφτομαι", "pensare"], ["εργάζομαι", "lavorare"], ["αισθάνομαι", "sentirsi"], ["γίνομαι", "diventare"], ["δέχομαι", "accettare"]],
      note: ""
    }
  ];
  // Il modello 3 riusa le tabelle di έρχομαι già presenti nell'app (così pronuncia e traduzioni restano quelle delle lezioni)
  const fillM3 = () => {
    const D = window.VerbiData, out = [];
    (D ? D.sections : []).forEach((s) => s.lessons.forEach((l) => (l.blocks || []).forEach((b) => {
      if (b.k !== "table" || b.kind !== "conj" || !b.title.startsWith("έρχομαι")) return;
      const parts = b.title.split(" · "), sub = (parts[1] || "").trim(), label = tabLabel(parts[0].trim(), sub);
      if (!out.some((t) => t.label === label)) out.push({ label, sub, rows: b.rows });
    })));
    out.sort((a, b) => (RANK[a.label] ?? 6) - (RANK[b.label] ?? 6));
    MODELS[2].verb.tenses = out;
  };
  fillM3();
  // se per qualche motivo le tabelle di έρχομαι non ci sono, il modello 3 non appare
  if (!MODELS[2].verb.tenses.length) MODELS.pop();

  return { open };
})();
