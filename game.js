const canvas = document.getElementById("tablero");
const ctx = canvas.getContext("2d");
const textoPuntos = document.getElementById("puntos");
const textoMejor = document.getElementById("mejor");
const instrucciones = document.querySelector(".instrucciones");
const metas = document.querySelectorAll(".metas li");
const menu = document.getElementById("menu");
const menuTitulo = document.getElementById("menu-titulo");
const menuTexto = document.getElementById("menu-texto");
const btnReiniciar = document.getElementById("btn-reiniciar");
const btnSalir = document.getElementById("btn-salir");

const CELDA = 20;
const CELDAS = canvas.width / CELDA;
const VELOCIDAD = 150; // milisegundos entre pasos

const TECLAS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

let serpiente, direccion, siguienteDireccion, comida;
let puntos, enMarcha, terminado;
let particulas = [];
let mejor = leerMejor();
let audio;

// Las metas ya logradas en otras partidas salen abiertas
metas.forEach(meta => {
  if (mejor >= Number(meta.dataset.meta)) abrirMeta(meta);
});

function reiniciar() {
  serpiente = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  direccion = { x: 1, y: 0 };
  siguienteDireccion = direccion;
  comida = crearComida();
  puntos = 0;
  enMarcha = false;
  terminado = false;
  particulas = [];
  textoPuntos.textContent = puntos;
  textoMejor.textContent = mejor;
  instrucciones.textContent = "Pulsa una flecha para empezar";
  menu.hidden = true;
}

document.addEventListener("keydown", evento => {
  const nueva = TECLAS[evento.key];
  if (!nueva) return;
  evento.preventDefault(); // evita que la página haga scroll
  if (terminado) return;

  // No puede dar media vuelta sobre sí misma
  const esOpuesta = nueva.x === -direccion.x && nueva.y === -direccion.y;
  if (esOpuesta) return;

  if (nueva !== siguienteDireccion) crearParticulas();
  siguienteDireccion = nueva;
  enMarcha = true;
  instrucciones.textContent = "¡Caza luciérnagas!";
});

btnReiniciar.addEventListener("click", reiniciar);

btnSalir.addEventListener("click", () => {
  menuTitulo.textContent = "¡Hasta pronto!";
  menuTexto.textContent = `Tu mejor puntuación: ${mejor}`;
  instrucciones.textContent = "Gracias por jugar";
  btnSalir.hidden = true;
  btnReiniciar.focus();
});

function mover() {
  direccion = siguienteDireccion;
  const cabeza = {
    x: serpiente[0].x + direccion.x,
    y: serpiente[0].y + direccion.y
  };

  const chocaPared =
    cabeza.x < 0 || cabeza.x >= CELDAS || cabeza.y < 0 || cabeza.y >= CELDAS;
  // La cola no cuenta porque se aparta en este mismo paso
  const chocaCuerpo = serpiente
    .slice(0, -1)
    .some(p => p.x === cabeza.x && p.y === cabeza.y);

  if (chocaPared || chocaCuerpo) {
    morir();
    return;
  }

  serpiente.unshift(cabeza);

  if (comida && cabeza.x === comida.x && cabeza.y === comida.y) {
    sumarPunto(); // no quitamos la cola: así crece
  } else {
    serpiente.pop();
  }
}

function morir() {
  enMarcha = false;
  terminado = true;
  crearParticulas();
  menuTitulo.textContent = "¡Has chocado!";
  menuTexto.textContent = `Has cazado ${puntos} luciérnagas`;
  instrucciones.textContent = "Fin de la partida";
  btnSalir.hidden = false;
  menu.hidden = false;
  btnReiniciar.focus(); // con Enter se empieza otra vez
}

function sumarPunto() {
  puntos++;
  textoPuntos.textContent = puntos;

  if (puntos > mejor) {
    mejor = puntos;
    textoMejor.textContent = mejor;
    guardarMejor();
  }

  comprobarMetas();
  crearParticulas();
  comida = crearComida();
}

function abrirMeta(meta) {
  meta.textContent = meta.textContent.replace("🔒", "🏆");
  meta.classList.add("conseguida");
}

function comprobarMetas() {
  metas.forEach(meta => {
    if (puntos === Number(meta.dataset.meta)) {
      abrirMeta(meta);
      tocarMelodia();
    }
  });
}

function tocarMelodia() {
  audio = audio || new AudioContext();
  const notas = [523, 659, 784, 1047]; // do, mi, sol, do

  notas.forEach((frecuencia, i) => {
    const inicio = audio.currentTime + i * 0.12;
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();

    oscilador.type = "square";
    oscilador.frequency.value = frecuencia;
    volumen.gain.setValueAtTime(0.08, inicio);
    volumen.gain.exponentialRampToValueAtTime(0.001, inicio + 0.2);

    oscilador.connect(volumen);
    volumen.connect(audio.destination);
    oscilador.start(inicio);
    oscilador.stop(inicio + 0.2);
  });
}

function crearComida() {
  const libres = [];
  for (let x = 0; x < CELDAS; x++) {
    for (let y = 0; y < CELDAS; y++) {
      if (!serpiente.some(p => p.x === x && p.y === y)) libres.push({ x, y });
    }
  }
  return libres[Math.floor(Math.random() * libres.length)];
}

function leerMejor() {
  try {
    return Number(localStorage.getItem("mejorSerpiente")) || 0;
  } catch {
    return 0;
  }
}

function guardarMejor() {
  try {
    localStorage.setItem("mejorSerpiente", mejor);
  } catch {
    // si el navegador no deja guardar, el juego sigue igual
  }
}

function dibujarTablero() {
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#1f2937";
  ctx.lineWidth = 0.5;

  for (let i = 0; i <= CELDAS; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELDA, 0);
    ctx.lineTo(i * CELDA, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * CELDA);
    ctx.lineTo(canvas.width, i * CELDA);
    ctx.stroke();
  }
}

function dibujarComida() {
  if (!comida) return;
  const brillo = (Math.sin(Date.now() / 200) + 1) / 2; // oscila entre 0 y 1

  ctx.shadowColor = "#fde047";
  ctx.shadowBlur = 8 + brillo * 12;
  ctx.fillStyle = "#fef08a";
  ctx.beginPath();
  ctx.arc(
    comida.x * CELDA + CELDA / 2,
    comida.y * CELDA + CELDA / 2,
    4 + brillo * 2,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.shadowBlur = 0;
}

function dibujarSerpiente() {
  serpiente.forEach((parte, index) => {
    ctx.fillStyle = index === 0 ? "#4ade80" : "#22c55e";
    ctx.beginPath();
    ctx.roundRect(parte.x * CELDA + 1, parte.y * CELDA + 1, CELDA - 2, CELDA - 2, 5);
    ctx.fill();

    if (index === 0) dibujarOjos(parte);
  });
}

function dibujarOjos(cabeza) {
  const x = cabeza.x * CELDA + CELDA / 2 + direccion.x * 4;
  const y = cabeza.y * CELDA + CELDA / 2 + direccion.y * 4;

  ctx.fillStyle = "#064e3b";
  ctx.fillRect(x + direccion.y * 4 - 1.5, y + direccion.x * 4 - 1.5, 3, 3);
  ctx.fillRect(x - direccion.y * 4 - 1.5, y - direccion.x * 4 - 1.5, 3, 3);
}

function crearParticulas() {
  const x = serpiente[0].x * CELDA + CELDA / 2;
  const y = serpiente[0].y * CELDA + CELDA / 2;

  for (let i = 0; i < 12; i++) {
    particulas.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      vida: 1
    });
  }
}

function dibujarParticulas() {
  particulas.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.vida -= 0.04;

    ctx.globalAlpha = Math.max(p.vida, 0);
    ctx.fillStyle = "#bbf7d0";
    ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  });
  ctx.globalAlpha = 1;
  particulas = particulas.filter(p => p.vida > 0);
}

function dibujar() {
  dibujarTablero();
  dibujarComida();
  dibujarSerpiente();
  dibujarParticulas();
}

setInterval(() => {
  if (enMarcha) mover();
}, VELOCIDAD);

function animar() {
  dibujar();
  requestAnimationFrame(animar);
}

reiniciar();
animar();