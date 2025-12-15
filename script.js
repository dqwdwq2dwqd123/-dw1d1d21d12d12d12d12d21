/**
 * Pastel pink scratch reveal
 * - Faster reveal: bigger scratch radius + lower threshold
 */

const SCRATCH_RADIUS = 90;      // bigger = reveals faster
const FINISH_THRESHOLD = 0.1;  // 22% cleared triggers full reveal (quick!)
const OVERLAY_COLOUR = "#f6b6cf"; // pastel pink overlay

const cards = document.querySelectorAll(".scratch-card");
const resetBtn = document.getElementById("resetBtn");

function setupCard(cardEl) {
  const canvas = cardEl.querySelector("canvas.scratch");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  let isScratching = false;
  let revealed = false;

  function resizeCanvasToCard() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.floor(rect.width * dpr);
    canvas.height = Math.floor(rect.height * dpr);

    // draw using CSS pixels
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawOverlay();
  }

  function drawOverlay() {
    if (revealed) return;

    const w = canvas.getBoundingClientRect().width;
    const h = canvas.getBoundingClientRect().height;

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);

    // base overlay
    ctx.fillStyle = OVERLAY_COLOUR;
    ctx.fillRect(0, 0, w, h);

    // soft sparkle sheen
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "rgba(255,255,255,0.28)");
    grad.addColorStop(0.45, "rgba(255,255,255,0.10)");
    grad.addColorStop(1, "rgba(0,0,0,0.06)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function scratchAt(x, y) {
    if (revealed) return;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, SCRATCH_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  function getLocalPos(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function estimateClearedFraction() {
    // IMPORTANT: using full pixel buffer (fine for these card sizes)
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let transparent = 0;

    for (let i = 3; i < data.length; i += 4) {
      if (data[i] === 0) transparent++;
    }
    return transparent / (data.length / 4);
  }

  function finishReveal() {
    revealed = true;
    cardEl.classList.add("revealed");

    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    canvas.style.pointerEvents = "none";
  }

  function onPointerDown(e) {
    if (revealed) return;
    isScratching = true;
    canvas.setPointerCapture(e.pointerId);

    const { x, y } = getLocalPos(e);
    scratchAt(x, y);
  }

  function onPointerMove(e) {
    if (!isScratching || revealed) return;
    const { x, y } = getLocalPos(e);
    scratchAt(x, y);
  }

  function onPointerUpOrCancel() {
    if (revealed) return;
    isScratching = false;

    const cleared = estimateClearedFraction();
    if (cleared >= FINISH_THRESHOLD) finishReveal();
  }

  function reset() {
    revealed = false;
    isScratching = false;
    cardEl.classList.remove("revealed");
    canvas.style.pointerEvents = "auto";
    drawOverlay();
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUpOrCancel);
  canvas.addEventListener("pointercancel", onPointerUpOrCancel);
  canvas.addEventListener("pointerleave", onPointerUpOrCancel);

  resizeCanvasToCard();

  const ro = new ResizeObserver(() => {
    const wasRevealed = revealed;
    revealed = false;
    resizeCanvasToCard();
    if (wasRevealed) finishReveal();
    revealed = wasRevealed;
  });
  ro.observe(cardEl);

  return { reset };
}

const controllers = Array.from(cards).map(setupCard);

resetBtn.addEventListener("click", () => {
  controllers.forEach(c => c.reset());
});
