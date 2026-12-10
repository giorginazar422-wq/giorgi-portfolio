const canvas = document.querySelector('.scene-particles');
const ctx = canvas.getContext('2d');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sections = Array.from(document.querySelectorAll('main section'));
const links = Array.from(document.querySelectorAll('nav a'));
const contrastZones = Array.from(document.querySelectorAll('[data-scene-dim]'));
const tau = 2 * Math.PI;
const colors = ['#ffc570','#ffdca0','#fff1d5','#477cff','#79adff','#bedcff'];
const stars = Array.from({length: 380}, () => [Math.random(), Math.random(), Math.random()]);
const dustColors = ['#5d7dc7', '#a3b8ef', '#b98854', '#edd5a9'];
const dust = Array.from({length: 1450}, (_, i) => {
  const x = Math.random();
  const lane = i % 3;
  const noise = (Math.random() + Math.random() - 1) * .28;
  const y = .17 + lane * .27 + Math.sin(x * tau * .86 + lane * 1.5) * .13 + noise;
  return {
    x, y, lane, color: dustColors[i % dustColors.length],
    light: .08 + Math.pow(Math.random(), 2.8) * .39,
    size: .55 + Math.pow(Math.random(), 2) * 1.45
  };
});
function shell(u, h, sx, sy, sz, x=0, y=0, z=0) {
  const radius = Math.sqrt(1-h*h);
  return [x+sx*radius*Math.cos(u), y+sy*h, z+sz*radius*Math.sin(u)];
}

const points = Array.from({length: 6000}, (_, i) => {
  const u = Math.random()*tau;
  const v = Math.random()*tau;
  const h = Math.random()*2-1;
  const fraction = Math.random();
  const part = Math.random();

  let rocket;
  let color;
  if(part < .6) {
    const y = -1.42 + fraction*2.38;
    const nose = Math.max(0,(-y-.44)/.98);
    const radius = .39*Math.sqrt(Math.max(0,1-nose*nose));
    rocket = [radius*Math.cos(u), y, radius*Math.sin(u)];
    color = Math.cos(u-.42) + .28*Math.sin(y*8) > .22 ? i%3 : 3+i%3;
  } else if(part < .74) {
    const a = Math.random()*tau;
    const radius = .21*Math.sqrt(fraction);
    rocket = [radius*Math.cos(a), -.42+radius*Math.sin(a), .39*Math.sqrt(1-(radius*Math.cos(a)/.39)**2)+.014];
    color = 2+i%2;
  } else if(part < .91) {
    const side = i%2===0 ? 1 : -1;
    rocket = [side*(.29+.46*fraction), .44+.58*fraction+.26*Math.random(), h*.08];
    color = 3+i%3;
  } else {
    const radius = .23*(1-fraction);
    rocket = [radius*Math.cos(u), .98+fraction*.7, radius*Math.sin(u)];
    color = i%3;
  }

  const satellite = part < .48
    ? shell(u,h,.45,.86,.44)
    : [(i%2===0 ? -1 : 1)*(.58+fraction*.92), (Math.floor(Math.random()*9)/8-.5)*.75, h*.055];
  const radius = [.71,.99,1.23][i%3]+Math.random()*.075;
  const tube = .08+.13*Math.random();
  const ring = [(radius+tube*Math.cos(v))*Math.cos(u), (radius+tube*Math.cos(v))*Math.sin(u), tube*Math.sin(v)];
  const astronaut = part < .3 ? shell(u,h,.42,.45,.37,0,-.98)
    : part < .6 ? shell(u,h,.46,.57,.32,0,-.1)
    : part < .82 ? shell(u,h,.15,.45,.19,i%2===0?-.48:.48,-.15)
    : shell(u,h,.17,.47,.20,i%2===0?-.23:.23,.68);
  return {shapes:[rocket,satellite,ring,astronaut], scatter:shell(u,h,1,1,1), color, size:.58+Math.random()*1.48};
});
let width, height, pointerX=0, pointerY=0, progress=0, lastSection=-1, startTime, pendingFrame=0;
function resize() {
  width=innerWidth;
  height=innerHeight;
  const ratio=Math.min(devicePixelRatio,1.75);
  canvas.width=width*ratio;
  canvas.height=height*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
}
function locate() {
  const index=sections.findLastIndex(section=>section.getBoundingClientRect().top<=height*.42);
  if(index!==lastSection){
    links.forEach(link=>{
      if(link.hash==='#'+sections[index]?.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    lastSection=index;
  }
  for(let i=0;i<sections.length-1;i++){
    const start=sections[i].offsetTop;
    const end=Math.min(sections[i+1].offsetTop,document.documentElement.scrollHeight-height);
    if(scrollY<end) return i+Math.max(0,(scrollY-start)/(end-start));
  }
  return 3;
}
function drawDust(time) {
  ctx.fillStyle = '#d6e2ff';
  for (const [x, y, depth] of stars) {
    ctx.globalAlpha = .13 + depth * .42;
    const size = depth * 1.15 + .4;
    ctx.fillRect(x * width, y * height, size, size);
  }
  const drift = reduced.matches ? 0 : time * .000006;
  const maxDust = width <= 760 ? 850 : dust.length;
  for (let i = 0; i < maxDust; i++) {
    const {x, y, lane, color, light, size} = dust[i];
    const left = ((x + (lane + 1) * drift + progress * .07) % 1) * width;
    const top = ((y + 1 + progress * (.065 + lane * .027)) % 1) * height;
    ctx.fillStyle = color;
    ctx.globalAlpha = light;
    ctx.fillRect(left, top, size, size);
  }
}

function softenBehindText() {
  if (!document.documentElement.classList.contains('particle-interface')) return;
  ctx.save();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'destination-out';

  for (const zone of contrastZones) {
    const {left, top, right, bottom, width: w, height: h} = zone.getBoundingClientRect();
    if (!w || !h || bottom < -96 || top > height + 96) continue;
    const dim = Number(zone.dataset.sceneDim);
    ctx.save();

    if (zone.hasAttribute('data-fixed')) {
      ctx.fillStyle = `rgba(0,0,0,${dim})`;
      ctx.fillRect(left, top, right - left, h);
    } else {
      ctx.translate(left + w / 2, top + h / 2);
      ctx.scale(w * .62 + 38, h * .66 + 44);
      const fade = ctx.createRadialGradient(0, 0, .16, 0, 0, 1);
      fade.addColorStop(0, `rgba(0,0,0,${dim})`);
      fade.addColorStop(.72, `rgba(0,0,0,${dim * .86})`);
      fade.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fade;
      ctx.fillRect(-1, -1, 2, 2);
    }

    ctx.restore();
  }

  ctx.restore();
}

function draw(time) {
  pendingFrame=0;
  startTime ??= time;
  const target=locate();
  progress=reduced.matches ? Math.round(target) : progress+(target-progress)*.09;
  const stage=Math.min(2,Math.floor(progress));
  const mix=progress-stage;
  const blend=mix*mix*(3-2*mix);
  const mobile=width<=760;
  const centers=mobile?[.52,.35,.55,.65]:[.74,.29,.76,.76];
  const centerX=width*(centers[stage]+(centers[stage+1]-centers[stage])*blend);
  const centerY=height*(mobile ? .32 : .53);
  const size=Math.min(width*(mobile?.31:.205),height*(mobile?.135:.25));
  const turn=reduced.matches ? .25 : .3+Math.sin(time*.00049)*.65+pointerX*.24+progress*.66;
  const pitch=.13+pointerY*.19+progress*.21;
  const tilt=-.60+progress*.22;
  const ct=Math.cos(tilt), st=Math.sin(tilt);
  const cs=Math.cos(turn), sn=Math.sin(turn), cp=Math.cos(pitch), sp=Math.sin(pitch);
  const burst=reduced.matches ? 0 : Math.pow(Math.sin(Math.min(1,mix)*Math.PI),1.3)*1.56;
  const assemble=reduced.matches ? 1 : 1-Math.pow(1-Math.max(0,Math.min(1,(time-startTime)/1600)),3);
  const spread=burst+(1-assemble)*2.1;
  ctx.clearRect(0,0,width,height);
  drawDust(time);
  for(let i=0;i<(mobile?3900:points.length);i++){
    const {shapes,scatter,color,size:dot}=points[i];
    const a=shapes[stage], b=shapes[stage+1];
    const x=(a[0]+(b[0]-a[0])*blend)*(1-burst*.41)+scatter[0]*spread;
    const y=(a[1]+(b[1]-a[1])*blend)*(1-burst*.41)+scatter[1]*spread;
    const z=(a[2]+(b[2]-a[2])*blend)*(1-burst*.41)+scatter[2]*spread;
    const rx=x*cs+z*sn;
    const rz=z*cs-x*sn;
    const ry=y*cp-rz*sp;
    const depth=y*sp+rz*cp;
    const scale=3.8/(3.8-depth);
    ctx.globalAlpha=Math.max(.25,Math.min(1,.76+depth*.31-burst*.19));
    ctx.fillStyle=colors[color];
    ctx.fillRect(centerX+(rx*ct-ry*st)*size*scale,centerY+(rx*st+ry*ct)*size*scale,dot*scale,dot*scale);
  }
  softenBehindText();
  ctx.globalAlpha=1;
  if(!reduced.matches) schedule();
}
function schedule() {
  if(!pendingFrame) pendingFrame=requestAnimationFrame(draw);
}
addEventListener('resize',()=>{
  resize();
  schedule();
});
addEventListener('scroll',()=>{if(reduced.matches) schedule();},{passive:true});
addEventListener('pointermove',event=> {
  if(reduced.matches) return;
  pointerX=(event.clientX/width-.5)*2;
  pointerY=(event.clientY/height-.5)*2;
});
reduced.addEventListener('change',schedule);
resize();
schedule();
