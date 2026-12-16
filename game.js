const canvas = document.getElementById("tablero");
const ctx = canvas.getContext("2d");

const CELDA = 20;
const CELDAS = canvas.width / CELDA;
const VELOCIDAD = 150; // milisegundos entre pasos

const serpiente = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 }
];

let direccion = { x: 1, y: 0 };
let siguienteDireccion = direccion;
let enMarcha = false;
let particulas = [];

const TECLAS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

document.addEventListener("keydown", evento => {
  const nueva = TECLAS[evento.key];
  if (!nueva) return;
  evento.preventDefault(); // evita que la página haga scroll

  // No puede dar media vuelta sobre sí misma
  const esOpuesta = nueva.x === -direccion.x && nueva.y === -direccion.y;
  if (esOpuesta) return;

  if (nueva !== siguienteDireccion) crearParticulas();
  siguienteDireccion = nueva;
  enMarcha = true;
});

function mover() {
  direccion = siguienteDireccion;
  const cabeza = {
    x: serpiente[0].x + direccion.x,
    y: serpiente[0].y + direccion.y
  };
  serpiente.unshift(cabeza); // añade la cabeza nueva
  serpiente.pop();           // quita la cola
}

function dibujarTablero() {
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Dibujar cuadrícula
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

function dibujarSerpiente() {
  serpiente.forEach((parte, index) => {
    // Cabeza diferente al cuerpo
    ctx.fillStyle = index === 0 ? "#4ade80" : "#22c55e";
    ctx.beginPath();
    ctx.roundRect(parte.x * CELDA + 1, parte.y * CELDA + 1, CELDA - 2, CELDA - 2, 5);
    ctx.fill();

    if (index === 0) dibujarOjos(parte);
  });
}

function dibujarOjos(cabeza) {
  // Centro de los ojos, adelantado hacia donde mira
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
      vida: 1 // 1 = recién creada, 0 = desaparece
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
  dibujarSerpiente();
  dibujarParticulas();
}

// La serpiente avanza a saltos
setInterval(() => {
  if (enMarcha) mover();
}, VELOCIDAD);

// La pantalla se redibuja continuamente para que el efecto sea fluido
function animar() {
  dibujar();
  requestAnimationFrame(animar);
}

animar();