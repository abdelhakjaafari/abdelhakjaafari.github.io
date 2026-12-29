// A small Kafka simulation: one topic, three partitions, one consumer group.
// Rules kept from real Kafka: a partition is read by one consumer at a time, a consumer can read
// several partitions, extra consumers wait, and a document is only done once it is fully processed.
(() => {
  const root = document.getElementById('game'); if (!root) return;
  const L = document.documentElement.lang === 'en' ? 1 : 0, T = (fr, en) => [fr, en][L];
  const PARTS = 3, WORK = 1000, REBALANCE = 800, RUSH = 30, LIMIT = 18, MAX = 4;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };

  let step = 0, phase = 'ready', group, queues, next, sent, done, pause, clock, frame = 0, last = 0;

  // ---- page
  const count = el('p', 'g-count'), title = el('h3'), say = el('p', 'g-say'), act = el('div', 'g-act'), mission = el('div', 'g-mission');
  say.setAttribute('aria-live', 'polite'); mission.append(count, title, say, act);
  const rows = Array.from({ length: PARTS }, (_, i) => {
    const row = el('div', 'g-row'), lag = el('span', 'g-lag'), lane = el('div', 'g-lane'), who = el('div', 'g-who'), face = el('b', 'g-face'), name = el('strong'), state = el('span', 'g-state'), bar = el('i');
    const label = el('div'); label.append(name, state); face.setAttribute('aria-hidden', 'true');
    const head = el('div', 'g-part'); head.append(el('strong', '', 'Partition ' + (i + 1)), lag);
    lane.setAttribute('aria-hidden', 'true'); who.append(face, label, bar); row.append(head, lane, who);
    return { row, lag, lane, who, face, name, state, bar };
  });
  const topic = el('div', 'g-topic'); const heads = el('div', 'g-heads'); heads.append(el('span'), el('span', '', T('Files d’attente dans Kafka', 'Waiting lines in Kafka')), el('span', '', T('Consommateurs', 'Consumers')));
  topic.append(heads, ...rows.map(r => r.row));
  const minus = button('−', () => resize(-1)), plus = button('+', () => resize(1)), size = el('span', 'g-size');
  minus.setAttribute('aria-label', T('Retirer un consommateur', 'Remove a consumer')); plus.setAttribute('aria-label', T('Ajouter un consommateur', 'Add a consumer'));
  const crew = el('div', 'g-crew'); crew.append(minus, size, plus);
  const idle = el('p', 'g-idle'), total = el('p', 'g-total'), foot = el('div', 'g-foot'); foot.append(crew, idle, total);
  const field = el('div', 'g-field'); field.append(topic, foot); root.append(mission, field);

  // ---- simulation
  const letter = i => 'ABCD'[i];
  const live = () => group.filter(c => c.up);
  const reader = p => { const l = live(); return l.length ? l[p % l.length] : null; };
  const waiting = () => queues.reduce((n, q) => n + q.length, 0);
  function reset(n) {
    if (queues) queues.flat().forEach(d => d.node.remove());
    group = Array.from({ length: n }, () => ({ up: true, part: -1, t: 0, turn: 0 })); group.forEach((c, i) => c.id = letter(i));
    queues = Array.from({ length: PARTS }, () => []); next = sent = done = pause = clock = 0;
  }
  function send(n) {
    for (let i = 0; i < n; i++) { const p = next++ % PARTS, node = el('i', 'g-doc'); node.style.transform = `translateX(-${rows[p].lane.clientWidth + 30}px)`; rows[p].lane.append(node); queues[p].push({ node }); sent++; }
    root.offsetWidth; run();
  }
  function rebalance() { group.forEach(c => { c.part = -1; c.t = 0; }); pause = REBALANCE; run(); } // unfinished work is read again
  function resize(d) {
    if (d > 0 && group.length < MAX) { const id = [...'ABCD'].find(x => !group.some(c => c.id === x)); group.push({ id, up: true, part: -1, t: 0, turn: 0 }); }
    else if (d < 0 && group.length > 1) group.pop(); else return;
    rebalance();
  }
  function crash() { const c = live()[0]; if (!c || live().length < 2) return; group = group.filter(x => x !== c); rebalance(); return c.id; }
  function advance(dt) {
    clock += dt;
    if (pause > 0) { pause -= dt; return; }
    for (const c of live()) {
      const mine = queues.map((_, p) => p).filter(p => reader(p) === c);
      if (c.part < 0) for (let k = 0; k < mine.length; k++) { const p = mine[(c.turn + k) % mine.length]; if (queues[p].length) { c.part = p; c.t = 0; c.turn = (c.turn + k + 1) % mine.length; break; } }
      if (c.part < 0) continue;
      c.t += dt;
      if (c.t >= WORK) { const d = queues[c.part].shift(); d.node.classList.add('gone'); setTimeout(() => d.node.remove(), 300); done++; c.part = -1; }
    }
  }
  function draw() {
    rows.forEach((r, p) => {
      const c = reader(p), n = queues[p].length, busy = c && c.part === p;
      r.lag.textContent = T(`${n} en attente`, `${n} waiting`);
      r.face.textContent = c.id; r.name.textContent = T('Consommateur ', 'Consumer ') + c.id;
      r.state.textContent = pause > 0 ? T('Se réorganise', 'Rebalancing') : busy ? T('Lit un document', 'Reading') : n ? T('Occupé ailleurs', 'Busy elsewhere') : T('Libre', 'Free');
      r.who.classList.toggle('busy', !!busy && pause <= 0); r.bar.style.transform = `scaleX(${busy ? Math.min(1, c.t / WORK) : 0})`;
      queues[p].forEach((d, i) => { d.node.style.transform = `translateX(calc(var(--gap) * ${-i}))`; });
    });
    size.textContent = group.length + T(group.length > 1 ? ' consommateurs' : ' consommateur', group.length > 1 ? ' consumers' : ' consumer');
    minus.disabled = group.length < 2 || step === 3 || (step === 2 && phase !== 'won'); plus.disabled = group.length >= MAX || step === 0 || (step === 2 || step === 3);
    const spare = live().slice(PARTS).map(c => c.id);
    idle.textContent = spare.length ? T(`Le consommateur ${spare[0]} attend : aucune partition libre.`, `Consumer ${spare[0]} is waiting: no free partition.`) : '';
    total.textContent = T(`${done} sur ${sent} traités`, `${done} of ${sent} processed`) + (step === 1 && phase === 'run' ? T(`, ${(clock / 1000).toFixed(0)} s`, `, ${(clock / 1000).toFixed(0)}s`) : '');
  }
  function tick(t) {
    let dt = Math.min(500, t - last); last = t;
    while (dt > 0) { advance(Math.min(20, dt)); dt -= 20; }
    judge(); draw();
    frame = waiting() || pause > 0 ? requestAnimationFrame(tick) : 0;
  }
  function run() { draw(); if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  // ---- missions
  const go = n => { step = n; phase = 'ready'; view(); };
  const nextButton = n => button(T('Continuer', 'Continue'), () => go(n), 'main');
  function judge() {
    if (phase !== 'run' || waiting()) return;
    if (step === 1 && clock > LIMIT * 1000) phase = 'lost'; else phase = 'won';
    if (step < 4) view(true);
  }
  function set(h, p, ...buttons) { title.textContent = h; say.textContent = p; act.replaceChildren(...buttons); }
  function view(keep) {
    count.textContent = step < 4 ? T(`Mission ${step + 1} sur 4`, `Mission ${step + 1} of 4`) : T('Jeu libre', 'Free play');
    if (step === 0) {
      if (!keep) reset(1);
      if (phase === 'won') set(T('Document traité', 'Document processed'), T('Kafka l’a rangé dans une partition, une file d’attente. Le consommateur A l’a lu quand il était prêt.', 'Kafka put it in a partition, which is a waiting line. Consumer A read it when it was ready.'), nextButton(1));
      else set(T('Envoyez votre premier document', 'Send your first document'), T('Regardez-le traverser le système.', 'Watch it go through the system.'), button(T('Envoyer un document', 'Send a document'), e => { if (phase === 'run') return; phase = 'run'; send(1); }, 'main'));
    }
    if (step === 1) {
      const start = b => button(b, () => { reset(group.length); phase = 'run'; view(true); send(RUSH); }, 'main');
      if (phase === 'ready') { reset(1); set(T('Heure de pointe', 'Rush hour'), T(`${RUSH} documents vont arriver d’un coup. Videz les files en moins de ${LIMIT} secondes. Vous pouvez ajouter des consommateurs.`, `${RUSH} documents are about to arrive at once. Empty the lines in under ${LIMIT} seconds. You can add consumers.`), start(T('Lancer', 'Start'))); }
      if (phase === 'run') set(T('Ça déborde', 'It’s piling up'), T('Un consommateur ne lit qu’un document à la fois. Ajoutez-en avec le bouton +.', 'A consumer reads only one document at a time. Add more with the + button.'));
      if (phase === 'lost') set(T('Trop lent, mais rien n’est perdu', 'Too slow, but nothing is lost'), T(`Il a fallu ${Math.round(clock / 1000)} secondes. Les documents ont attendu leur tour. Réessayez avec un consommateur par partition.`, `It took ${Math.round(clock / 1000)} seconds. The documents waited their turn. Try again with one consumer per partition.`), start(T('Réessayer', 'Try again')), button(T('Passer', 'Skip'), () => go(2)));
      if (phase === 'won') set(T(`Files vidées en ${Math.round(clock / 1000)} secondes`, `Lines emptied in ${Math.round(clock / 1000)} seconds`), T('Chaque partition avait son consommateur, donc le travail s’est fait en parallèle.', 'Each partition had its own consumer, so the work was done in parallel.'), nextButton(2));
    }
    if (step === 2) {
      if (phase === 'ready') { reset(3); set(T('La panne', 'The crash'), T('Trois consommateurs traitent 12 documents. Mettez-en un en panne au milieu du travail.', 'Three consumers process 12 documents. Crash one of them halfway through.'), button(T('Envoyer 12 documents', 'Send 12 documents'), () => { phase = 'run'; send(12);
        set(T('Tout fonctionne', 'All running'), T('Pas pour longtemps…', 'Not for long…'), button(T('Provoquer la panne', 'Cause a crash'), () => { const id = crash(); if (id) set(T(`Le consommateur ${id} est tombé`, `Consumer ${id} is down`), T('Kafka confie sa partition aux autres. Le document interrompu est repris du début.', 'Kafka gives its partition to the others. The interrupted document starts again.')); }, 'main')); }, 'main')); }
      if (phase === 'won') { const crashed = group.length < 3; set(crashed ? T(`${done} documents sur ${sent}, aucun perdu`, `${done} documents out of ${sent}, none lost`) : T('Tout est passé sans panne', 'Everything went through, no crash'), crashed ? T('Kafka garde chaque document jusqu’à la fin de son traitement. C’est pour cela que je l’ai utilisé dans mon projet.', 'Kafka keeps each document until its processing is finished. That is why I used it in my project.') : T('Recommencez et provoquez la panne pendant le travail.', 'Try again and cause the crash while they work.'), crashed ? nextButton(3) : button(T('Recommencer', 'Try again'), () => go(2), 'main'), ...(crashed ? [] : [button(T('Passer', 'Skip'), () => go(3))])); }
    }
    if (step === 3) {
      reset(3);
      const good = T('Il attend sans rien faire', 'It waits and does nothing');
      const options = [T('Tout va plus vite', 'Everything goes faster'), good, T('Les documents sont traités deux fois', 'Documents are processed twice')];
      const ask = note => set(T('La question du prof', 'The teacher’s question'), (note ? note + ' ' : '') + T('Il y a 3 partitions et 3 consommateurs. Que fait un quatrième consommateur ?', 'There are 3 partitions and 3 consumers. What does a fourth consumer do?'), ...options.map(o => button(o, () => {
        if (o !== good) return ask(T('Pas tout à fait.', 'Not quite.'));
        phase = 'won'; resize(1); send(9);
        set(T('Exact', 'Correct'), T('Une partition n’a qu’un seul lecteur à la fois. Pour aller plus vite, il faudrait aussi ajouter des partitions.', 'A partition has only one reader at a time. To go faster, you would need more partitions too.'), nextButton(4));
      })));
      ask();
    }
    if (step === 4) {
      reset(2); phase = 'free';
      set(T('Vous savez l’essentiel de Kafka', 'You know the basics of Kafka'), T('Continuez à jouer : envoyez des documents, changez le nombre de consommateurs, provoquez des pannes.', 'Keep playing: send documents, change the number of consumers, cause crashes.'),
        button(T('Envoyer 20 documents', 'Send 20 documents'), () => { if (waiting() < 120) send(20); }, 'main'), button(T('Provoquer une panne', 'Cause a crash'), crash), button(T('Rejouer les missions', 'Replay the missions'), () => go(0)));
    }
    draw();
  }
  view();
})();
