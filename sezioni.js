// Due sezioni dalla Home: articoli (nominativo e accusativo) · domande, luogo e tempo
(function () {
  // [genere, nom. sing., acc. sing., nom. plur., acc. plur., italiano]
  const NOUNS = `m,φίλος,φίλο,φίλοι,φίλους,amico
m,σκύλος,σκύλο,σκύλοι,σκύλους,cane
m,δρόμος,δρόμο,δρόμοι,δρόμους,strada
m,άντρας,άντρα,άντρες,άντρες,uomo
m,πατέρας,πατέρα,πατέρες,πατέρες,padre
m,καφές,καφέ,καφέδες,καφέδες,caffè
f,γυναίκα,γυναίκα,γυναίκες,γυναίκες,donna
f,πόρτα,πόρτα,πόρτες,πόρτες,porta
f,κόρη,κόρη,κόρες,κόρες,figlia
f,αδελφή,αδελφή,αδελφές,αδελφές,sorella
f,τσάντα,τσάντα,τσάντες,τσάντες,borsa
f,μητέρα,μητέρα,μητέρες,μητέρες,madre
n,παιδί,παιδί,παιδιά,παιδιά,bambino
n,βιβλίο,βιβλίο,βιβλία,βιβλία,libro
n,σπίτι,σπίτι,σπίτια,σπίτια,casa
n,τραπέζι,τραπέζι,τραπέζια,τραπέζια,tavolo
n,αυτοκίνητο,αυτοκίνητο,αυτοκίνητα,αυτοκίνητα,automobile`.split("\n").map((r) => r.split(","));
  const G = { m: "maschile", f: "femminile", n: "neutro" };
  const keepN = (w) => /^([αάεέηήιίοόυύωώκπτξψ]|μπ|ντ|γκ|τσ|τζ)/.test(w);
  // caso: 0 nominativo, 1 accusativo · def: determinativo · pl: plurale
  const art = (n, def, acc, pl) => {
    const g = n[0];
    if (!def) return g === "m" ? (acc ? "έναν" : "ένας") : g === "f" ? "μια" : "ένα";
    if (pl) return g === "n" ? "τα" : acc ? (g === "m" ? "τους" : "τις") : "οι";
    if (g === "n") return "το";
    if (g === "m") return acc ? "τον" : "ο";
    return acc ? (keepN(n[2]) ? "την" : "τη") : "η";
  };
  const table = (head, rows) => `<div class="scroll"><table class="conj"><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const H = ["", "maschile", "femminile", "neutro"];
  const STEPS = [ // [id, titolo, [def, acc, pl][], spiegazione, tabella]
    ["a1", "Determinativi: nominativo singolare", [[1, 0, 0]], "Il nominativo è il caso del soggetto: chi fa o è qualcosa.", table(H, [["il / la", "ο", "η", "το"]])],
    ["a2", "Determinativi: nominativo plurale", [[1, 0, 1]], "Maschile e femminile hanno lo stesso articolo: οι.", table(H, [["i / gli / le", "οι", "οι", "τα"]])],
    ["a3", "Determinativi: accusativo singolare", [[1, 1, 0]], "L’accusativo è il complemento oggetto. Il femminile tiene la ν (την) davanti a vocale e a κ, π, τ, ξ, ψ, μπ, ντ, γκ, τσ, τζ; altrimenti è τη. Il neutro non cambia.", table(H, [["il / la", "τον", "τη(ν)", "το"]])],
    ["a4", "Determinativi: accusativo plurale", [[1, 1, 1]], "Cambiano maschile e femminile, il neutro resta τα.", table(H, [["i / gli / le", "τους", "τις", "τα"]])],
    ["a5", "Indeterminativi: nominativo", [[0, 0, 0]], "Esistono solo al singolare.", table(H, [["un / una", "ένας", "μια", "ένα"]])],
    ["a6", "Indeterminativi: accusativo", [[0, 1, 0]], "Cambia solo il maschile: ένας diventa έναν.", table(H, [["un / una", "έναν", "μια", "ένα"]])],
    ["a7", "Tutto mischiato", [[1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [0, 0, 0], [0, 1, 0]], "Prima chiediti: è soggetto o oggetto? Poi genere e numero.", ""],
  ];
  const artQ = (forms) => {
    const [def, acc, pl] = shuffle(forms)[0], n = shuffle(NOUNS)[0], a = art(n, def, acc, pl);
    const word = n[1 + (pl ? 2 : 0) + (acc ? 1 : 0)];
    const subj = def ? "" : { m: "Αυτός είναι ", f: "Αυτή είναι ", n: "Αυτό είναι " }[n[0]];
    const frame = (x) => acc ? `Βλέπω ${x} ${word}.` : def ? `${x[0] === "_" ? x : x[0].toUpperCase() + x.slice(1)} ${word} ${pl ? "είναι" : "είναι"} εδώ.` : `${subj}${x} ${word}.`;
    const all = def ? ["ο", "η", "το", "οι", "τα", "τον", "τη", "την", "τους", "τις"] : ["ένας", "έναν", "ένα", "μια"];
    return { prompt: "Quale articolo manca?", main: frame("___"), sub: n[5], sm: true,
      opts: shuffle([a, ...shuffle(all.filter((x) => x !== a)).slice(0, 3)]), ans: a, say: frame(a),
      after: `<b>${a} ${word}</b><br><small>${G[n[0]]} · ${acc ? "accusativo" : "nominativo"} · ${pl ? "plurale" : "singolare"}</small>` };
  };

  // [greco, pronuncia, italiano, esempio, traduzione]
  const P = (s) => s.split("\n").map((r) => r.split("|"));
  const GROUPS = [
    ["d1", "Fare domande", "In greco il punto di domanda si scrive «;». Πού (dove) e πως (che) si distinguono da που e πώς solo per l’accento.", P(`πού|pu|dove|Πού είναι το μουσείο;|Dov’è il museo?
τι|ti|che cosa|Τι θέλεις;|Che cosa vuoi?
ποιος|pios|chi|Ποιος είναι αυτός;|Chi è lui?
πότε|póte|quando|Πότε φεύγεις;|Quando parti?
πώς|pos|come|Πώς σε λένε;|Come ti chiami?
πόσο|póso|quanto|Πόσο κάνει;|Quanto costa?
γιατί|yatí|perché|Γιατί γελάς;|Perché ridi?`)],
    ["d2", "Dove si trova (1)", "Questi avverbi prendono spesso από o σε: πίσω από το σπίτι (dietro la casa), δίπλα στην πόρτα (accanto alla porta).", P(`μπροστά|brostá|davanti, avanti|Είμαι μπροστά από το σπίτι.|Sono davanti alla casa.
πίσω|píso|dietro|Ο σκύλος είναι πίσω από την πόρτα.|Il cane è dietro la porta.
δίπλα|dhípla|accanto|Κάθομαι δίπλα στον πατέρα μου.|Siedo accanto a mio padre.
πάνω|páno|sopra|Το βιβλίο είναι πάνω στο τραπέζι.|Il libro è sopra il tavolo.
κάτω|káto|sotto|Η γάτα είναι κάτω από την καρέκλα.|Il gatto è sotto la sedia.
μέσα|mésa|dentro|Το κλειδί είναι μέσα στην τσάντα.|La chiave è dentro la borsa.
έξω|ékso|fuori|Τα παιδιά είναι έξω.|I bambini sono fuori.`)],
    ["d3", "Dove si trova (2)", "Εδώ e εκεί da soli, gli altri di solito con σε o από.", P(`εδώ|edhó|qui|Έλα εδώ.|Vieni qui.
εκεί|ekí|lì|Το ταξί είναι εκεί.|Il taxi è lì.
κοντά|kondá|vicino|Μένω κοντά στη θάλασσα.|Abito vicino al mare.
μακριά|makriá|lontano|Το σχολείο είναι μακριά.|La scuola è lontana.
δεξιά|dheksiá|a destra|Στρίψτε δεξιά.|Girate a destra.
αριστερά|aristerá|a sinistra|Η τράπεζα είναι αριστερά.|La banca è a sinistra.
ανάμεσα|anámesa|in mezzo, tra|Κάθομαι ανάμεσα στους φίλους μου.|Siedo tra i miei amici.
απέναντι|apénandi|di fronte|Το καφέ είναι απέναντι.|Il bar è di fronte.`)],
    ["d4", "Quando", "Attenzione all’accento: πότε = quando, ποτέ = mai.", P(`τώρα|tóra|adesso|Φεύγω τώρα.|Parto adesso.
μετά|metá|dopo|Θα φάμε μετά.|Mangeremo dopo.
πριν|prin|prima|Έλα πριν το βράδυ.|Vieni prima di sera.
σήμερα|símera|oggi|Σήμερα δουλεύω.|Oggi lavoro.
αύριο|ávrio|domani|Τα λέμε αύριο.|Ci vediamo domani.
χθες|hthes|ieri|Χθες ήμουν στο σπίτι.|Ieri ero a casa.
πάντα|pánda|sempre|Πίνω πάντα καφέ.|Bevo sempre caffè.
ποτέ|poté|mai|Δεν καπνίζω ποτέ.|Non fumo mai.`)],
  ];
  const wordQ = (pool) => {
    const w = shuffle(pool)[0], others = shuffle(pool.filter((x) => x !== w)).slice(0, 3), kind = Math.floor(Math.random() * 4);
    const col = kind === 1 || kind === 2 ? 2 : 0, ans = kind === 3 ? w[0] : w[col];
    const re = new RegExp(`(^|\\s)${w[0]}(?=[\\s.;,]|$)`, "i");
    const main = [w[2], w[0], "🔊 Ascolta", w[3].replace(re, "$1___")][kind];
    return { prompt: ["Come si dice in greco?", "Che cosa significa?", "Ascolta e scegli il significato", "Completa la frase"][kind],
      main, sub: kind === 3 ? w[4] : "", sm: kind === 3, spk: kind === 1 || kind === 2 ? w[0] : "", auto: kind === 2,
      opts: shuffle([ans, ...others.map((x) => x[col])]), ans, say: kind === 3 ? w[3] : w[0],
      after: `<b>${esc(w[0])}</b> (${w[1]}) = ${esc(w[2])}<br><small>${esc(w[3])} · ${esc(w[4])}</small>` };
  };

  // ---------- Schermate ----------
  const make = (f, n) => Array.from({ length: n }, f);
  const passed = () => (state.sez = state.sez || {});
  function endless(title, f, back) {
    let asked = 0, right = 0;
    runTest(make(f, 10), { title: "∞ " + title, more: () => make(f, 10), onAnswer: (q, ok) => { asked++; if (ok) right++; },
      onExit: () => { if (asked) toast(`${right} giuste su ${asked}`); back(); } });
  }
  function lesson(id, title, html, f, back, says) {
    view.innerHTML = `<button class="back" id="bk">← Indietro</button><h1>${title}</h1>${html}
      <button class="big" id="go">Inizia il test <span>12 domande · serve l’80%</span></button><button class="big alt" id="inf">∞ Test infinito su questa parte</button>`;
    const here = () => lesson(id, title, html, f, back, says);
    $("#bk").onclick = back;
    view.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => speak(says[+b.dataset.k])));
    $("#go").onclick = () => runTest(make(f, 12), { title, repeat: false, onExit: here, onEnd: ({ score, total }) => {
      const pct = Math.round((score / total) * 100);
      if (pct >= 80) { passed()[id] = 1; save(); }
      toast(`${pct}% · ${pct >= 80 ? "superato ✓" : "riprova"}`); (pct >= 80 ? back : here)();
    } });
    $("#inf").onclick = () => endless(title, f, here);
    window.scrollTo(0, 0);
  }
  function list(title, hint, items, all, open) {
    view.innerHTML = `<button class="back" id="bk">← Home</button><h1>${title}</h1><p class="note">${hint}</p>` +
      items.map((s, i) => `<button class="unit ${passed()[s[0]] ? "fin" : ""}" data-i="${i}"><span class="ub">${passed()[s[0]] ? "✓" : i + 1}</span><span><b>${s[1]}</b></span><i>›</i></button>`).join("") +
      `<button class="big" id="all">∞ Test infinito su tutto</button>`;
    $("#bk").onclick = () => go("home");
    view.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => open(+b.dataset.i)));
    $("#all").onclick = all;
    window.scrollTo(0, 0);
  }
  function openArticles() {
    list("Articoli", "Segui i passi in ordine, poi allenati all’infinito.", STEPS,
      () => endless("Articoli", () => artQ(STEPS[6][2]), openArticles),
      (i) => { const [id, t, forms, text, tab] = STEPS[i]; lesson(id, t, `<p class="note">${text}</p>${tab}`, () => artQ(forms), openArticles, []); });
  }
  function openWords() {
    const every = GROUPS.flatMap((g) => g[3]);
    list("Come si dice…?", "Domande, posizioni e tempo.", GROUPS,
      () => endless("Come si dice", () => wordQ(every), openWords),
      (i) => { const [id, t, text, ws] = GROUPS[i];
        lesson(id, t, `<p class="note">${text}</p><div class="words">${ws.map((w, k) => `<button class="wr" data-k="${k}"><span class="g">${w[0]}</span><span class="p">${w[1]}</span><span class="i">${w[2]}<br><small>${w[3]}</small></span><u>🔊</u></button>`).join("")}</div>`,
          () => wordQ(ws), openWords, ws.map((w) => `${w[0]}. ${w[3]}`)); });
  }

  // ---------- Preposizioni con l’articolo ----------
  // genere, acc. sing., acc. plur., italiano sing., italiano plur.
  const rows = (s) => s.split("\n").map((r) => r.split(",")).map(([g, s1, p1, i1, i2]) => ({ n: [g, "", s1, "", p1], it: [i1, i2] }));
  const PLACES = rows(`m,σταθμό,σταθμούς,la stazione,le stazioni
m,κήπο,κήπους,il giardino,i giardini
f,παραλία,παραλίες,la spiaggia,le spiagge
f,πλατεία,πλατείες,la piazza,le piazze
f,τράπεζα,τράπεζες,la banca,le banche
n,μουσείο,μουσεία,il museo,i musei
n,νοσοκομείο,νοσοκομεία,l’ospedale,gli ospedali`);
  const THINGS = rows(`m,καναπέ,καναπέδες,il divano,i divani
m,τοίχο,τοίχους,il muro,i muri
f,καρέκλα,καρέκλες,la sedia,le sedie
f,στέγη,στέγες,il tetto,i tetti
n,τραπέζι,τραπέζια,il tavolo,i tavoli
n,κρεβάτι,κρεβάτια,il letto,i letti`);
  const PEOPLE = rows(`m,φίλο,φίλους,l’amico,gli amici
m,δάσκαλο,δασκάλους,il maestro,i maestri
f,μητέρα,μητέρες,la madre,le madri
f,αδελφή,αδελφές,la sorella,le sorelle
n,παιδί,παιδιά,il bambino,i bambini`);
  const END = { il: "l", lo: "llo", la: "lla", "l’": "ll’", i: "i", gli: "gli", le: "lle" };
  const itPrep = (p, noun) => {
    const [, a, rest] = noun.match(/^(l’|il |lo |la |i |gli |le )(.*)$/), k = a.trim();
    if (p === "con" || p === "per") return `${p} ${a}${rest}`;
    return `${p === "in" ? "ne" : p}${END[k]}${k === "l’" ? "" : " "}${rest}`;
  };
  const FR = { // prep. italiana: greco prima dell’articolo, inizio frase greca e italiana, parole
    a: ["σ", "Πάω", "Vado", PLACES], su: ["πάνω σ", "Η γάτα είναι", "Il gatto è", THINGS],
    da: ["από ", "Έρχομαι", "Vengo", PLACES], con: ["με ", "Μιλάω", "Parlo", PEOPLE], per: ["για ", "Το δώρο είναι", "Il regalo è", PEOPLE],
  };
  const prepQ = (preps, plurals) => {
    const p = shuffle(preps)[0], pl = shuffle(plurals)[0], [pre, gr, it, pool] = FR[p], x = shuffle(pool)[0];
    const word = x.n[pl ? 4 : 2], ans = pre + art(x.n, 1, 1, pl);
    const all = ["τον", "τη", "την", "το", "τους", "τις", "τα"].map((t) => pre + t);
    const said = `${gr} ${ans} ${word}.`;
    return { prompt: "Completa la frase", main: `${gr} ___ ${word}.`, sub: `${it} ${itPrep(p, x.it[pl])}.`, sm: true,
      opts: shuffle([ans, ...shuffle(all.filter((o) => o !== ans)).slice(0, 3)]), ans, say: said,
      after: `<b>${said}</b><br><small>${G[x.n[0]]} · ${pl ? "plurale" : "singolare"}</small>` };
  };
  const SG = ["", "maschile", "femminile", "neutro"];
  const PSTEPS = [ // [id, titolo, preposizioni, plurali, spiegazione, tabella]
    ["p1", "Al, allo, alla (e nel, nella)", ["a"], [0], "σε vuol dire «a» e «in», e si fonde con l’articolo all’accusativo: σε + τον = στον.", table(SG, [["al / nel", "στον", "στη(ν)", "στο"]])],
    ["p2", "Ai, agli, alle", ["a"], [1], "La stessa fusione al plurale.", table(SG, [["ai / alle", "στους", "στις", "στα"]])],
    ["p3", "Su, sul, sulla", ["su"], [0, 1], "«Su» è πάνω σε: πάνω + στον, στη, στο. Nel parlato spesso basta στο, ma πάνω chiarisce che è sopra.", table(SG, [["sul / sulla", "πάνω στον", "πάνω στη(ν)", "πάνω στο"], ["sui / sulle", "πάνω στους", "πάνω στις", "πάνω στα"]])],
    ["p4", "Da, dal, dalla", ["da"], [0, 1], "από non si fonde: resta staccata dall’articolo.", table(SG, [["dal / dalla", "από τον", "από τη(ν)", "από το"], ["dai / dalle", "από τους", "από τις", "από τα"]])],
    ["p5", "Con e per", ["con", "per"], [0, 1], "με = con, για = per. Anche loro vogliono l’accusativo.", table(SG, [["con il / la", "με τον", "με τη(ν)", "με το"], ["per il / la", "για τον", "για τη(ν)", "για το"]])],
    ["p6", "Tutto mischiato", ["a", "su", "da", "con", "per"], [0, 1], "Prima scegli la preposizione, poi genere e numero.", ""],
  ];
  function openPreps() {
    list("Preposizioni", "A, su, da, con, per insieme all’articolo.", PSTEPS,
      () => endless("Preposizioni", () => prepQ(PSTEPS[5][2], [0, 1]), openPreps),
      (i) => { const [id, t, preps, pls, text, tab] = PSTEPS[i]; lesson(id, t, `<p class="note">${text}</p>${tab}`, () => prepQ(preps, pls), openPreps, []); });
  }

  // Tutto quello che queste sezioni possono pronunciare (lo usa genera_lista.js per creare gli mp3)
  window.SezioniTesti = () => {
    const out = [];
    NOUNS.forEach((n) => STEPS[6][2].forEach(([def, acc, pl]) => {
      const a = art(n, def, acc, pl), w = n[1 + (pl ? 2 : 0) + (acc ? 1 : 0)];
      const subj = def ? "" : { m: "Αυτός είναι ", f: "Αυτή είναι ", n: "Αυτό είναι " }[n[0]];
      out.push(acc ? `Βλέπω ${a} ${w}.` : def ? `${a[0].toUpperCase() + a.slice(1)} ${w} είναι εδώ.` : `${subj}${a} ${w}.`);
    }));
    GROUPS.forEach((g) => g[3].forEach((w) => out.push(w[0], w[3], `${w[0]}. ${w[3]}`)));
    Object.values(FR).forEach(([pre, gr, , pool]) => pool.forEach((x) => [0, 1].forEach((pl) => out.push(`${gr} ${pre}${art(x.n, 1, 1, pl)} ${x.n[pl ? 4 : 2]}.`))));
    return out;
  };

  const baseHome = renderHome;
  renderHome = function () {
    baseHome();
    const tiles = view.querySelector(".tiles");
    if (!tiles) return;
    tiles.insertAdjacentHTML("beforeend", `<button class="tile2" id="goArt"><i>ο η το</i><b>Articoli</b><span>nominativo e accusativo</span></button><button class="tile2" id="goAsk"><i>;</i><b>Come si dice…?</b><span>dove, chi, quando, dietro, sopra</span></button>`);
    tiles.insertAdjacentHTML("beforeend", `<button class="tile2" id="goPrep" style="grid-column:1 / -1"><i>στο</i><b>Preposizioni</b><span>al, alla, sul, sulla, dal, con</span></button>`);
    $("#goPrep").onclick = openPreps;
    $("#goArt").onclick = openArticles;
    $("#goAsk").onclick = openWords;
  };
})();