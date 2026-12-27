'use strict';
const byId=id=>document.getElementById(id);
function launch(config){
  const {title,year='',fps=25,angles,chapters=[],samples=[],track=[],note=''}=config;
  const viewer=byId('viewer'),slider=byId('seek'),status=byId('status');
  let chosen=0,grid=false,total=0,lastFrame=-1;
  byId('empty').hidden=true;
  byId('session').hidden=false;
  document.title=title+' · Lap replay';
  byId('title').textContent=title;
  byId('year').textContent=year;
  byId('event').textContent=title;
  byId('date').textContent=year;
  byId('info').textContent=config.subtitle || 'Synchronized cameras';
  if(config.hero)byId('hero').src=config.hero;
  else byId('hero').hidden=true;
  const intro=byId('intro');
  function openIntro(open){
    intro.hidden=!open;
    for(const n of [document.querySelector('header'),byId('stage'),document.querySelector('.transport')])n.inert=open;
  }
  openIntro(true);
  byId('home').onclick=()=>{halt();seek(0);openIntro(true)};
  byId('start').onclick=()=>{
    openIntro(false);
    if(!document.fullscreenElement && document.fullscreenEnabled)viewer.requestFullscreen().catch(()=>{});
    toggle();
  };
  document.onfullscreenchange=()=>byId('screen').textContent=document.fullscreenElement?'Exit full screen':'Full screen';
  if(!document.fullscreenEnabled)byId('screen').hidden=true;
  byId('note').textContent=note;
  if(config.credits){const a=document.createElement("a");a.href="credits.html";a.textContent="Credits";a.style.color="inherit";byId("note").append(" · ",a)}
  if(config.repo){const a=document.createElement("a");a.href=config.repo;a.textContent="GitHub";a.style.color="inherit";byId("note").append(" · ",a)}
  viewer.style.setProperty('--count',Math.min(6,angles.length));
  viewer.style.setProperty('--cols',angles.length<=4?2:3);
  const el=(parent,tag)=>parent.appendChild(document.createElement(tag));
  const pad=n=>String(n).padStart(2,'0');
  const label=(node,i,name)=>{
    el(node,'em').textContent=pad(i+1);
    node.append(name);
  };
  const cams=angles.map(({name,src,poster},i)=>{
    const box=el(byId('feeds'),'figure'),v=el(box,'video');
    v.playsInline=true;v.muted=i!==0;v.preload=i===0?'auto':'metadata';
    v.onerror=()=>{status.textContent='Cannot play '+name+'. Check the file path and video format.'};
    if(!config.audio)v.src=src;else {v.preload='none';v.muted=true}
    label(el(box,'figcaption'),i,name);
    const card=el(byId('angles'),'button');
    card.className='card';
    if(poster){const img=el(card,'img');img.src=poster;img.alt=''}
    label(el(card,'span'),i,name);
    box.onclick=()=>grid?view(i,false):toggle();
    card.onclick=()=>view(i,false);
    return {box,v,card};
  });
  // An optional compact audio clock avoids loading a second large video.
  const master=config.audio ? el(viewer,'audio') : cams[0].v;
  if(config.audio){master.preload='auto';master.src=config.audio;master.onerror=()=>status.textContent='The soundtrack could not be loaded.'}
  if(config.silent){master.muted=true;byId("sound").hidden=true}
  const play=v=>v.play().catch(e=>{if(e.name!=='AbortError')status.textContent=e.message});
  function sync(force=false){
    for(let i=config.audio?0:1;i<cams.length;i++){
      const {v,box}=cams[i];
      if(box.hidden){if(!v.paused)v.pause();continue}
      if(config.audio && !v.getAttribute('src')){
        if(intro.hidden){v.preload='auto';v.src=angles[i].src;v.onloadedmetadata=()=>{v.playbackRate=master.playbackRate;sync(true)}}
        continue
      }
      if(config.audio && v.readyState<1)continue;
      const drift=master.currentTime-v.currentTime;
      const hold=master.paused||master.ended||master.readyState<3;
      if(hold&&!v.paused)v.pause();
      if(force||(!v.seeking&&Math.abs(drift)>(hold?.002:2/fps))){
        v.currentTime=master.currentTime;
      }
      if(!hold&&v.paused&&!v.ended)play(v);
    }
  }
  // The soundtrack is the clock, so it waits whenever a visible camera is still loading.
  let waiting=false,lateSince=0,reserve=1.5,loaded=0,grewAt=0;
  const late=v=>!v.error&&!v.ended&&(v.readyState<3||v.seeking||Math.abs(master.currentTime-v.currentTime)>.25);
  function ahead(v){
    const t=v.currentTime,b=v.buffered;
    for(let i=0;i<b.length;i++)if(b.start(i)<=t+.1&&b.end(i)>t)return b.end(i)>=v.duration-.1?Infinity:b.end(i)-t;
    return 0
  }
  function gate(now=false){
    if(!config.audio||!total)return;
    const shown=cams.filter(c=>!c.box.hidden).map(c=>c.v),time=performance.now();
    if(waiting){
      if(now){loaded=0;grewAt=time}
      // Browsers may stop buffering while paused, so a ready frame is enough once loading stalls.
      const sum=shown.reduce((n,v)=>n+Math.min(ahead(v),reserve),0);
      if(sum>loaded+.01){loaded=sum;grewAt=time}
      const settled=time-grewAt>2000;
      if(shown.every(v=>v.error||v.ended||(!late(v)&&(settled||ahead(v)>=reserve)))){
        waiting=false;lateSince=0;
        reserve=Math.min(6,reserve*2); // Buffer more after each stall until the view or position changes.
        play(master)
      }
      return
    }
    if(master.paused||master.ended||master.duration-master.currentTime<.5||!shown.some(late)){lateSince=0;return}
    lateSince=lateSince||time;
    if(now||time-lateSince>150){waiting=true;loaded=0;grewAt=time;master.pause();byId('play').textContent='Loading…'}
  }
  function halt(){
    waiting=false;lateSince=0;master.pause();
    byId('play').textContent='▶ Play'
  }
  function view(i,multi){
    reserve=1.5;
    chosen=i;grid=multi;
    viewer.classList.toggle('multi',grid);
    byId('grid').setAttribute('aria-pressed',String(grid));
    cams.forEach(({box,card},j)=>{
      box.hidden=!grid&&i!==j;
      card.setAttribute('aria-pressed',String(i===j));
      box.classList.toggle('active',i===j);
    });
    sync(true);gate(true)
  }
  function toggle(){
    if(!total)return;
    if(waiting)halt();
    else if(master.paused){if(lastFrame>=total-1)seek(0);play(master);gate(true)}
    else halt()
  }
  function seek(frame){
    if(!total)return;
    frame=Math.max(0,Math.min(frame,total-1));
    master.currentTime=(frame+.05)/fps;reserve=1.5;
    paint(frame);sync(true);gate(true)
  }
  function clock(t){
    const c=Math.round(t*100);
    return Math.floor(c/6000)+':'+pad(Math.floor(c/100)%60)+'.'+pad(c%100)
  }
  function paint(f){
    if(f===lastFrame)return;
    lastFrame=f;slider.value=f;
    slider.style.setProperty('--progress',100*f/Math.max(1,total-1)+'%');
    byId('clock').value=clock(f/fps)+' / '+clock(total/fps);
    if(!samples[f])return;
    const [x,y,v,g,r]=samples[f];
    byId('dot').setAttribute('cx',x);byId('dot').setAttribute('cy',y);
    byId('speed').textContent=Math.round(v);
    byId('rpm').textContent=Math.round(r);
    const signed=x=>x>0?'+'+x:String(x);
    byId('lat').textContent=signed(g.toFixed(1))+' g';
    byId('steerrow').hidden=!config.steering;
    if(config.steering)byId('steer').textContent=signed(config.steering[f])+'°';
    byId('meter').style.width=Math.min(100,r*100/(config.maxRPM||14000))+'%';
    byId('place').textContent=chapters.filter(([t])=>t<=f/fps).at(-1)?.[1]||''
  }
  if(track.length){
    const xs=track.map(p=>p[0]),ys=track.map(p=>p[1]);
    const l=Math.min(...xs),t=Math.min(...ys),w=Math.max(...xs)-l,h=Math.max(...ys)-t;
    byId('track').parentElement.setAttribute('viewBox',[l,t,w,h].join(' '));
    byId('track').setAttribute('points',track.map(p=>p.join(',')).join(' '));
    byId('dot').setAttribute('r',Math.max(w,h)*.039)
  }else byId('map').hidden=true;
  byId('gauges').hidden=byId('hud').hidden=!samples.length;
  const menu=byId('chapter');
  menu.hidden=!chapters.length;
  master.onloadedmetadata=()=>{
    total=Math.round(master.duration*fps);slider.max=total-1;
    for(const [t,name] of chapters){
      menu.add(new Option(name+' · '+clock(t),Math.round(t*fps)));
      el(byId('ticks'),'i').style.left=100*t/master.duration+'%'
    }
    byId('run').textContent=angles.length+' cameras   /   '+clock(total/fps);
    byId('start').disabled=false;
    const params=new URLSearchParams(location.hash.slice(1));
    const which=Number(params.get('cam') || config.startCamera || 1)-1, sec=Number(params.get('t'));
    if(Number.isFinite(sec))seek(Math.round(sec*fps));
    if(Number.isInteger(which)&&which>=0&&which<cams.length)view(which,params.get('grid')==='1');
  };
  if(window.REPLAY && /^https?:$/.test(location.protocol)){
    const link=byId('link');
    link.hidden=false;
    link.onclick=async()=>{
      const u=new URL(location.href);
      u.hash=new URLSearchParams({cam:chosen+1,t:(Math.max(0,lastFrame)/fps).toFixed(4),grid:grid?'1':'0'});
      try{
        await navigator.clipboard.writeText(u.href);
        link.textContent='Copied';
        setTimeout(()=>link.textContent='Copy moment',1400)
      }catch{window.prompt('Copy this link',u.href)}
    }
  }
  master.onplay=()=>{byId('play').textContent='Ⅱ Pause';sync(true)};
  master.onpause=()=>{if(!waiting)byId('play').textContent='▶ Play';sync(true)};
  menu.onchange=()=>{seek(+menu.value);menu.value='';menu.blur()};
  byId('rate').onchange=e=>{master.playbackRate=+e.target.value;cams.forEach(({v})=>v.playbackRate=+e.target.value);e.target.blur()};
  byId('grid').onclick=()=>view(chosen,!grid);
  byId('hud').onclick=e=>e.target.setAttribute('aria-pressed',!viewer.classList.toggle('clean'));
  byId('screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():viewer.requestFullscreen();
  byId('play').onclick=toggle;
  byId('sound').onclick=e=>{
    master.muted=!master.muted;e.target.textContent=master.muted?'Muted':'Sound on';
    e.target.setAttribute('aria-pressed',!master.muted)
  };
  slider.oninput=()=>seek(+slider.value);
  document.onkeydown=e=>{
    if(e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!intro.hidden){if(e.key===' '){e.preventDefault();byId('start').click()}return}
    if(e.key===' ')toggle();
    else if(e.key.toLowerCase()==='m')view(chosen,!grid);
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      halt();seek(lastFrame+(e.key==='ArrowRight'?1:-1))
    }else if(+e.key>=1&&+e.key<=cams.length)view(+e.key-1,false);
    else return;
    e.preventDefault()
  };
  function update(){
    if(total&&!master.seeking){
      paint(Math.min(total-1,Math.floor(master.currentTime*fps+1e-5)));sync();gate()
    }
    requestAnimationFrame(update)
  }
  viewer.style.setProperty('--rows',Math.ceil(angles.length/(angles.length<=4?2:3)));
  viewer.style.setProperty('--mobile-rows',Math.ceil(angles.length/2));
  view(0,false);update()
}
if(window.REPLAY)launch(window.REPLAY);
else{
  byId('empty').hidden=false;
  byId('files').onchange=e=>{
    const clips=Array.from(e.target.files);
    if(!clips.length)return;
    launch({title:'Lap replay',fps:Math.min(120,Math.max(1,+byId('fps').value||25)),
      angles:clips.map(f=>({name:f.name.replace(/\.[^.]*$/,''),src:URL.createObjectURL(f)}))})
  }
}
