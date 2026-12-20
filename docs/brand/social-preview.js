/* Draws the still sea behind the social preview: the gateway's water, seabed contours, motes and two sonar rings.
   Seeded, so every render is the same image. */
(function () {
  var c = document.getElementById('sea'), x = c.getContext('2d'), W = 1280, H = 640, s = 7;
  function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#10394a'); g.addColorStop(1, '#03090d');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  var r = x.createRadialGradient(380, -160, 0, 380, -160, 760); r.addColorStop(0, 'rgba(127,198,211,.22)'); r.addColorStop(1, 'rgba(127,198,211,0)');
  x.fillStyle = r; x.fillRect(0, 0, W, H);
  for (var k = 0; k < 7; k++) {
    x.beginPath();
    for (var px = 0; px <= W; px += 8) {
      var y = 500 + k * 22 + Math.sin(px * 0.006 + k * 1.7) * (16 + k * 6) + Math.sin(px * 0.017 + k * 3.2) * (6 + k * 2);
      if (px === 0) x.moveTo(px, y); else x.lineTo(px, y);
    }
    x.strokeStyle = 'rgba(201,164,92,' + (0.07 + k * 0.03) + ')'; x.lineWidth = 1; x.stroke();
  }
  for (var i = 0; i < 110; i++) { x.beginPath(); x.arc(rnd() * W, rnd() * H, rnd() * 1.6 + .3, 0, 6.283); x.fillStyle = 'rgba(185,215,222,.28)'; x.fill(); }
  [[1040, 210, 150, .55], [1040, 210, 260, .3], [1040, 210, 380, .14]].forEach(function (p) {
    x.beginPath(); x.arc(p[0], p[1], p[2], 0, 6.283); x.strokeStyle = 'rgba(127,198,211,' + p[3] + ')'; x.lineWidth = 1.5; x.stroke();
  });
  x.beginPath(); x.arc(1040, 210, 5, 0, 6.283); x.fillStyle = '#c9a45c'; x.fill();
})();
