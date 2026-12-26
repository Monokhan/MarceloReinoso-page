// Portada: sondajes en 3D con ley de corte interactiva.
{
  const { largo, sondajes } = window.SONDAJES;
  const lienzo = document.getElementById("lienzo");
  const ctx = lienzo.getContext("2d");
  const control = document.getElementById("ley");
  const lectura = document.getElementById("lectura");
  const svg = document.getElementById("curvas");
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = (v, d = 0) => v.toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d });

  // Cada compósito es un tramo recto: extremos en metros y ley en % Cu.
  const tramos = [];
  for (const [x, y, z, dx, dy, dz, leyes] of sondajes) {
    leyes.forEach((v, i) => {
      if (v < 0) return;
      const a = i * largo, b = a + largo;
      tramos.push({ p: [x + dx * a, y + dy * a, z + dz * a], q: [x + dx * b, y + dy * b, z + dz * b], fondo: b, cu: v / 1000 });
    });
  }
  const fondoMax = Math.max(...tramos.map((t) => t.fondo));
  const zMedio = Math.min(...tramos.map((t) => t.q[2])) / 2;

  // Escala secuencial: más cobre, más oscuro.
  const RAMPA = [[156, 196, 190], [27, 143, 138], [10, 74, 69], [6, 32, 40]];
  const color = (cu) => {
    const t = Math.min(cu / 0.9, 0.999) * (RAMPA.length - 1), i = Math.floor(t);
    return `rgb(${RAMPA[i].map((c, k) => Math.round(c + (RAMPA[i + 1][k] - c) * (t - i))).join()})`;
  };
  tramos.forEach((t) => (t.color = color(t.cu)));

  let giro = 0.5, corte = +control.value, avance = quieto ? 1 : 0, ancho = 0, alto = 0, pedido = 0;
  const INCLINACION = 0.33;

  function dibujar() {
    pedido = 0;
    ctx.clearRect(0, 0, ancho, alto);
    const c = Math.cos(giro), s = Math.sin(giro), si = Math.sin(INCLINACION), co = Math.cos(INCLINACION);
    const k = Math.min(ancho / 900, alto / 800);
    const px = ancho / 2, py = alto / 2 + 14;
    const ver = ([x, y, z]) => {
      const u = x * c - y * s, v = x * s + y * c;
      return [px + u * k, py - (v * si + (z - zMedio) * co) * k, v];
    };
    const orden = tramos.filter((t) => t.fondo <= avance * fondoMax + largo)
      .map((t) => [ver(t.p), ver(t.q), t]).sort((a, b) => b[0][2] - a[0][2]);
    const grueso = Math.max(3, 9 * k);
    for (const [a, b, t] of orden) {
      const sobre = t.cu >= corte;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      ctx.lineWidth = sobre ? grueso : 1;
      ctx.strokeStyle = sobre ? t.color : "rgba(29,43,51,.28)";
      ctx.stroke();
    }
    ctx.fillStyle = "#1d2b33";
    for (const h of sondajes) { const [x, y] = ver(h); ctx.beginPath(); ctx.arc(x, y, Math.max(1.6, 3 * k), 0, 7); ctx.fill(); }
    // Escala gráfica: la proyección es ortogonal, así que vale para toda la vista.
    const m = 200 * k, ex = ancho - m - 40, ey = alto - 14;
    ctx.fillRect(ex, ey, m, 3);
    ctx.font = '550 14px "Sofia Sans", sans-serif';
    ctx.fillText("200 m", ex, ey - 8);
  }
  const pedir = () => { pedido ||= requestAnimationFrame(dibujar); };

  // Curvas ley de corte contra metros y ley media.
  const PASOS = 91;
  const curva = Array.from({ length: PASOS }, (_, i) => {
    const s = tramos.filter((t) => t.cu >= i / 100 - 1e-9);
    return { metros: s.length * largo, media: s.length ? s.reduce((a, t) => a + t.cu, 0) / s.length : null };
  });
  function trazarCurvas() {
    const w = svg.clientWidth, h = svg.clientHeight, m = 12; // m: mitad del cursor del control
    const x = (i) => m + (i / (PASOS - 1)) * (w - 2 * m);
    const y1 = (v) => h - 4 - (v / curva[0].metros) * (h - 26), y2 = (v) => h - 4 - v * (h - 26);
    const i = Math.round(corte * 100), { metros, media } = curva[i];
    const linea = (f) => curva.map((p, j) => (p.media === null ? "" : `${j ? "L" : "M"}${x(j).toFixed(1)} ${f(p).toFixed(1)}`)).join("");
    svg.innerHTML =
      `<path d="${linea((p) => y1(p.metros))}L${x(PASOS - 1)} ${h}L${x(0)} ${h}Z" fill="#1b8f8a" opacity=".28"/>` +
      `<path d="${linea((p) => y1(p.metros))}" fill="none" stroke="#0a4a45" stroke-width="2.5"/>` +
      `<path d="${linea((p) => y2(p.media))}" fill="none" stroke="#1d2b33" stroke-width="2.5" stroke-dasharray="7 5"/>` +
      `<path d="M${x(i)} 18V${h}" stroke="#1d2b33" stroke-width="1.5"/>` +
      `<circle cx="${x(i)}" cy="${y1(metros)}" r="5" fill="#0a4a45"/><circle cx="${x(i)}" cy="${y2(media)}" r="5" fill="#1d2b33"/>` +
      `<text x="${x(3)}" y="12">Metros sobre el corte</text><text x="${w - m}" y="12" text-anchor="end">Ley media</text>`;
    lectura.textContent = `Con una ley de corte de ${num(corte, 2)} % quedan ${num(metros)} m de sondaje, con ${num(media, 2)} % de cobre en promedio.`;
    control.setAttribute("aria-valuetext", `${num(corte, 2)} % de cobre`);
  }

  function medir() {
    const r = lienzo.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    ancho = r.width; alto = r.height;
    lienzo.width = ancho * d; lienzo.height = alto * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    dibujar(); trazarCurvas();
  }
  new ResizeObserver(medir).observe(lienzo);
  document.fonts?.ready.then(pedir);

  control.addEventListener("input", () => { corte = +control.value; pedir(); trazarCurvas(); });
  let previo = null;
  lienzo.addEventListener("pointerdown", (e) => { previo = e.clientX; lienzo.setPointerCapture(e.pointerId); });
  lienzo.addEventListener("pointermove", (e) => {
    if (previo === null) return;
    giro += (e.clientX - previo) * 0.006; previo = e.clientX; pedir();
  });
  for (const fin of ["pointerup", "pointercancel"]) lienzo.addEventListener(fin, () => (previo = null));
  lienzo.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: -0.12, ArrowRight: 0.12 }[e.key];
    if (d) { giro += d; pedir(); e.preventDefault(); }
  });

  // Al cargar, los sondajes se perforan una sola vez.
  if (!quieto) {
    let t0;
    const perforar = (t) => {
      t0 ??= t;
      avance = Math.min(1, (t - t0) / 1800);
      dibujar();
      if (avance < 1) requestAnimationFrame(perforar);
    };
    requestAnimationFrame(perforar);
  }
}
