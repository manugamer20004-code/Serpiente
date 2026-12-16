const canvas = document.getElementById("tablero");
const ctx = canvas.getContext("2d");
const textoPuntos = document.getElementById("puntos");
const textoMejor = document.getElementById("mejor");
const instrucciones = document.querySelector(".instrucciones");
const metas = document.querySelectorAll(".metas li");
const menu = document.getElementById("menu");
const menuTitulo = document.getElementById("menu-titulo");
const menuTexto = document.getElementById("menu-texto");
const menuBotones = document.getElementById("menu-botones");

const CELDA = 20;
const CELDAS = canvas.width / CELDA;

// velocidad: milisegundos entre pasos (menos = más rápido)
const MODOS = {
  infinito: { nombre: "Modo infinito", velocidad: 150, atraviesa: false, obstaculos: 0 },
  facil: { nombre: "Fácil", velocidad: 180, atraviesa: true, obstaculos: 0 },
  normal: { nombre: "Normal", velocidad: 130, atraviesa: false, obstaculos: 0 },
  dificil: { nombre: "Difícil", velocidad: 90, atraviesa: false, obstaculos: 12 }
};

const TECLAS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

let modo, serpiente, direccion, siguienteDireccion, comida, obstaculos;
let puntos, mejor, enMarcha, terminado, reloj, audio;
let particulas = [];

// ---------- Menús ----------

function mostrarMenu(titulo, texto, botones) {
  menuTitulo.textContent = titulo;
  menuTexto.textContent = texto;
  menuBotones.innerHTML = "";

  botones.forEach(({ etiqueta, accion, principal }) => {
    const boton = document.createElement("button");
    boton.textContent = etiqueta;
    if (!principal) boton.className = "secundario";
    boton.addEventListener("click", accion);
    menuBotones.appendChild(boton);
  });

  menu.hidden = false;
  const destacado = menuBotones.querySelector("button:not(.secundario)");
  if (destacado) destacado.focus();
}

function menuInicial() {
  instrucciones.textContent = "Elige cómo quieres jugar";
  mostrarMenu("¿A qué jugamos?", "Bate tu récord", [
    { etiqueta: "Niveles", accion: menuNiveles, principal: true },
    { etiqueta: "Modo infinito", accion: () => iniciar("infinito") }
  ]);
}

function menuNiveles() {
  const botones = ["facil", "normal", "dificil"].map(id => ({
    etiqueta: `${MODOS[id].nombre} · récord ${leerMejor(id)}`,
    accion: () => iniciar(id),
    principal: id === "facil"
  }));
  botones.push({ etiqueta: "Volver", accion: menuInicial });
  mostrarMenu("Niveles", "Elige la dificultad", botones);
}

function menuFinal() {
  const infinito = modo === "infinito";
  mostrarMenu("¡Has chocado!", `Has cazado ${puntos} luciérnagas`, [
    { etiqueta: "Modo infinito", accion: () => iniciar("infinito"), principal: infinito },
    { etiqueta: "Niveles", accion: menuNiveles, principal: !infinito },
    { etiqueta: "Dejar de jugar", accion: despedida }
  ]);
}

function despedida() {
  instrucciones.textContent = "Gracias por jugar";
  mostrarMenu("¡Hasta pronto!", "Vuelve cuando quieras", [
    { etiqueta: "Volver al menú", accion: menuInicial, principal: true }
  ]);
}

// ---------- Partida ----------

function prepararPartida(id) {
  modo = id;
  serpiente = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
  direccion = { x: 1, y: 0 };
  siguienteDireccion = direccion;
  obstaculos = [];
  crearObstaculos(MODOS[id].obstaculos);
  comida = crearComida();
  puntos = 0;
  mejor = leerMejor(id);
  particulas = [];
  textoPuntos.textContent = puntos;
  textoMejor.textContent = mejor;
}

function iniciar(id) {
  prepararPartida(id);
  enMarcha = false;
  terminado = false;
  menu.hidden = true;
  instrucciones.textContent = `${MODOS[id].nombre}: pulsa una flecha para empezar`;

  clearInterval(reloj); // evita que se acumulen velocidades
  reloj = setInterval(() => {
    if (enMarcha) mover();
  }, MODOS[id].velocidad);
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
  instrucciones.textContent = `${MODOS[modo].nombre}: ¡caza luciérnagas!`;
});

function mover() {
  direccion = siguienteDireccion;
  const cabeza = {
    x: serpiente[0].x + direccion.x,
    y: serpiente[0].y + direccion.y
  };

  if (MODOS[modo].atraviesa) {
    cabeza.x = (cabeza.x + CELDAS) % CELDAS;
    cabeza.y = (cabeza.y + CELDAS) % CELDAS;
  }

  const chocaPared =
    cabeza.x < 0 || cabeza.x >= CELDAS || cabeza.y < 0 || cabeza.y >= CELDAS;
  // La cola no cuenta porque se aparta en este mismo paso
  const chocaCuerpo = ocupa(serpiente.slice(0, -1), cabeza);

  if (chocaPared || chocaCuerpo || ocupa(obstaculos, cabeza)) {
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
  clearInterval(reloj);
  crearParticulas();
  instrucciones.textContent = "Fin de la partida";
  menuFinal();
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

// ---------- Tablero ----------

function ocupa(lista, celda) {
  return lista.some(p => p.x === celda.x && p.y === celda.y);
}

function celdasLibres() {
  const libres = [];
  for (let x = 0; x < CELDAS; x++) {
    for (let y = 0; y < CELDAS; y++) {
      const celda = { x, y };
      if (!ocupa(serpiente, celda) && !ocupa(obstaculos, celda)) libres.push(celda);
    }
  }
  return libres;
}

function alAzar(lista) {
  return lista[Math.floor(Math.random() * lista.length)];
}

function crearComida() {
  return alAzar(celdasLibres());
}

function crearObstaculos(cantidad) {
  for (let i = 0; i < cantidad; i++) {
    // Deja libre la zona donde empieza la serpiente
    obstaculos.push(alAzar(celdasLibres().filter(c => Math.abs(c.y - 10) > 1)));
  }
}

// ---------- Récords ----------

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

// El modo infinito conserva el nombre antiguo para no perder tu récord
function claveRecord(id) {
  return id === "infinito" ? "mejorSerpiente" : `mejorSerpiente-${id}`;
}

function leerMejor(id) {
  try {
    return Number(localStorage.getItem(claveRecord(id))) || 0;
  } catch {
    return 0;
  }
}

function guardarMejor() {
  try {
    localStorage.setItem(claveRecord(modo), mejor);
  } catch {
    // si el navegador no deja guardar, el juego sigue igual
  }
}

// ---------- Dibujo ----------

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

function dibujarObstaculos() {
  ctx.fillStyle = "#f87171";
  obstaculos.forEach(o => {
    ctx.beginPath();
    ctx.roundRect(o.x * CELDA + 2, o.y * CELDA + 2, CELDA - 4, CELDA - 4, 3);
    ctx.fill();
  });
}

function dibujarComida() {
  if (!comida) return;
  const brillo = (Math.sin(Date.now() / 200) + 1) / 2;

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

function animar() {
  dibujarTablero();
  dibujarObstaculos();
  dibujarComida();
  dibujarSerpiente();
  dibujarParticulas();
  requestAnimationFrame(animar);
}

// ---------- Arranque ----------

const mejorGlobal = Math.max(...Object.keys(MODOS).map(leerMejor));
metas.forEach(meta => {
  if (mejorGlobal >= Number(meta.dataset.meta)) abrirMeta(meta);
});

prepararPartida("infinito");
terminado = true; // no se juega hasta elegir en el menú
menuInicial();
animar();