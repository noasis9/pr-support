/* PR — comportements communs aux deux pages */
(function(){
  const reduit = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const $ = (s,r=document)=>r.querySelector(s), $$ = (s,r=document)=>[...r.querySelectorAll(s)];
  window.PR = {$, $$, reduit};

  /* Paillettes : <div class="paillettes" data-n="18"></div> */
  const ETOILE = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c.7 6.4 5.6 11.3 12 12-6.4.7-11.3 5.6-12 12-.7-6.4-5.6-11.3-12-12C6.4 11.3 11.3 6.4 12 0z"/></svg>';
  $$('.paillettes').forEach(z=>{
    const n = +z.dataset.n || 16;
    let html = '';
    for(let i=0;i<n;i++){
      const t = 8 + Math.random()*16, x = Math.random()*100, y = Math.random()*100;
      html += `<span class="paillette" style="left:${x}%;top:${y}%;--t:${t.toFixed(1)}px;--dur:${(3+Math.random()*4).toFixed(2)}s;--del:${(-Math.random()*7).toFixed(2)}s;--o:${(.55+Math.random()*.45).toFixed(2)}">${ETOILE}</span>`;
    }
    z.innerHTML = html;
  });

  /* Bascule Organisateurs / Coureurs : pastille blanche glissante */
  const bascule = $('.bascule');
  if(bascule){
    const pastille = $('i',bascule), liens = $$('a',bascule);
    const placer = a=>{ pastille.style.left = a.offsetLeft+'px'; pastille.style.width = a.offsetWidth+'px'; };
    const actif = $('a.on',bascule) || liens[0];
    pastille.style.transition = 'none'; placer(actif);
    requestAnimationFrame(()=>requestAnimationFrame(()=>pastille.style.transition=''));
    addEventListener('resize',()=>placer($('a.on',bascule)||actif));
    document.fonts && document.fonts.ready.then(()=>placer($('a.on',bascule)||actif));
    liens.forEach(a=>a.addEventListener('click',e=>{
      if(a.classList.contains('on')) { e.preventDefault(); scrollTo({top:0,behavior:reduit?'auto':'smooth'}); return; }
      if(reduit || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      liens.forEach(x=>x.classList.toggle('on',x===a)); placer(a);
      setTimeout(()=>location.href = a.href, 380);
    }));
  }

  /* Apparition au défilement */
  const vus = new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){ e.target.classList.add('vu'); vus.unobserve(e.target); }
  }),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  $$('.rv').forEach(el=>vus.observe(el));

  /* Barre du haut + parallaxe du héros */
  const haut = $('#haut'), tels = $('#telephones');
  let tic = false;
  function maj(){
    tic = false;
    const y = scrollY;
    haut && haut.classList.toggle('fond', y > 30);
    if(tels && !reduit && y < innerHeight*1.4) tels.style.setProperty('--py', y);
    document.dispatchEvent(new CustomEvent('pr:defile',{detail:y}));
  }
  addEventListener('scroll',()=>{ if(!tic){ tic = true; requestAnimationFrame(maj); } },{passive:true});
  addEventListener('resize',maj); maj();

  /* FAQ : une seule question ouverte à la fois */
  $$('.faq').forEach(f=>{
    const qs = $$('details',f);
    qs.forEach(d=>d.addEventListener('toggle',()=>{ if(d.open) qs.forEach(o=>{ if(o!==d) o.open = false; }); }));
  });

  /* Bandeau défilant des courses */
  const piste = $('#noms');
  if(piste){
    const noms = piste.dataset.noms.split('|');
    piste.innerHTML = [...noms,...noms].map(n=>`<span>${n}</span>`).join('');
  }
})();
