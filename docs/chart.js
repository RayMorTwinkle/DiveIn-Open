// A bathymetric line drawing. A resize rebuilds it at the display's actual density.
(() => {
  const canvas = document.querySelector("#water");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  function paint() {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    const center = width < 750 ? [width * .62, height * .72] : [width * .74, height * .44];
    const radius = Math.max(width * .60, height * .96);
    for (let ring = 0; ring < 110; ring++) {
      const r = (.12 + ring * .012) * radius;
      const fade = .13 + .15 * (.5 + .5 * Math.sin(ring / 9));
      ctx.beginPath();
      for (let j = 0; j <= 280; j++) {
        const a = j / 280 * 2 * Math.PI;
        const warp = Math.sin(a * 3 + r / 175) * .09 + Math.cos(a * 5 - r / 240) * .055 + Math.sin(a * 9 + r / 123) * .018;
        const x = center[0] + Math.cos(a) * r * (1 + warp) * 1.31;
        const y = center[1] + Math.sin(a) * r * (1 + warp) * .71 - Math.cos(a) * r * .12;
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(124,220,198,' + fade + ')';
      ctx.lineWidth = ring % 6 === 0 ? 1.1 : .58;
      ctx.stroke();
    }
    const shade = ctx.createLinearGradient(0, 0, width, 0);
    shade.addColorStop(0, "rgba(6,29,36,.82)");
    shade.addColorStop(.47, "rgba(6,29,36,.35)");
    shade.addColorStop(.8, "rgba(6,29,36,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }
  new ResizeObserver(paint).observe(canvas);
})();
