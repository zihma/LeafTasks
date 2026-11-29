'use strict';
// Adapted from UI Moments by Guanmo. See UI-Moments-LICENSE.txt and README.md.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const motionTimeScale = 1.5;
function playMotion(node, frames, duration, easing = 'ease-out') {
  if (!node || reducedMotion.matches || !node.animate) return;
  return node.animate(frames, {duration: duration * motionTimeScale, easing});
}
function scatter(anchor, leaves = false) {
  if (!anchor || reducedMotion.matches || !anchor.animate) return;
  const area = document.createElement('span');
  area.className = 'particles' + (leaves ? ' leaves' : '');
  area.setAttribute('aria-hidden', 'true');
  anchor.append(area);
  const count = leaves ? 12 : 8;
  for (let i = 0; i < count; i++) {
    const dot = document.createElement('i');
    area.append(dot);
    const angle = i / count * Math.PI * 2 + .2;
    const radius = (i % 2 ? 24 : 33) * (leaves ? 2 : 1);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    playMotion(dot, [
      {transform:'scale(.5)', opacity:1},
      {transform:`translate(${x}px,${y}px) rotate(${i * 37}deg)`, opacity:1, offset:.65},
      {transform:`translate(${x * 1.18}px,${y + (leaves ? 22 : 0)}px) rotate(${i * 49}deg) scale(.45)`, opacity:0}
    ], leaves ? 790 : 430,'cubic-bezier(.15,.75,.3,1)');
  }
  setTimeout(() => area.remove(), (leaves ? 820 : 460) * motionTimeScale);
}
function flipTab(start, tab) {
  const delta = start.left - tab.getBoundingClientRect().left;
  const turn = delta < 0 ? 1 : -1;
  playMotion(tab.firstElementChild, [
    {transform:`translateX(${delta}px) scaleX(${start.width / tab.offsetWidth})`},
    {transform:`translateX(${delta / 2}px) perspective(240px) rotateY(${turn * 80}deg) scaleY(1.08)`,offset:.5},
    {transform:`rotateY(${turn * 180}deg)`}
  ], 390, 'cubic-bezier(.45,.05,.25,1)');
}

function revealCard(card) {
  const bounds = card.getBoundingClientRect();
  const dockTop = document.getElementById('add').getBoundingClientRect().top;
  if (bounds.top < 0 || bounds.bottom > dockTop) {
    card.scrollIntoView({block:'center',behavior:'auto'});
  }
  playMotion(card,[
    {opacity:.15,transform:'translateY(22px) scale(.94)',clipPath:'inset(0 0 48% 0 round 20px)'},
    {opacity:1,transform:'translateY(-2px) scale(1.008)',clipPath:'inset(0 round 20px)',offset:.73},
    {opacity:1,transform:'none',clipPath:'inset(0 round 0px)'}
  ],520,'cubic-bezier(.2,.75,.25,1)');
  playMotion(card.querySelector('.row'),[
    {backgroundColor:'#afdfb8'}, {backgroundColor:getComputedStyle(card.querySelector('.row')).backgroundColor}
  ],800);
}

function finishCard(card, refresh) {
  if (reducedMotion.matches || !card.animate) { refresh(); return; }
  const height = card.offsetHeight+'px';
  const margin = getComputedStyle(card).marginBottom;
  card.classList.add('finishing');
  card.setAttribute('inert','');
  card.querySelectorAll('button').forEach(button=>button.disabled=true);
  const animation = card.animate([
    {height,marginBottom:margin,opacity:1,transform:'none'},
    {height,marginBottom:margin,opacity:1,transform:'none',offset:.6},
    {height:'0px',marginBottom:'0px',opacity:0,transform:'translateX(12px)'}
  ],{duration:580 * motionTimeScale,easing:'ease-in-out',fill:'forwards'});
  animation.onfinish = animation.oncancel = refresh;
}
