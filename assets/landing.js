(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const ns = 'http://www.w3.org/2000/svg';
  // Xihe's deliberately sparse, fixed star field. No random positions or twinkle.
  const stars = [[5,15,.9,.35],[12,44,1,.28],[19,9,.7,.3],[23,73,.9,.24],[31,21,1.1,.34],[36,88,.7,.25],[42,7,.8,.3],[48,62,.7,.23],[53,19,.9,.3],[58,82,.8,.2],[63,42,1,.3],[69,13,.7,.27],[74,73,1,.25],[80,48,.7,.28],[87,85,.8,.27],[92,37,1,.35],[96,64,.7,.3],[7,91,.7,.25]];
  for (const [x,y,size,opacity] of stars) {
    const star=document.createElement('span');
    star.className='distant-star';
    star.style.cssText=`left:${x}%;top:${y}%;width:${size}px;height:${size}px;opacity:${opacity}`;
    $('.distant-stars').append(star);
  }
  const glyphs = {
    overall: '<path d="m12 2 4 2.4v4.8L12 12 8 9.2V4.4ZM4 13l4 2.4v4.8L4 23l-4-2.8v-4.8ZM20 13l4 2.4v4.8L20 23l-4-2.8v-4.8ZM12 12v3M8 17h8" transform="translate(1 -1) scale(.92)"/>',
    literature: '<path d="M3 4h6a4 4 0 0 1 3 1.5A4 4 0 0 1 15 4h6v15h-6a4 4 0 0 0-3 1.5A4 4 0 0 0 9 19H3ZM12 6v14M6 8h3M6 12h3M15 8h3M15 12h3"/>',
    generative: '<path d="m12 2 9 5-9 5-9-5ZM3 7v10l9 5 9-5V7M12 12v10M7.5 9.5l9 5M7.5 19.5v-10"/>',
    atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
    prediction: '<path d="M3 3v18h18M6 16l4-5 4 2 6-8M16 5h4v4"/><path d="M7 20v-2M12 20v-2M17 20v-2"/>',
    sem: '<path d="M5 21h15M8 17a6 6 0 0 1-3-11M12 4l5 3-5 8-5-3ZM11 2l5 3M16 15h5M16 12v6M9 17v4M5 12h3"/>',
    el: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 22h8M12 18v4M6 11h3l2-4 3 8 2-4h2"/>',
    giwaxs: '<path d="M3 21h18M4 18l4-4M8 14l5-9M8 14l10-3M8 14l10 5"/><path d="M15 3a13 13 0 0 1 7 13M16 7a9 9 0 0 1 3 7"/><circle cx="8" cy="14" r="2"/>',
    automation: '<path d="M4 21h16M7 21v-4l6-5M13 12l-4-6 4-3 6 7-3 4ZM9 6 5 9M4 7l3 4M19 10l2 3-2 3M11 17h5"/><circle cx="13" cy="12" r="2"/>',
  };
  $$('[data-glyph]').forEach(el => { el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[el.dataset.glyph]}</svg>`; });

  // Five-layer p-i-n stack, matching Home V2. Light enters through the bottom
  // transparent electrode; the absorber
  // contains ABX3 unit cells: A corners, B body centre, X face centres.
  const point = (u,v,z) => [250 + (u-v)*20, 250 + (u+v)*8.3-z*22];
  const poly = vertices => vertices.map(p => p.join(',')).join(' ');
  const layers = [
    { y: 330, name: '透明电极', color: 'var(--pvk-layer-transparent)', alpha: .16, h: 12 },
    { y: 286, name: '空穴传输层', color: 'var(--pvk-layer-hole)', alpha: .28, h: 10 },
    { y: 212, name: '钙钛矿吸光层', color: 'var(--pvk-layer-perovskite)', alpha: .22, h: 55 },
    { y: 145, name: '电子传输层', color: 'var(--pvk-layer-electron)', alpha: .32, h: 10 },
    { y: 84, name: '金属电极', color: 'var(--pvk-layer-metal)', alpha: .5, h: 12 },
  ];
  let structure = '';
  for (const layer of layers) {
    const {y,h,color,alpha} = layer;
    const top=[[250,y],[407,y+65],[250,y+130],[93,y+65]];
    structure += `<g data-device-layer="${layer.name}" style="color:${color}"><polygon points="${poly([[93,y+65],[250,y+130],[250,y+130+h],[93,y+65+h]])}" fill="currentColor" fill-opacity="${alpha*.75}" stroke="currentColor" stroke-opacity=".48" stroke-width=".75"/><polygon points="${poly([[250,y+130],[407,y+65],[407,y+65+h],[250,y+130+h]])}" fill="currentColor" fill-opacity="${alpha*.5}" stroke="currentColor" stroke-opacity=".48" stroke-width=".75"/><polygon points="${poly(top)}" fill="currentColor" fill-opacity="${alpha}" stroke="currentColor" stroke-opacity=".75" stroke-width=".85"/>`;
    if (layer.name === '金属电极') {
      for(let i=1;i<12;i++) { const t=i/12; structure+=`<path d="M${250-157*t} ${y+65*t}l157 65" stroke="currentColor" opacity=".15" stroke-width=".7"/>`; }
    }
    if (layer.name === '钙钛矿吸光层') {
      // Flattened isometric array of corner-sharing octahedra inside the layer.
      const shift = p => [p[0],p[1]+60];
      const P = (u,v,z) => shift(point(u,v,z));
      let bonds='', octahedra='', atoms=[];
      const atomKeys = new Set();
      const addAtom=(u,v,z,kind)=>{const key=`${u},${v},${z}`;if(atomKeys.has(key))return;atomKeys.add(key);atoms.push({p:P(u,v,z),kind});};
      for(let u=-3;u<3;u++)for(let v=-3;v<3;v++){
        const cx=u+.5,cy=v+.5;
        const xsites=[[u,cy,.5],[u+1,cy,.5],[cx,v,.5],[cx,v+1,.5],[cx,cy,0],[cx,cy,1]];
        const ring=[xsites[0],xsites[2],xsites[1],xsites[3]];
        for(let r=0;r<4;r++) octahedra+=`<polygon points="${poly([P(...ring[r]),P(...ring[(r+1)%4]),P(...xsites[5])])}" fill="#d4a9ee" fill-opacity=".11" stroke="#d9b2ed" stroke-opacity=".32" stroke-width=".45"/>`;
        xsites.forEach(site=>{bonds+=`<path d="M${P(cx,cy,.5).join(' ')} ${'L'+P(...site).join(' ')}" stroke="#ecc7ef" opacity=".48" stroke-width=".55"/>`;addAtom(...site,'X');});
        addAtom(cx,cy,.5,'B');
        for(const du of [0,1])for(const dv of [0,1])for(const z of [0,1])addAtom(u+du,v+dv,z,'A');
      }
      atoms.sort((a,b)=>a.p[1]-b.p[1]);
      structure+=octahedra+bonds+atoms.map(({p,kind})=>`<circle cx="${p[0]}" cy="${p[1]}" r="${kind==='B'?2.9:kind==='A'?2.1:1.5}" fill="${kind==='B'?'#ffe1b5':kind==='A'?'#b8c9ff':'#e2a8cf'}"/>`).join('');
    }
    structure+='</g>';
  }
  // Layer names sit beside their own layer; keep the five-layer image self-contained.
  const layerLabels = [...layers].reverse().map(({y,h,name,color}) => {
    const labelY=y+65+h/2;
    return `<g data-layer-label="${name}" style="color:${color}"><path class="device-layer-guide" d="M408 ${labelY}H428"/><text class="device-layer-label${name==='钙钛矿吸光层'?' is-absorber':''}" x="438" y="${labelY}" dominant-baseline="middle">${name}</text></g>`;
  }).join('');
  $('#storyDevice').innerHTML = `<svg class="story-device-svg" viewBox="65 50 500 440" xmlns="${ns}" aria-hidden="true">${structure}${layerLabels}</svg>`;

  const stage = $('#matrixStage');
  function drawOrbits() {
    const box = stage.getBoundingClientRect();
    $('#matrixOrbits').setAttribute('viewBox',`0 0 ${box.width} ${box.height}`);
    for(const [id,rx,ry] of [['outerOrbit',.4,.37],['innerOrbit',.35,.32]]) {
      const orbit=$('#'+id);Object.entries({cx:box.width*.5,cy:box.height*.5,rx:box.width*rx,ry:box.height*ry,transform:`rotate(-10 ${box.width*.5} ${box.height*.5})`}).forEach(([key,value])=>orbit.setAttribute(key,value));
    }
    $('#orbitNodes').innerHTML=[[-.33,.215],[.32,-.215],[-.13,-.36],[.14,.36]].map(([x,y])=>`<circle class="orbit-node" cx="${box.width*(.5+x)}" cy="${box.height*(.5+y)}" r="2.1"/>`).join('');
  }
  new ResizeObserver(drawOrbits).observe(stage);
  drawOrbits();

  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  // Scroll work is requested only after input or layout changes, never in a loop.
  // Read all section positions together, then update the one current link.
  const navLinks=$$('.matrix-nav a'),sections=navLinks.map(link=>$(link.hash)),header=$('.matrix-header');
  let navFrame=0,navTarget=navLinks.some(link=>link.hash===location.hash)?location.hash.slice(1):null,currentSection=null;
  function selectSection(id){
    if(currentSection===id)return;
    currentSection=id;
    navLinks.forEach(link=>{
      const current=link.hash==='#'+id;
      link.classList.toggle('is-current',current);
      if(current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    });
  }
  function syncNavigation(){
    navFrame=0;
    if(navTarget){selectSection(navTarget);return;}
    const marker=header.getBoundingClientRect().bottom+40;
    const positions=sections.map(section=>({id:section.id,top:section.getBoundingClientRect().top}));
    let active=positions[0].id;
    positions.forEach(section=>{if(section.top<=marker)active=section.id;});
    const maxScroll=document.documentElement.scrollHeight-innerHeight;
    if(maxScroll>0&&scrollY>=maxScroll-2)active=positions.at(-1).id;
    selectSection(active);
  }
  function scheduleNavigation(){if(!navFrame)navFrame=requestAnimationFrame(syncNavigation);}
  function releaseNavigation(){navTarget=null;scheduleNavigation();}
  $$('.matrix-nav a, .matrix-footer a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    navTarget=link.hash.slice(1);selectSection(navTarget);
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    $(link.hash).scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }));
  window.addEventListener('scroll',scheduleNavigation,{passive:true});
  window.addEventListener('resize',releaseNavigation);
  window.addEventListener('hashchange',()=>{
    navTarget=navLinks.some(link=>link.hash===location.hash)?location.hash.slice(1):null;
    scheduleNavigation();
  });
  window.addEventListener('wheel',releaseNavigation,{passive:true});
  window.addEventListener('touchstart',releaseNavigation,{passive:true});
  window.addEventListener('pointerdown',event=>{if(!event.target.closest('.matrix-header'))releaseNavigation();},{passive:true});
  window.addEventListener('keydown',event=>{if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(event.key))releaseNavigation();});
  const navigationLayoutObserver=new ResizeObserver(scheduleNavigation);
  sections.forEach(section=>navigationLayoutObserver.observe(section));
  navigationLayoutObserver.observe(header);
  scheduleNavigation();
})();
