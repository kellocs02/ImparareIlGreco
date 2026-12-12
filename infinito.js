// Modalità infinita: cicli di 5 parole nuove da studiare e 5 domande per metterle alla prova,
// ogni 20 parole un ripasso generale di 25 domande, poi le statistiche della sessione.
// Ogni risposta passa da grade(), la stessa funzione usata in tutta l'app: le parole sbagliate
// finiscono quindi nel ripasso a scatole e tra le parole ostiche, come qualunque altro errore.
(function () {
  const CYCLE = 5;      // parole per ogni fase di studio/test
  const GOAL_WORDS = 20; // dopo quante parole parte il ripasso generale
  const RECAP_N = 25;    // domande del ripasso generale

  function wrongOpts(w, field, n) {
    const seen = new Set([norm(w[field])]), out = [];
    for (const c of shuffle(WORDS)) {
      if (out.length >= n) break;
      const k = norm(c[field]);
      if (!k || seen.has(k) || c.id === w.id) continue;
      seen.add(k); out.push(c[field]);
    }
    return out;
  }

  // Memoria tra una sessione e l'altra: le parole viste di recente non tornano subito, anche se premi «Un'altra sessione».
  const RECENT_KEY = "inf-recent-v1";
  const loadRecent = () => { try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch (e) { return []; } };
  const saveRecent = (ids) => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(-400))); } catch (e) { /* memoria del browser bloccata: non è grave */ } };
  const tierOf = (w) => { const b = boxOf(w); return b >= 3 ? 2 : b >= 1 ? 1 : 0; }; // 0 = nuova o da rifare, 1 = a metà, 2 = già imparata

  // Sceglie n parole: mai quelle già usate in questa sessione (exclude), poi in ordine di preferenza
  // 1) non viste di recente, 2) ancora da imparare prima delle già imparate, 3) mai due parole con lo stesso testo greco.
  function pickWords(n, exclude) {
    const recent = loadRecent(), keep = Math.floor(WORDS.length * 0.6); // «di recente» = circa il 60% del mazzo
    const recentSet = new Set(recent.slice(-keep));
    const usedGr = new Set([...exclude].map((id) => { const w = WORDS.find((x) => x.id === id); return w ? norm(w.gr) : id; }));
    const take = [], takenGr = new Set(usedGr);
    const fill = (cands) => {
      for (const w of cands) {
        if (take.length >= n) break;
        const k = norm(w.gr); if (takenGr.has(k) || take.includes(w)) continue;
        takenGr.add(k); take.push(w);
      }
    };
    const fresh = shuffle(WORDS.filter((w) => !exclude.has(w.id) && !recentSet.has(w.id)));
    fill(fresh.map((w, i) => ({ w, i })).sort((a, b) => tierOf(a.w) - tierOf(b.w) || a.i - b.i).map((x) => x.w));
    if (take.length < n) { // mazzo piccolo: si riprendono prima le parole viste meno di recente
      const old = recent.filter((id) => recentSet.has(id)).map((id) => WORDS.find((x) => x.id === id)).filter((w) => w && !exclude.has(w.id));
      fill(old);
    }
    if (take.length < n) fill(shuffle(WORDS.filter((w) => !exclude.has(w.id)))); // ultima spiaggia
    if (take.length < n) { takenGr.clear(); fill(shuffle(WORDS)); }
    return take.slice(0, n);
  }

  // pesca n parole e le segna tra quelle viste di recente (anche per le sessioni successive)
  function drawWords(n, exclude) {
    const ws = pickWords(n, exclude);
    saveRecent(loadRecent().filter((id) => !ws.some((w) => w.id === id)).concat(ws.map((w) => w.id)));
    return ws;
  }

  // ---------- Sessione ----------
  function startInfinite() {
    const seen = new Set();   // id delle parole già usate in questa sessione (si azzera se il mazzo finisce)
    const covered = [];       // le parole di questa sessione, nell'ordine in cui sono arrivate
    let asked = 0, wrong = 0;
    const wrongWords = new Map(); // id -> parola, quelle sbagliate almeno una volta

    const grab = (n) => {
      if (seen.size + n > WORDS.length) seen.clear(); // mazzo esaurito: si ricomincia a pescare da tutte le parole
      const ws = drawWords(n, seen);
      ws.forEach((w) => seen.add(w.id));
      return ws;
    };

    const record = (w, ok) => {
      asked++; if (!ok) { wrong++; wrongWords.set(w.id, w); }
      grade(w, ok);
    };

    const nextCycle = () => studyPhase(grab(CYCLE));

    function studyPhase(words) {
      let i = 0;
      const show = () => {
        if (i >= words.length) return testPhase(words);
        const w = words[i];
        view.innerHTML = `<div class="qtop"><button class="back" id="bk">‹ Esci</button><span>${covered.length + i + 1} / ${GOAL_WORDS} parole</span></div>
          <p class="hint" style="margin-top:0">Studia questa parola, poi vai avanti.</p>
          <div class="card">
            <div class="gr">${esc(w.gr)}</div><div class="tr">${esc(w.tr)}</div><div class="it">${esc(w.it)}</div>
            <button class="spk" id="spk">🔊</button>
          </div>
          <button class="big" id="nx">Avanti</button>`;
        $("#bk").onclick = exitInfinite;
        $("#spk").onclick = (e) => { e.stopPropagation(); speak(w.gr); };
        speak(w.gr);
        $("#nx").onclick = () => { i++; show(); };
      };
      show();
    }

    function testPhase(words) {
      let i = 0;
      const show = () => {
        if (i >= words.length) {
          covered.push(...words);
          return covered.length >= GOAL_WORDS ? recapPhase() : nextCycle();
        }
        const w = words[i], kind = Math.random() < 0.5 ? "listen" : "read";
        const opts = shuffle([w.it, ...wrongOpts(w, "it", 3)]);
        view.innerHTML = `<div class="qtop"><span>Test · ${covered.length + i + 1} / ${GOAL_WORDS} parole</span></div>
          <div class="card q"><div class="prompt">${kind === "listen" ? "Ascolta: che parola è?" : "Che cosa significa?"}</div>
            <div class="gr">${kind === "listen" ? "🔊" : esc(w.gr)}</div>${kind === "listen" ? `<button class="spk" id="spk">🔊</button>` : ""}</div>
          <div class="opts">${opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
          <p class="fb" id="fb"></p>`;
        if (kind === "listen") { speak(w.gr); $("#spk").onclick = (e) => { e.stopPropagation(); speak(w.gr); }; }
        view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
          const ok = b.dataset.o === w.it;
          view.querySelectorAll(".opt").forEach((x) => { x.disabled = true; if (x.dataset.o === w.it) x.classList.add("ok"); });
          if (!ok) b.classList.add("bad");
          record(w, ok); speak(w.gr);
          $("#fb").innerHTML = `${ok ? "✅ Giusto!" : "❌ Era"} <b>${esc(w.gr)}</b> <i>(${esc(w.tr)})</i> = ${esc(w.it)}<button class="big" id="nx">Avanti</button>`;
          $("#nx").onclick = () => { i++; show(); };
        }));
      };
      show();
    }

    function recapPhase() {
      // ogni parola una volta; le domande in più vanno sulle parole sbagliate (poi, se servono ancora, su parole a caso)
      const extra = shuffle([...wrongWords.values()]);
      let qs = shuffle(covered);
      while (qs.length < RECAP_N) qs = qs.concat(extra.length ? extra.splice(0, RECAP_N - qs.length) : shuffle(covered).slice(0, RECAP_N - qs.length));
      qs = shuffle(qs).slice(0, RECAP_N);
      for (let k = 1; k < qs.length; k++) { // mai la stessa parola due volte di fila
        if (qs[k].id !== qs[k - 1].id) continue;
        const j = qs.findIndex((x, m) => m > k && x.id !== qs[k].id && (m + 1 >= qs.length || x.id !== qs[m + 1].id));
        if (j > k) [qs[k], qs[j]] = [qs[j], qs[k]];
      }
      let i = 0;
      const show = () => {
        if (i >= qs.length) return finish();
        const w = qs[i], kind = ["gr2it", "listen", "it2gr"][Math.floor(Math.random() * 3)];
        const field = kind === "it2gr" ? "gr" : "it";
        const opts = shuffle([w[field], ...wrongOpts(w, field, 3)]);
        const label = kind === "gr2it" ? "Che cosa significa?" : kind === "listen" ? "Ascolta: che parola è?" : "Come si dice in greco?";
        const main = kind === "gr2it" ? esc(w.gr) : kind === "listen" ? "🔊" : esc(w.it);
        view.innerHTML = `<div class="qtop"><span>Ripasso generale · ${i + 1} / ${qs.length}</span></div>
          <div class="progress"><div style="width:${(i / qs.length) * 100}%"></div></div>
          <div class="card q"><div class="prompt">${label}</div><div class="gr">${main}</div>${kind === "listen" ? `<button class="spk" id="spk">🔊</button>` : ""}</div>
          <div class="opts">${opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
          <p class="fb" id="fb"></p>`;
        if (kind === "listen") { speak(w.gr); $("#spk").onclick = (e) => { e.stopPropagation(); speak(w.gr); }; }
        view.querySelectorAll(".opt").forEach((b) => (b.onclick = () => {
          const ok = b.dataset.o === w[field];
          view.querySelectorAll(".opt").forEach((x) => { x.disabled = true; if (x.dataset.o === w[field]) x.classList.add("ok"); });
          if (!ok) b.classList.add("bad");
          record(w, ok); speak(w.gr);
          $("#fb").innerHTML = `${ok ? "✅ Giusto!" : "❌ Era"} <b>${esc(w.gr)}</b> <i>(${esc(w.tr)})</i> = ${esc(w.it)}<button class="big" id="nx">Avanti</button>`;
          $("#nx").onclick = () => { i++; show(); };
        }));
      };
      show();
    }

    function finish() {
      const ws = [...wrongWords.values()];
      view.innerHTML = `<div class="done"><div class="emoji">${wrong === 0 ? "🏆" : "📘"}</div><h2>Sessione finita</h2>
        <p>${covered.length} parole nuove · ${asked} domande · ${wrong} ${wrong === 1 ? "sbagliata" : "sbagliate"}${asked ? ` (${Math.round((1 - wrong / asked) * 100)}% corrette)` : ""}</p></div>
        ${ws.length ? `<h2>Parole da rivedere</h2><div class="words">${ws.map((w) => `<div class="wr" data-id="${esc(w.id)}"><span class="g">${esc(w.gr)}</span><span class="p">${esc(w.tr)}</span><u>🔊</u><span class="i">${esc(w.it)}</span></div>`).join("")}</div>
        <p class="hint">Sono già state messe da parte: le ritroverai anche nel ripasso e tra le parole ostiche.</p>
        <button class="big" id="rv">Ripassa queste parole ora <span>${ws.length}</span></button>` : ""}
        <button class="big${ws.length ? " alt" : ""}" id="again">Un'altra sessione</button>
        <button class="big alt" id="home">Torna alla home</button>`;
      view.querySelectorAll(".wr[data-id]").forEach((r) => (r.onclick = () => { const w = ws.find((x) => x.id === r.dataset.id); if (w) speak(w.gr); }));
      if ($("#rv")) $("#rv").onclick = () => window.reviewWords(ws);
      $("#again").onclick = startInfinite;
      $("#home").onclick = () => go("home");
    }

    nextCycle();
  }

  function exitInfinite() { go("home"); }
  window.InfinitoPick = drawWords; // usato solo dai test

  // ---------- Pulsante in Home ----------
  const baseHomeInf = renderHome;
  renderHome = function () {
    baseHomeInf();
    const tiles = view.querySelector(".tiles");
    if (tiles) {
      tiles.insertAdjacentHTML("beforeend", `<button class="tile2" id="goInf" style="grid-column:1 / -1"><i>∞</i><b>Modalità infinita</b><span>studia e mettiti alla prova, parole sempre nuove</span></button>`);
      $("#goInf").onclick = startInfinite;
      tiles.insertAdjacentHTML("beforeend", `<button class="tile2" id="goSteps" style="grid-column:1 / -1"><i>🔀</i><b>Infinita a tappe</b><span>5 sezioni che hai completato, mischiate</span></button>`);
      $("#goSteps").onclick = () => startSteps();
    }
  };
})();