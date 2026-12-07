/* PR — le site est un 10 km : montre, piste, tours, arrivée et démos interactives. */
(function(){
  const {$, $$, reduit} = window.PR;
  const lire = (k,d)=>{ try{ const v = localStorage.getItem(k); return v===null ? d : v; }catch(e){ return d; } };
  const ecrire = (k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} };
  const deux = n=>String(n).padStart(2,'0');
  const chrono = s=>{ s = Math.max(0,Math.round(s)); const h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60; return h ? `${h}:${deux(m)}:${deux(x)}` : `${m}:${deux(x)}`; };
  const duree = s=>{ s = Math.max(1,Math.round(s)); return s<60 ? `${s} s` : `${Math.floor(s/60)} min ${deux(s%60)} s`; };
  const virgule = (d,n=2)=>d.toFixed(n).replace('.',',');
  const borner = (v,a,b)=>Math.min(b,Math.max(a,v));
  const echapper = t=>t.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ═════ Nom de la course : il se retrouve partout sur le site ═════ */
  const champ = $('#nomCourse');
  $$('.nom-course,.nom-course-dore').forEach(el=>el.dataset.defaut = el.textContent);
  let nom = '';
  function majNom(){
    nom = champ.value.trim();
    $$('.nom-course,.nom-course-dore').forEach(el=>el.textContent = nom || el.dataset.defaut);
    const moi = $('.fe-carte.moi');
    if(moi){ $('b',moi).textContent = nom || 'Votre course'; $('.fe-photo',moi).textContent = initiales(nom || 'Votre course'); }
    const bibMoi = $('.bib.moi');
    if(bibMoi) $('.bib-face b',bibMoi).textContent = nom || 'Votre course';
    ecrire('pr-nom',nom);
  }
  function initiales(t){ return t.split(/\s+/).filter(m=>/^[A-Za-zÀ-ÿ]/.test(m) && m.length>2).slice(0,2).map(m=>m[0].toUpperCase()).join('') || 'PR'; }
  champ.value = lire('pr-nom','');
  champ.addEventListener('input',majNom);
  champ.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); champ.blur(); } });

  /* Numéro de dossard propre à chaque visiteur */
  let num = lire('pr-dossard','');
  if(!/^\d{4}$/.test(num)){ num = String(1000 + Math.floor(Math.random()*9000)); ecrire('pr-dossard',num); }
  $$('.num-dossard').forEach(el=>el.textContent = num);

  /* ═════ Allure ═════ */
  let allure = +lire('pr-allure',270) || 270;
  const boutonsAllure = $$('.allures button');
  function majAllure(a, depuisClic){
    allure = a; ecrire('pr-allure',a);
    boutonsAllure.forEach(b=>b.setAttribute('aria-checked', String(+b.dataset.allure===a)));
    $('#mAllure').textContent = chrono(a);
    if(depuisClic && !objectifTouche) choisirObjectif(10*a);
    majBibMoi();
    if(typeof simSuitAllure==='function') simSuitAllure();
    maj();
  }
  boutonsAllure.forEach(b=>b.addEventListener('click',()=>majAllure(+b.dataset.allure,true)));

  /* ═════ Départ : feux puis coup de pistolet ═════ */
  const pistolet = $('#pistolet'), feux = $$('.feux i'), texteDepart = $('#pistoletTexte');
  let t0 = performance.now(), compte = false;
  // Compte à rebours en grand, au centre de l’écran (3, 2, 1, Partez !)
  const grandCompte = document.createElement('div');
  grandCompte.className = 'compte-depart'; grandCompte.setAttribute('aria-hidden','true');
  document.body.appendChild(grandCompte);
  function afficherCompte(txt, cls){
    grandCompte.innerHTML = `<span class="${cls}">${txt}</span>`;
    grandCompte.classList.add('on');
    pistolet.classList.remove('tic'); void pistolet.offsetWidth; pistolet.classList.add('tic');
    if(navigator.vibrate) navigator.vibrate(cls==='go' ? [40,40,80] : 25);
  }
  pistolet.addEventListener('click',()=>{
    if(compte) return; compte = true;
    const etapes = ['3','2','1'];
    feux.forEach(f=>f.className='');
    etapes.forEach((t,i)=>setTimeout(()=>{ feux[i].className='rouge'; texteDepart.textContent = t; if(!reduit) afficherCompte(t,'pret'); }, reduit ? 0 : i*650));
    setTimeout(()=>{
      feux.forEach(f=>f.className='vert'); texteDepart.textContent = 'Partez !';
      if(!reduit){ afficherCompte('Partez !','go'); grandCompte.classList.add('flash'); }
      relancer(false);
      // On descend franchement : le kilomètre 1 arrive juste sous la barre du haut
      const navH = $('nav.haut') ? $('nav.haut').offsetHeight : 70;
      const cible = $('#km1').getBoundingClientRect().top + scrollY - navH - 20;
      setTimeout(()=>scrollTo({top:Math.max(marques[1]+2, cible), behavior:reduit?'auto':'smooth'}), reduit ? 0 : 420);
      setTimeout(()=>{ grandCompte.classList.remove('on','flash'); }, 1000);
      setTimeout(()=>{ feux.forEach(f=>f.className=''); texteDepart.textContent = 'Prendre le départ'; compte = false; }, 2600);
    }, reduit ? 0 : 1950);
  });

  /* ═════ Distance = position dans la page ═════ */
  const sections = $$('[data-km]');
  let marques = [];
  function mesurer(){
    const h = innerHeight, max = document.documentElement.scrollHeight - h;
    marques = sections.map((s,i)=> i===0 ? 0 : Math.max(1, s.getBoundingClientRect().top + scrollY - h*.42));
    marques[10] = Math.min(marques[10], max - 2);
    for(let i=1;i<marques.length;i++) marques[i] = Math.max(marques[i], marques[i-1]+1);
  }
  function distance(y){
    if(y >= marques[10]) return 10;
    for(let i=0;i<10;i++) if(y < marques[i+1]) return i + (y-marques[i])/(marques[i+1]-marques[i]);
    return 10;
  }

  /* Piste et bornes */
  const bornes = $('#bornes');
  bornes.innerHTML = Array.from({length:11},(_,k)=>
    `<button type="button" style="top:${k*10}%" data-k="${k}" aria-label="${k===0?'Retour au départ':k===10?'Aller à l’arrivée':'Aller au kilomètre '+k}"><span>${k===0?'Départ':k===10?'🏁 Arrivée':'KM '+k}</span></button>`).join('');
  const boutonsBornes = $$('button',bornes);
  boutonsBornes.forEach(b=>b.addEventListener('click',()=>scrollTo({top:+b.dataset.k===0?0:marques[+b.dataset.k]+2, behavior:reduit?'auto':'smooth'})));

  const coureur = $('#coureur'), rempli = $('#pisteRempli'), barreProg = $('#barreProg');

  /* La piste remplace la barre de défilement : clic sur le rail ou glisser le coureur */
  const piste = $('#piste'), rail = $('.rail',piste);
  function yDeDistance(dd){
    dd = borner(dd,0,10); if(!marques.length) return 0;
    if(dd >= 10) return marques[10] + 2;
    const k = Math.floor(dd), f = dd - k;
    return marques[k] + f*(marques[k+1]-marques[k]) + (k||f ? 1 : 0);
  }
  const distanceSouris = e=>{ const r = rail.getBoundingClientRect(); return (e.clientY - r.top)/r.height*10; };
  let glisse = false;
  rail.addEventListener('click',e=>scrollTo({top:yDeDistance(distanceSouris(e)), behavior:reduit?'auto':'smooth'}));
  coureur.addEventListener('pointerdown',e=>{ glisse = true; coureur.setPointerCapture(e.pointerId); coureur.classList.add('tenu'); document.documentElement.style.scrollBehavior='auto'; e.preventDefault(); });
  coureur.addEventListener('pointermove',e=>{ if(glisse) scrollTo({top:yDeDistance(distanceSouris(e)), behavior:'auto'}); });
  const lacher = ()=>{ glisse = false; coureur.classList.remove('tenu'); document.documentElement.style.scrollBehavior=''; };
  coureur.addEventListener('pointerup',lacher); coureur.addEventListener('pointercancel',lacher);
  const mDist = $('#mDist'), mTemps = $('#mTemps'), mBpm = $('#mBpm'), montre = $('#montre');
  let d = 0, kmMax = 0, fini = false, raccourci = false, premiere = true, arretCourse;

  function maj(){
    if(!marques.length) return;
    d = distance(scrollY); // la piste suit toujours le défilement, même après l’arrivée
    if(fini) coureur.classList.toggle('fini', d >= 9.95);
    if(premiere){ premiere = false; raccourci = d > .5; kmMax = Math.floor(d); }
    mDist.textContent = virgule(d);
    mTemps.textContent = chrono(d*allure);
    barreProg.style.width = d*10 + '%';
    rempli.style.height = d*10 + '%';
    coureur.style.top = d*10 + '%';
    const ici = Math.round(d);
    boutonsBornes.forEach((b,k)=>{ b.classList.toggle('passe', k <= d + .001); b.classList.toggle('ici', k===ici); });
    sections.forEach((s,k)=>s.classList.toggle('passe', k>0 && d >= k + .12));
    majCardio();
    coureur.classList.add('court'); clearTimeout(arretCourse);
    arretCourse = setTimeout(()=>coureur.classList.remove('court'), 220);
    if(!fini){
      const k = Math.floor(d);
      if(k > kmMax){
        kmMax = k;
        if(k >= 10) arrivee(); else tour(k);
      }
    }
  }
  document.addEventListener('pr:defile',maj);

  /* Cardio : monte avec les kilomètres */
  function majCardio(){
    const auBout = fini && d >= 9.95;
    const base = auBout ? 178 : 96 + d*8.4;
    const bpm = Math.round(base + (d>0 && !auBout ? Math.sin(performance.now()/900)*3 : 0));
    mBpm.textContent = bpm;
    montre.style.setProperty('--bat', (60/bpm).toFixed(2)+'s');
  }
  setInterval(majCardio,1000);

  /* Notification à chaque kilomètre */
  const MOTS = ['', 'C’est parti !', 'Belle foulée', 'Trouvez votre lièvre', 'Déjà un souvenir', 'Mi-parcours !', 'Premier partenaire en vue', 'Plus que 3 km', 'Le sprint approche', 'Dernier kilomètre !'];
  const bulle = $('#tour'); let cache;
  function tour(k){
    return; // bulles de passage au km retirées (2026-12-06)
    bulle.innerHTML = `<span class="t-km">KM ${k}</span><span class="t-temps">${chrono(k*allure)}</span><span class="t-msg">${MOTS[k]}</span>`;
    bulle.classList.add('vu'); clearTimeout(cache);
    cache = setTimeout(()=>bulle.classList.remove('vu'), 2300);
  }

  /* ═════ Arrivée ═════ */
  const arr = $('#km10');
  function arrivee(){
    if(fini) return; fini = true; d = 10;
    const reel = (performance.now()-t0)/1000;
    coureur.classList.add('fini'); coureur.classList.remove('court');
    arr.classList.add('gagne'); bulle.classList.remove('vu');
    $('#chronoFinal').innerHTML = `Vous avez bouclé les 10 km en <b>${chrono(10*allure)}</b>, à ${chrono(allure)} /km.`;
    const rec = $('#record');
    if(raccourci){
      rec.innerHTML = `<span class="gris">Vous avez pris un raccourci 😉 Recourez les 10 km pour établir votre PR.</span>`;
    } else {
      const ancien = +lire('pr-record',0);
      if(!ancien || reel < ancien){
        ecrire('pr-record',reel);
        rec.innerHTML = `<span>🏆 Nouveau PR : ${duree(reel)} pour parcourir le site${ancien?` (ancien : ${duree(ancien)})`:''}</span>`;
      } else {
        rec.innerHTML = `<span class="gris">Temps réel : ${duree(reel)} · votre PR : ${duree(ancien)}</span>`;
      }
    }
    maj();
    confettis();
  }
  function relancer(remonter){
    fini = false; raccourci = false; kmMax = 0; t0 = performance.now();
    coureur.classList.remove('fini'); arr.classList.remove('gagne');
    $('#record').innerHTML = '';
    if(remonter) scrollTo({top:0, behavior:reduit?'auto':'smooth'});
  }
  $('#rejouer').addEventListener('click',()=>relancer(true));

  /* Confettis : étoiles PR, or et bleu */
  const cv = $('#confettis'), cx = cv.getContext('2d');
  function confettis(){
    if(reduit) return;
    const r = devicePixelRatio || 1, W = innerWidth, H = innerHeight;
    cv.width = W*r; cv.height = H*r; cx.setTransform(r,0,0,r,0,0);
    const coul = ['#F6D978','#E3B649','#FFFFFF','#005BFD','#7FB0FF','#FBE6A0'];
    const p = Array.from({length:170},(_,i)=>{
      const g = i%2 ? 1 : -1;
      return {x: W/2 + g*W*.35, y: H*.62, vx: -g*(2+Math.random()*7) + (Math.random()-.5)*3, vy: -(9+Math.random()*9),
        t: 5+Math.random()*7, r: Math.random()*6, vr: (Math.random()-.5)*.3, c: coul[i%coul.length], etoile: Math.random()<.35};
    });
    const debut = performance.now();
    (function image(now){
      const k = (now-debut)/1000;
      cx.clearRect(0,0,W,H);
      p.forEach(q=>{
        q.vy += .32; q.vx *= .99; q.x += q.vx; q.y += q.vy; q.r += q.vr;
        cx.save(); cx.translate(q.x,q.y); cx.rotate(q.r); cx.globalAlpha = Math.max(0,1-k/3.4); cx.fillStyle = q.c;
        if(q.etoile){ const s = q.t; cx.beginPath(); cx.moveTo(0,-s); cx.quadraticCurveTo(0,0,s,0); cx.quadraticCurveTo(0,0,0,s); cx.quadraticCurveTo(0,0,-s,0); cx.quadraticCurveTo(0,0,0,-s); cx.fill(); }
        else cx.fillRect(-q.t/2,-q.t/4,q.t,q.t/2);
        cx.restore();
      });
      if(k < 3.4) requestAnimationFrame(image); else cx.clearRect(0,0,W,H);
    })(debut);
  }

  /* ═════ KM 8 · léger zoom de la photo partenaire ═════ */
  const carte = $('#cartePartenaire'), photo = $('.photo',carte);
  document.addEventListener('pr:defile',()=>{
    if(reduit) return;
    const r = carte.getBoundingClientRect();
    photo.style.setProperty('--k', borner((innerHeight - r.top)/(innerHeight + r.height),0,1).toFixed(3));
  });

  /* ═════ KM 1 · Découvrir, avec ou sans PR+ ═════ */
  const COURSES = [
    {n:'10Km des Champs-Élysées FULFIL', q:'7 févr. 2027 · Paris', d:['10K'], img:'img/pr-champs.webp', pr:true, p:34},
    {n:'Saucony 10Km de la Tour Eiffel', q:'décembre 2027 · Paris', d:['10K'], img:'img/pr-saucony.webp', p:12},
    {n:'Les Foulées de Vincennes', q:'février 2027 · Vincennes', d:['5K','10K'], img:'img/pr-vincennes.webp', p:9},
    {n:'Seine-Marathon 76', q:'septembre 2027 · Rouen', d:['10K','21K'], img:'img/pr-seine.webp', p:6},
    {n:'Marathon Vert Rennes', q:'octobre 2027 · Rennes', d:['10K','42K'], img:'img/pr-rennes.webp', p:4},
    {moi:true, n:'Votre course', q:'2027 · votre ville', d:['10K'], p:18}
  ];
  const feListe = $('#feListe'), inter = $('#interPR');
  const badge = '<span class="fe-badge"><img src="img/logo-pr-blanc.png" alt="">+</span>';
  const cal = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><path d="M7.5 13h.01M12 13h.01M16.5 13h.01M7.5 16.5h.01M12 16.5h.01" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const AVATARS = ['#FF6B6B','#4C8DFF','#2E3A59'];
  feListe.innerHTML = COURSES.map(c=>`
    <div class="fe-carte${c.moi?' moi':''}${c.pr?' pr':''}">
      ${c.moi ? '<div class="fe-photo">PR</div>' : `<img src="${c.img}" alt="" loading="lazy">`}
      <div class="fe-txt">
        <b>${echapper(c.n)}</b>
        <small>${cal}${c.q}</small>
        <span class="fe-dists">${c.d.map(x=>`<span class="fe-dist">${x}</span>`).join('')}</span>
        <span class="fe-part">${c.p>=10?`<span class="fe-av">${AVATARS.map(a=>`<i style="background:${a}"></i>`).join('')}</span>`:''}<span class="fe-feu">🔥</span>${c.p} participant${c.p>1?'s':''}${badge}</span>
      </div>
    </div>`).join('');
  const cartes = $$('.fe-carte',feListe);
  let prActif = false, interTouche = false;
  function placer(){
    const ordre = [0,1,5,2,3,4]; // PR+ ne change pas la place de la course, seulement sa pastille
    ordre.forEach((i,rang)=>{ cartes[i].style.top = `calc(${rang} * 30cqw)`; });
    cartes[5].classList.toggle('pr',prActif);
    inter.setAttribute('aria-checked',String(prActif));
  }
  inter.addEventListener('click',()=>{ interTouche = true; prActif = !prActif; placer(); });
  placer();
  new IntersectionObserver((es,o)=>{
    if(!es[0].isIntersecting) return; o.disconnect();
    setTimeout(()=>{ if(!interTouche){ prActif = true; placer(); } }, 1300);
  },{threshold:.6}).observe(feListe);

  /* ═════ KM 5 · ligues : mêmes paliers et couleurs que l’application ═════ */
  const LIGUES = [
    {nom:'Bronze', min:0,   ic:'🥉', fond:'linear-gradient(135deg,#E7B283,#A8622C)', txt:'#fff',    barre:'#C77A3A'},
    {nom:'Argent', min:10,  ic:'🥈', fond:'linear-gradient(135deg,#F1F2F5,#A9AFB9)', txt:'#3A3D44', barre:'#A9AFB9'},
    {nom:'Or',     min:25,  ic:'🏆', fond:'linear-gradient(135deg,#FBE29A,#E3B649 55%,#B8862B)', txt:'#2B1D00', barre:'#E8A732'},
    {nom:'Platine',min:100, ic:'🏆', fond:'linear-gradient(135deg,#E3F2F0,#8DB8B3)', txt:'#2F4744', barre:'#8DB8B3'},
    {nom:'Diamant',min:250, ic:'💎', fond:'linear-gradient(135deg,#B6ECFF,#3E9BF5)', txt:'#fff',    barre:'#3E9BF5'},
    {nom:'Élite',  min:500, ic:'⭐', fond:'linear-gradient(135deg,#3C3C42,#111114)', txt:'#F4CF6A', barre:'#F4CF6A'}
  ];
  const curseur = $('#curseurLigue'), nbL = $('#nbLigue'), badgeL = $('#badgeLigue'),
        barreL = $('#barreLigue'), compteur = $('#compteurLigue'), encore = $('#encoreLigue'), echelle = $('#echelle');
  echelle.innerHTML = LIGUES.map(l=>`<span data-min="${l.min}">${l.ic} ${l.nom}${l.min?` <small>${l.min}+</small>`:''}</span>`).join('');
  const puces = [...echelle.children];
  let ligue = -1;
  function afficherLigue(n){
    let i = 0; LIGUES.forEach((l,k)=>{ if(n>=l.min) i = k; });
    const l = LIGUES[i], s = LIGUES[i+1];
    nbL.textContent = n; nbL.nextElementSibling.textContent = n>1 ? 'participants' : 'participant';
    badgeL.textContent = `${l.ic} Ligue ${l.nom}`; badgeL.style.background = l.fond; badgeL.style.color = l.txt;
    if(i>ligue && ligue!==-1 && !reduit){ badgeL.classList.add('saute'); setTimeout(()=>badgeL.classList.remove('saute'),260); if(i>=3) petitConfetti(badgeL); }
    ligue = i;
    barreL.style.background = l.barre;
    if(s){
      barreL.style.width = Math.min(100,n/s.min*100)+'%';
      compteur.textContent = `${n} / ${s.min}`;
      const m = s.min-n; encore.textContent = `Encore ${m} pour la ligue ${s.nom}`;
    } else { barreL.style.width = '100%'; compteur.textContent = `${n}`; encore.textContent = 'Ligue maximale atteinte ✨'; }
    puces.forEach(p=>p.classList.toggle('atteinte', n >= +p.dataset.min));
  }
  curseur.addEventListener('input',()=>afficherLigue(+curseur.value));
  function monter(cible, dur){
    const de = +curseur.value, t0l = performance.now();
    (function pas(t){
      const k = Math.min(1,(t-t0l)/dur), v = Math.round(de + (cible-de)*(1-Math.pow(1-k,3)));
      curseur.value = v; afficherLigue(v);
      if(k<1) requestAnimationFrame(pas);
    })(t0l);
  }
  $$('#gobelets button').forEach(b=>b.addEventListener('click',()=>monter(Math.min(600, +curseur.value + +b.dataset.plus), reduit?1:500)));
  if(reduit) afficherLigue(34);
  else {
    curseur.value = 0; afficherLigue(0);
    new IntersectionObserver((es,o)=>{ if(es[0].isIntersecting){ o.disconnect(); monter(34,1600); } },{threshold:.5}).observe($('.demo-ligue'));
  }
  function petitConfetti(el){
    const r = el.getBoundingClientRect();
    for(let i=0;i<10;i++){
      const s = document.createElement('span');
      s.textContent = '✦';
      s.style.cssText = `position:fixed;left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;z-index:90;color:${i%2?'#F6D978':'#005BFD'};font-size:${10+Math.random()*10}px;pointer-events:none;transition:transform .8s cubic-bezier(.2,.8,.3,1),opacity .8s`;
      document.body.appendChild(s);
      requestAnimationFrame(()=>{ const a = Math.random()*6.3, dd = 30+Math.random()*40; s.style.transform = `translate(${Math.cos(a)*dd}px,${Math.sin(a)*dd}px) rotate(90deg)`; s.style.opacity = 0; });
      setTimeout(()=>s.remove(),850);
    }
  }

  /* ═════ KM 3 · coureurs à ton allure (exemple) ═════ */
  const PRENOMS = ['Léa','Hugo','Inès','Lucas','Chloé','Nathan','Manon','Théo','Camille','Louis','Sarah','Jules','Emma','Tom','Jade','Arthur','Zoé','Paul','Lina','Maxime','Alice','Victor','Julie','Antoine','Clara','Romain','Elsa','Bastien','Margaux','Yanis'];
  const COULEURS = ['#005BFD','#E3B649','#22A55B','#FF6B81','#7B61FF','#0EA5E9','#F97316','#14B8A6'];
  let graine = 42; const r2 = ()=>((graine = (graine*16807)%2147483647)/2147483647);
  const PELOTON = Array.from({length:90},(_,i)=>{
    const g = (r2()+r2()+r2()-1.5)*1.3; // à peu près en cloche
    const t = Math.round(borner(3060 + g*620, 1830, 4470)/15)*15;
    return {nom:`${PRENOMS[i%PRENOMS.length]} ${String.fromCharCode(65+Math.floor(r2()*26))}.`, t, y:12+r2()*76, c:COULEURS[i%COULEURS.length]};
  });
  const objectif = $('#objectif'), objVal = $('#objectifVal'), adPel = $('#adPeloton'), adFen = $('#adFenetre'), adListe = $('#adListe');
  const MIN = 1800, MAX = 4500, FEN = 120, xPct = t=>(t-MIN)/(MAX-MIN)*100;
  adPel.insertAdjacentHTML('beforeend', PELOTON.map(p=>`<span class="pt" style="left:${xPct(p.t)}%;top:${p.y}%"></span>`).join('') + '<span class="pt moi" id="ptMoi" style="top:50%"></span>');
  const pts = $$('.pt:not(.moi)',adPel), ptMoi = $('#ptMoi');
  let objectifTouche = false, dernierListe = '';
  function choisirObjectif(v){
    v = borner(Math.round(v/30)*30, MIN, MAX); objectif.value = v; afficherObjectif();
  }
  function afficherObjectif(){
    const v = +objectif.value;
    objVal.textContent = chrono(v);
    ptMoi.style.left = xPct(v)+'%';
    adFen.style.left = xPct(Math.max(MIN,v-FEN))+'%';
    adFen.style.width = (xPct(Math.min(MAX,v+FEN)) - xPct(Math.max(MIN,v-FEN)))+'%';
    pts.forEach((p,i)=>p.classList.toggle('dans', Math.abs(PELOTON[i].t - v) <= FEN));
    const proches = PELOTON.map((p,i)=>({p,e:Math.abs(p.t-v)})).filter(o=>o.e<=FEN).sort((a,b)=>a.e-b.e).slice(0,4);
    const cle = proches.map(o=>o.p.nom).join('|');
    if(cle === dernierListe) return; dernierListe = cle;
    adListe.innerHTML = proches.length ? proches.map(({p,e})=>`
      <li><span class="ad-av" style="background:${p.c}">${p.nom[0]}</span>
      <span class="ad-nom">${p.nom}<small>${e===0?'Même objectif que vous':e<60?`À ${e} s de votre objectif`:`À ${Math.round(e/60)} min de votre objectif`}</small></span>
      <span class="ad-chrono">🎯 ${chrono(p.t)}</span></li>`).join('')
      : '<li class="ad-vide">Peu de coureurs visent ce chrono… pour l’instant. Plus votre course a d’inscrits sur PR, plus chacun trouve son lièvre.</li>';
  }
  objectif.addEventListener('input',()=>{ objectifTouche = true; afficherObjectif(); });

  /* ═════ KM 4 · mur des dossards ═════ */
  const DOSSARDS = [
    {moi:true, n:'Votre course', d:'10', img:''},
    {n:'10Km des Champs-Élysées', d:'10', t:'52:40', img:'img/pr-champs.webp', o:'Objectif atteint'},
    {n:'Saucony 10Km de la Tour Eiffel', d:'10', t:'55:18', img:'img/pr-saucony.webp', o:'Nouveau PR'},
    {n:'Les Foulées de Vincennes', d:'5', t:'27:45', img:'img/pr-vincennes.webp', o:'Objectif atteint'},
    {n:'Seine-Marathon 76', d:'21', t:'1:58:32', img:'img/pr-seine.webp', o:'97 % de l’objectif'},
    {n:'Marathon Vert Rennes', d:'42', t:'4:12:09', img:'img/pr-rennes.webp', o:'Finisher'},
    {n:'Adidas 10K Paris', d:'10', t:'54:06', img:'img/pr-10k-paris.webp', o:'Objectif atteint'},
    {n:'Marathon de Paris', d:'42', t:'4:08:47', img:'img/pr-marathon-paris.webp', o:'Objectif atteint'}
  ];
  const mur = $('#mur');
  mur.innerHTML = DOSSARDS.map((b,i)=>`
    <button type="button" class="bib rv${b.moi?' moi':''}" style="--d:${(i%4)*.06}s" aria-label="Retourner le dossard">
      ${b.moi?'<span class="etiq">★ Votre course</span>':''}
      <span class="bib-in">
        <span class="bib-face" style="${b.img?`background-image:url(${b.img})`:''}">
          <span class="bande" aria-hidden="true"></span>
          <i class="trou t1"></i><i class="trou t2"></i><i class="trou t3"></i><i class="trou t4"></i>
          <span class="bib-tete"><b>${echapper(b.n)}</b>${b.o==='Nouveau PR'?'<img class="bib-pr" src="img/logo-pr-blanc.png" alt="PR">':''}</span>
          <span class="grosse">${b.d}<em>K</em></span>
          <span class="pil"><span class="med">🏅</span>${b.moi?'<span class="t-moi"></span>':(b.o==='Finisher'?'Finisher':b.t)}</span>
        </span>
        <span class="bib-dos">
          <span>${b.moi?'🎯 Objectif atteint':(b.o==='Nouveau PR'?'🏆 ':'🎯 ')+b.o}</span>
          <span class="gros">${b.moi?'<span class="t-moi"></span>':b.t}</span>
          <small>${b.moi?'Partagé avec tous ses amis sur PR':`Édition ${b.annee||'2026'}`}</small>
          ${b.moi?'<span class="ok">Votre course sur son profil</span>':''}
        </span>
      </span>
    </button>`).join('');
  $$('.bib',mur).forEach(b=>b.addEventListener('click',()=>b.classList.toggle('retourne')));
  const vus = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('vu'); vus.unobserve(e.target); } }),{threshold:.12});
  $$('.bib',mur).forEach(b=>vus.observe(b));
  function majBibMoi(){ $$('.t-moi').forEach(el=>el.textContent = chrono(10*allure)); }

  /* ═════ KM 2 · simulateur : un coureur rejoint la course ═════ */
  const simRange = $('#simObjRange'), simAjout = $('#simAjout'), simIns = $('.sim-ins');
  let simObjTouche = false;
  function majSimObj(){ const t = chrono(+simRange.value); $('#simObj').textContent = t; $('#simPil').textContent = t; }
  if(simRange){
    simRange.addEventListener('input',()=>{ simObjTouche = true; majSimObj(); });
    const depart = Date.now() + 64*86400e3 + 5*3600e3 + 12*60e3 + 8e3;
    let tic = null;
    const majCompte = ()=>{ const s = Math.max(0,Math.round((depart-Date.now())/1000)); $('#simCompte').textContent = `${Math.floor(s/86400)} j ${deux(Math.floor(s%86400/3600))}:${deux(Math.floor(s%3600/60))}:${deux(s%60)}`; };
    simAjout.addEventListener('click',()=>{
      const ajoute = simIns.classList.toggle('ajoute');
      $('.lib',simAjout).textContent = ajoute ? 'Ajoutée à ses courses' : 'Ajouter à mes courses';
      $('.plus',simAjout).textContent = ajoute ? '✓' : '＋';
      simAjout.setAttribute('aria-pressed',String(ajoute));
      if(ajoute){ majCompte(); tic = setInterval(majCompte,1000); if(navigator.vibrate) navigator.vibrate(30); }
      else { clearInterval(tic); }
    });
  }
  function simSuitAllure(){ if(simRange && !simObjTouche){ simRange.value = borner(Math.round(10*allure/30)*30,1800,5400); majSimObj(); } }

  /* ═════ Démarrage ═════ */
  majNom();
  choisirObjectif(10*allure);
  majAllure(allure,false);
  function remesurer(){ mesurer(); maj(); }
  addEventListener('resize',remesurer);
  addEventListener('load',remesurer);
  if('ResizeObserver' in window) new ResizeObserver(()=>{ mesurer(); }).observe($('main'));
  document.fonts && document.fonts.ready.then(remesurer);
  remesurer();
})();
