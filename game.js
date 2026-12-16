
const canvas = document.getElementById("tablero");
const ctx = canvas.getContext("2d");

const CELDA = 20;

const serpiente = [
  { x: 10, y: 10 },
  { x: 9, y: 10 },
  { x: 8, y: 10 }
];

function dibujarTablero() {
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Dibujar cuadrícula
  ctx.strokeStyle = "#white"; 
  ctx.lineWidth = 1;;
  ctx.lineWidth = 0.5;

  for (let i = 0; i <= 20; i++) {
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

    ctx.roundRect(
      parte.x * CELDA + 1,
      parte.y * CELDA + 1,
      CELDA - 2,
      CELDA - 2,
      5
    );

    ctx.fill();

    // Ojos de la cabeza
    if (index === 0) {
      ctx.fillStyle = "#064e3b";

      ctx.fillRect(
        parte.x * CELDA + 13,
        parte.y * CELDA + 5,
        3,
        3
      );

      ctx.fillRect(
        parte.x * CELDA + 13,
        parte.y * CELDA + 12,
        3,
        3
      );
    }
  });
}

function dibujar() {
  dibujarTablero();
  dibujarSerpiente();
}

dibujar();
