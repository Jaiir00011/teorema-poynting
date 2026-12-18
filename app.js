const canvas = document.getElementById('canvasOnda');
const ctx = canvas.getContext('2d');
const canvasWrapper = document.querySelector('.canvas-wrapper');
const btnFullscreen = document.getElementById('btnFullscreen');

// Alternar Modo Oscuro / Claro (Silueta Sol / Luna)
const btnTema = document.getElementById('btnTema');
const iconoSol = document.getElementById('iconoSol');
const iconoLuna = document.getElementById('iconoLuna');

btnTema.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  const esOscuro = document.body.classList.contains('dark-mode');
  iconoSol.style.display = esOscuro ? 'block' : 'none';
  iconoLuna.style.display = esOscuro ? 'none' : 'block';
});

// Selector Modo 2D / 3D
const btnModo3D = document.getElementById('btnModo3D');
const btnModo2D = document.getElementById('btnModo2D');
const barraVistas3D = document.getElementById('barraVistas3D');
const barraZoom3D = document.getElementById('barraZoom3D');
let modoVista = '3D';

// Controles de simulación
const sliderE = document.getElementById('sliderE');
const inputE = document.getElementById('inputE');
const sliderW = document.getElementById('sliderW');
const sliderSigma = document.getElementById('sliderSigma');
const btnPausa = document.getElementById('btnPausa');
const btnVacio = document.getElementById('btnVacio');
const btnPerdidas = document.getElementById('btnPerdidas');

const valW = document.getElementById('valW');
const valSigma = document.getElementById('valSigma');
const lecturaS = document.getElementById('lecturaS');
const lecturaSprom = document.getElementById('lecturaSprom');
const lecturaJ = document.getElementById('lecturaJ');
const lecturaJprom = document.getElementById('lecturaJprom');

let tiempo = 0;
let pausado = false;
const eta0 = 376.73;
const eps0 = 8.854e-12;
let erSimulacion = 1;

// Variables de cámara 3D
let rotY = -0.55;
let rotX = 0.36;
let zoom = 1.0;
let arrastrando = false;
let prevMouseX = 0;
let prevMouseY = 0;

btnModo3D.addEventListener('click', () => {
  modoVista = '3D';
  btnModo3D.classList.add('active');
  btnModo2D.classList.remove('active');
  barraVistas3D.style.display = 'flex';
  barraZoom3D.style.display = 'flex';
  canvas.style.cursor = 'grab';
});

btnModo2D.addEventListener('click', () => {
  modoVista = '2D';
  btnModo2D.classList.add('active');
  btnModo3D.classList.remove('active');
  barraVistas3D.style.display = 'none';
  barraZoom3D.style.display = 'none';
  canvas.style.cursor = 'default';
});

btnFullscreen.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    canvasWrapper.requestFullscreen().catch(err => console.log(err));
  } else {
    document.exitFullscreen();
  }
});

document.addEventListener('fullscreenchange', () => {
  if (document.fullscreenElement) {
    btnFullscreen.textContent = '✕ Salir Pantalla Completa';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  } else {
    btnFullscreen.textContent = '⛶ Pantalla Completa';
    canvas.width = 760;
    canvas.height = 400;
  }
});
document.getElementById('vistaIso').addEventListener('click', () => {
  rotY = -0.55;
  rotX = 0.36;
  zoom = 1.0;
});
document.getElementById('vistaFrontal').addEventListener('click', () => {
  rotY = -Math.PI / 2;
  rotX = 0;
});
document.getElementById('vistaSuperior').addEventListener('click', () => {
  rotY = 0;
  rotX = Math.PI / 2 - 0.02;
});
document.getElementById('vistaLateral').addEventListener('click', () => {
  rotY = 0;
  rotX = 0;
});

document.getElementById('btnZoomIn').addEventListener('click', () => {
  zoom = Math.min(2.2, zoom + 0.18);
});
document.getElementById('btnZoomOut').addEventListener('click', () => {
  zoom = Math.max(0.5, zoom - 0.18);
});

canvas.addEventListener('wheel', (e) => {
  if (modoVista !== '3D') return;
  e.preventDefault();
  zoom += e.deltaY * -0.001;
  zoom = Math.max(0.5, Math.min(2.2, zoom));
}, { passive: false });

canvas.style.cursor = 'grab';

canvas.addEventListener('mousedown', (e) => {
  if (modoVista !== '3D') return;
  arrastrando = true;
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;
  canvas.style.cursor = 'grabbing';
});

window.addEventListener('mouseup', () => {
  arrastrando = false;
  if (modoVista === '3D') canvas.style.cursor = 'grab';
});

window.addEventListener('mousemove', (e) => {
  if (!arrastrando || modoVista !== '3D') return;
  const dx = e.clientX - prevMouseX;
  const dy = e.clientY - prevMouseY;
  rotY += dx * 0.008;
  rotX -= dy * 0.008;
  rotX = Math.max(-1.55, Math.min(1.55, rotX));
  prevMouseX = e.clientX;
  prevMouseY = e.clientY;
});

canvas.addEventListener('touchstart', (e) => {
  if (modoVista !== '3D') return;
  if (e.touches.length === 1) {
    arrastrando = true;
    prevMouseX = e.touches[0].clientX;
    prevMouseY = e.touches[0].clientY;
  }
});
canvas.addEventListener('touchend', () => { arrastrando = false; });
canvas.addEventListener('touchmove', (e) => {
  if (!arrastrando || modoVista !== '3D' || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - prevMouseX;
  const dy = e.touches[0].clientY - prevMouseY;
  rotY += dx * 0.008;
  rotX = Math.max(-1.55, Math.min(1.55, rotX - dy * 0.008));
  prevMouseX = e.touches[0].clientX;
  prevMouseY = e.touches[0].clientY;
});

function proyectar3D(x, y, z) {
  const cosY = Math.cos(rotY);
  const sinY = Math.sin(rotY);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rotX);
  const sinX = Math.sin(rotX);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const fov = 580;
  const escalaBase = document.fullscreenElement ? 1.45 : 1.0;
  const escala = (fov / (fov + z2 + 120)) * zoom * escalaBase;

  return {
    x: canvas.width / 2 + x1 * escala,
    y: canvas.height / 2 - y2 * escala,
    escala: escala
  };
}

function dibujarFlecha2D(x1, y1, x2, y2, color, grosor = 2.2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const largo = Math.hypot(dx, dy);
  if (largo < 5) return;

  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = grosor;

  const angulo = Math.atan2(dy, dx);
  const headLen = Math.min(11, Math.max(6, largo * 0.42));

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - headLen * 0.6 * Math.cos(angulo), y2 - headLen * 0.6 * Math.sin(angulo));
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLen * Math.cos(angulo - Math.PI / 5), y2 - headLen * Math.sin(angulo - Math.PI / 5));
  ctx.lineTo(x2 - headLen * Math.cos(angulo + Math.PI / 5), y2 - headLen * Math.sin(angulo + Math.PI / 5));
  ctx.closePath();
  ctx.fill();
}

function dibujarFlecha3D(x1, y1, z1, x2, y2, z2, color, grosor = 2.2) {
  const p1 = proyectar3D(x1, y1, z1);
  const p2 = proyectar3D(x2, y2, z2);
  dibujarFlecha2D(p1.x, p1.y, p2.x, p2.y, color, Math.max(1.4, grosor * p2.escala));
}

function dibujarRejillaPiso() {
  const yPiso = -110;
  const rango = 280;
  const paso = 35;

  ctx.strokeStyle = 'rgba(161, 161, 170, 0.16)';
  ctx.lineWidth = 1;

  for (let i = -rango; i <= rango; i += paso) {
    const p1 = proyectar3D(-rango, yPiso, i);
    const p2 = proyectar3D(rango, yPiso, i);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    const p3 = proyectar3D(i, yPiso, -rango);
    const p4 = proyectar3D(i, yPiso, rango);
    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.stroke();
  }
}
btnPausa.addEventListener('click', () => {
  pausado = !pausado;
});

sliderE.addEventListener('input', () => {
  inputE.value = sliderE.value;
});

inputE.addEventListener('input', () => {
  let val = parseFloat(inputE.value);
  if (isNaN(val)) {
    sliderE.value = 0;
    return;
  }
  if (val < 0) {
    val = 0;
    inputE.value = 0;
  } else if (val > 1000) {
    val = 1000;
    inputE.value = 1000;
  }
  sliderE.value = val;
});

btnVacio.addEventListener('click', () => {
  sliderE.value = 250;
  inputE.value = 250;
  sliderW.value = 2.0;
  sliderSigma.value = 0;
  erSimulacion = 1;
});

btnPerdidas.addEventListener('click', () => {
  sliderE.value = 450;
  inputE.value = 450;
  sliderW.value = 2.5;
  sliderSigma.value = 0.010;
  erSimulacion = 1;
});

// Pestañas teóricas
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    const targetId = 'tab-' + btn.getAttribute('data-tab');
    document.getElementById(targetId).classList.add('active');
  });
});

// Calculadora Interactiva con modo enfoque y procedimiento individual
const calcE0 = document.getElementById('calcE0');
const btnsMedio = document.querySelectorAll('.btn-medio');
const resH0 = document.getElementById('resH0');
const resSprom = document.getElementById('resSprom');
const resSmax = document.getElementById('resSmax');
const resUprom = document.getElementById('resUprom');

const contenedorResultados = document.getElementById('contenedorResultados');
const todasLasTarjetas = document.querySelectorAll('.res-box');
const btnsProc = document.querySelectorAll('.btn-proc');
const btnsVolver = document.querySelectorAll('.btn-volver');

let erSeleccionado = 1;

function actualizarCalculadora() {
  let E0 = parseFloat(calcE0.value);
  if (isNaN(E0)) {
    E0 = 0;
  } else if (E0 < 0) {
    E0 = 0;
    calcE0.value = 0;
  } else if (E0 > 1000) {
    E0 = 1000;
    calcE0.value = 1000;
  }

  const eta = eta0 / Math.sqrt(erSeleccionado);
  const H0 = E0 / eta;
  const Sprom = (E0 * E0) / (2 * eta);
  const Smax = (E0 * E0) / eta;
  const Uprom = 0.5 * eps0 * erSeleccionado * (E0 * E0);
  const Uprom_nJ = Uprom * 1e9;

  resH0.textContent = H0.toFixed(3) + ' A/m';
  resSprom.textContent = Sprom.toFixed(2) + ' W/m²';
  resSmax.textContent = Smax.toFixed(2) + ' W/m²';
  resUprom.textContent = Uprom_nJ.toFixed(2) + ' nJ/m³';

      document.getElementById('proc-H0').innerHTML = `
    <p><b>Paso 1 (Impedancia intrínseca del medio):</b></p>
    <div class="formula">$\\eta = \\eta_0 / \\sqrt{\\varepsilon_r} = 376.73 / \\sqrt{${erSeleccionado}} = ${eta.toFixed(2)}\\ \\Omega$</div>
    <p><b>Paso 2 (Relación de onda plana):</b></p>
    <div class="formula">$H_0 = E_0 / \\eta = ${E0} / ${eta.toFixed(2)} = ${H0.toFixed(3)}\\ \\text{A/m}$</div>
    <div class="proc-explicacion"><b>Interpretación física:</b> En una onda electromagnética plana, la amplitud del campo magnético ($H_0$) es directamente proporcional al campo eléctrico ($E_0$) e inversamente proporcional a la impedancia ($\\eta$) que opone el medio.</div>
  `;

  document.getElementById('proc-Sprom').innerHTML = `
    <p><b>Paso 1 (Impedancia intrínseca del medio):</b></p>
    <div class="formula">$\\eta = \\eta_0 / \\sqrt{\\varepsilon_r} = 376.73 / \\sqrt{${erSeleccionado}} = ${eta.toFixed(2)}\\ \\Omega$</div>
    <p><b>Paso 2 (Valor medio temporal del vector de Poynting):</b></p>
    <div class="formula">$\\langle S \\rangle = (1/2) E 0 H 0 = E 0^  2 / (2\\eta) = ${E0}^2 / (2 \\times ${eta.toFixed(2)}) = ${Sprom.toFixed(2)}\\ \\text{W/m}^2$</div>
    <div class="proc-explicacion"><b>Interpretación física:</b> Representa la densidad de potencia real promedio que transporta la onda por unidad de área y que puede ser captada por una antena o sensor.</div>
  `;

  document.getElementById('proc-Smax').innerHTML = `
    <p><b>Paso 1 (Impedancia intrínseca del medio):</b></p>
    <div class="formula">$\\eta = \\eta_0 / \\sqrt{\\varepsilon_r} = 376.73 / \\sqrt{${erSeleccionado}} = ${eta.toFixed(2)}\\ \\Omega$</div>
    <p><b>Paso 2 (Potencia instantánea máxima cuando $\\sin(\\omega t - kz) = \\pm 1$):</b></p>
    <div class="formula">$S_{\\text{max}} = E0^2 / \\eta = ${E0}  ^2 / ${eta.toFixed(2)} = ${Smax.toFixed(2)}\\ \\text{W/m}^2$</div>
    <div class="proc-explicacion"><b>Interpretación física:</b> Es el valor crestal instantáneo del flujo de energía; en una onda sinusoidal siempre equivale exactamente al doble del flujo promedio ($S_{\\text{max}} = 2\\langle S \\rangle$).</div>
  `;

  document.getElementById('proc-Uprom').innerHTML = `
    <p><b>Paso 1 (Permitividad absoluta del medio):</b></p>
    <div class="formula">$\\varepsilon = \\varepsilon_0 \\varepsilon_r = (8.854 \\times 10^{-12})(${erSeleccionado}) = ${(eps0 * erSeleccionado).toExponential(3)}\\ \\text{F/m}$</div>
    <p><b>Paso 2 (Equipartición de energía eléctrica y magnética):</b></p>
    <div class="formula">$\\langle u \\rangle = \\langle u_e \\rangle + \\langle u_m \\rangle = (1/4)\\varepsilon E 0^  2 + (1/4)\\mu H 0^  2 = (1/2)\\varepsilon E 0^  2$</div>
    <p><b>Paso 3 (Sustitución numérica):</b></p>
    <div class="formula">$\\langle u \\rangle = 0.5 \\times ${(eps0 * erSeleccionado).toExponential(3)} \\times (${E0}^2) = ${Uprom.toExponential(3)}\\ \\text{J/m}^3 = ${Uprom_nJ.toFixed(2)}\\ \\text{nJ/m}^3$</div>
    <div class="proc-explicacion"><b>Interpretación física:</b> Indica cuánta energía electromagnética total se encuentra almacenada por cada metro cúbico del espacio mientras viaja la onda (mitad eléctrica y mitad magnética).</div>
  `;



  if (window.renderMathInElement) {
    renderMathInElement(contenedorResultados, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }
}
btnsProc.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.getAttribute('data-target');
    contenedorResultados.classList.add('modo-enfoque');

        todasLasTarjetas.forEach(card => {
      if (card.getAttribute('data-card') === target) {
        card.style.display = 'flex';
        card.querySelector('.btn-proc').style.display = 'none';
        card.querySelector('.btn-volver').style.display = 'inline-block';
        card.querySelector('.proc-detalle').style.display = 'block';
      } else {
        card.style.display = 'none';
      }
    });
    actualizarCalculadora();
      });
});

btnsVolver.forEach(btn => {
  btn.addEventListener('click', () => {
    contenedorResultados.classList.remove('modo-enfoque');

    todasLasTarjetas.forEach(card => {
      card.style.display = 'flex';
      card.querySelector('.btn-proc').style.display = 'block';
      card.querySelector('.btn-volver').style.display = 'none';
      card.querySelector('.proc-detalle').style.display = 'none';
    });
  });
});

btnsMedio.forEach(btn => {
  btn.addEventListener('click', () => {
    btnsMedio.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    erSeleccionado = parseFloat(btn.getAttribute('data-er')) || 1;
    actualizarCalculadora();
  });
});

calcE0.addEventListener('input', actualizarCalculadora);
actualizarCalculadora();

const btnCargarSim = document.getElementById('btnCargarSim');
btnCargarSim.addEventListener('click', () => {
  let valE = Math.max(0, Math.min(1000, parseFloat(calcE0.value) || 0));
  inputE.value = valE;
  sliderE.value = valE;
  sliderSigma.value = 0;
  erSimulacion = erSeleccionado;

  document.getElementById('contenedorCanvas').scrollIntoView({ behavior: 'smooth' });
});

function renderizar3D(E0_visual, w, sigma) {
  dibujarRejillaPiso();

  const zInicio = -240;
  const zFin = 250;
  const k = 0.025;

  dibujarFlecha3D(zInicio, 0, 0, zFin + 25, 0, 0, '#71717a', 2.0);
  dibujarFlecha3D(zInicio, -100, 0, zInicio, 105, 0, '#52525b', 1.8);
  dibujarFlecha3D(zInicio, 0, -100, zInicio, 0, 105, '#52525b', 1.8);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 12px sans-serif';
  const pZ = proyectar3D(zFin + 32, 0, 0);
  const pY = proyectar3D(zInicio, 115, 0);
  const pX = proyectar3D(zInicio, 0, 115);
  ctx.fillText('+Z (S)', pZ.x - 10, pZ.y + 4);
  ctx.fillText('+X (E)', pY.x - 15, pY.y - 5);
  ctx.fillText('+Y (H)', pX.x + 5, pX.y + 4);

  if (E0_visual > 0) {
    ctx.beginPath();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
    ctx.lineWidth = 1.6;
    for (let z = zInicio; z <= zFin; z += 5) {
      const dist = z - zInicio;
      const atenuacion = Math.exp(-sigma * dist * 0.45);
      const E_val = E0_visual * atenuacion * Math.sin(w * tiempo - k * dist);
      const p = proyectar3D(z, E_val, 0);
      if (z === zInicio) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1.6;
    for (let z = zInicio; z <= zFin; z += 5) {
      const dist = z - zInicio;
      const atenuacion = Math.exp(-sigma * dist * 0.45);
      const H_val = E0_visual * atenuacion * Math.sin(w * tiempo - k * dist);
      const p = proyectar3D(z, 0, H_val);
      if (z === zInicio) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    for (let z = zInicio; z <= zFin; z += 22) {
      const dist = z - zInicio;
      const atenuacion = Math.exp(-sigma * dist * 0.45);
      const fase = w * tiempo - k * dist;

      const E_inst = E0_visual * atenuacion * Math.sin(fase);
      const H_inst = E0_visual * atenuacion * Math.sin(fase);

      dibujarFlecha3D(z, 0, 0, z, E_inst, 0, '#0ea5e9', 2.2);
      dibujarFlecha3D(z, 0, 0, z, 0, H_inst, '#f43f5e', 2.2);

      const S_mag = (Math.pow(E_inst, 2) / Math.pow(E0_visual, 2)) * 36;
      if (S_mag > 3) {
        dibujarFlecha3D(z, 0, 0, z + S_mag, 0, 0, '#22c55e', 2.8);
      }
    }
  }
}

function renderizar2D(E0_visual, w, sigma) {
  const escalaFull = document.fullscreenElement ? 1.4 : 1.0;
  const centroY = canvas.height * 0.44;
  const inicioX = 60;
  const finX = canvas.width - 50;
  const k = 0.025;

  dibujarFlecha2D(inicioX, centroY, finX, centroY, '#71717a', 2.2);
  ctx.fillStyle = '#a1a1aa';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Dirección de propagación (+z)', finX - 170, centroY - 10);

  if (E0_visual > 0) {
    const amp2D = E0_visual * 1.15 * escalaFull;

    ctx.beginPath();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.4)';
    ctx.lineWidth = 1.6;
    for (let x = inicioX; x <= finX - 20; x += 4) {
      const dist = x - inicioX;
      const atenuacion = Math.exp(-sigma * dist * 0.35);
      const y = centroY - amp2D * atenuacion * Math.sin(w * tiempo - k * dist);
      if (x === inicioX) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    for (let x = inicioX; x <= finX - 25; x += 22) {
      const dist = x - inicioX;
      const atenuacion = Math.exp(-sigma * dist * 0.35);
      const fase = w * tiempo - k * dist;

      const E_inst = amp2D * atenuacion * Math.sin(fase);
      const H_inst = E_inst * 0.7;

      dibujarFlecha2D(x, centroY, x, centroY - E_inst, '#0ea5e9', 2.2);
      dibujarFlecha2D(x, centroY, x - H_inst * 0.5, centroY + H_inst * 0.45, '#f43f5e', 2.2);

      const filaS = centroY + 135 * escalaFull;
      const S_mag = (Math.pow(E_inst, 2) / Math.pow(amp2D, 2)) * 38;
      if (S_mag > 3) {
        dibujarFlecha2D(x, filaS, x + S_mag, filaS, '#22c55e', 2.6);
      }
    }

    ctx.fillStyle = '#22c55e';
    ctx.font = '12px sans-serif';
    ctx.fillText('Flujo de potencia S(z,t) = E × H (Siempre positivo en +z)', inicioX, centroY + 165 * escalaFull);
  }
}

function animar() {
  const E0 = Math.max(0, parseFloat(inputE.value) || 0);
  const w = parseFloat(sliderW.value);
  const sigma = parseFloat(sliderSigma.value);

  valW.textContent = w.toFixed(1);
  valSigma.textContent = sigma.toFixed(3);

  const E0_visual = E0 === 0 ? 0 : Math.min(95, Math.max(15, (E0 / 1000) * 95));

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (modoVista === '3D') {
    renderizar3D(E0_visual, w, sigma);
  } else {
    renderizar2D(E0_visual, w, sigma);
  }

  const etaActiva = eta0 / Math.sqrt(erSimulacion);
  const E_actual = E0 * Math.sin(w * tiempo);
  const S_actual = (E_actual * E_actual) / etaActiva;
  const S_promedio = (E0 * E0) / (2 * etaActiva);
  const J_actual = sigma * (E_actual * E_actual);
  const J_promedio = 0.5 * sigma * (E0 * E0);

  lecturaS.textContent = S_actual.toFixed(2);
  lecturaSprom.textContent = S_promedio.toFixed(2);
  lecturaJ.textContent = J_actual.toFixed(2);
  lecturaJprom.textContent = J_promedio.toFixed(2);

  if (!pausado) {
    tiempo += 0.04;
  }
  requestAnimationFrame(animar);
}

animar();
