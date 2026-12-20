/* How I lead · BMX track helpers shared by main.js (desktop) and phone.js.
   The scene is drawn in the hero's dot language; state lives in CSS classes. */
window.BMX = {
  // a checkpoint: dotted ring with its number; .on fills it once the rider passes
  checkpoint(group, p, i) {
    group.insertAdjacentHTML('beforeend', `<g class="cp" transform="translate(${p.x} ${p.y + 34})"><circle class="cp-ring" r="14"/><circle class="cp-fill" r="15.6"/><text y="4.2">0${i + 1}</text></g>`);
    return group.lastElementChild;
  },
  // wheels turn with the distance ridden (wheel radius 11 in rider units, scaled 1.3)
  spin(len) {
    const deg = len / (11 * 1.3) * 57.2958;
    const r = document.getElementById('wheelR'), f = document.getElementById('wheelF');
    if (r) r.setAttribute('transform', `rotate(${deg.toFixed(1)} -15 14)`);
    if (f) f.setAttribute('transform', `rotate(${deg.toFixed(1)} 17 14)`);
  }
};
