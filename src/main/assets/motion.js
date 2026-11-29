'use strict';
// Adapted from UI Moments by Guanmo. See UI-Moments-LICENSE.txt and README.md.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function playMotion(node, frames, duration, easing = 'ease-out') {
  if (!node || reducedMotion.matches || !node.animate) return;
  return node.animate(frames, {duration, easing});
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
  setTimeout(() => area.remove(), leaves ? 820 : 460);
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
