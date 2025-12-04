(function () {
  // Trigger celebratory confetti on goal completion.
  const colors = ['#facc15', '#34d399', '#60a5fa', '#f472b6', '#f87171'];
  let stage = null;
  let stageTimeout = null;

  function getStage() {
    if (stage) return stage;
    stage = document.createElement('div');
    stage.className = 'confetti-stage';
    stage.setAttribute('aria-hidden', 'true');
    document.body.appendChild(stage);
    return stage;
  }

  function spawnPiece(origin) {
    const stageEl = getStage();
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.setProperty('--confetti-color', colors[Math.floor(Math.random() * colors.length)]);
    piece.style.left = `${origin.x}px`;
    piece.style.top = `${origin.y}px`;

    const angle = Math.random() * Math.PI * 2;
    const distance = 200 + Math.random() * 400;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;

    piece.style.setProperty('--dx', `${dx}px`);
    piece.style.setProperty('--dy', `${dy}px`);
    piece.style.setProperty('--rotate', `${(Math.random() * 720) - 360}deg`);

    stageEl.appendChild(piece);
    setTimeout(() => piece.remove(), 2000);
  }

  function triggerConfetti(target) {
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const origin = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    };
    const stageEl = getStage();
    stageEl.classList.add('is-active');
    for (let i = 0; i < 32; i++) {
      spawnPiece(origin);
    }
    clearTimeout(stageTimeout);
    stageTimeout = setTimeout(() => stageEl.classList.remove('is-active'), 2000);
  }

  function attachConfetti() {
    const progressBars = document.querySelectorAll('[data-goal-progress]');
    progressBars.forEach(bar => {
      const percent = Number(bar.dataset.goalPercent || 0);
      if (percent >= 100) {
        setTimeout(() => triggerConfetti(bar), 500);
        bar.addEventListener('click', (evt) => {
          if (evt && bar.closest('a')) {
            evt.preventDefault();
            evt.stopPropagation();
          }
          triggerConfetti(bar);
        });
        bar.style.cursor = 'pointer';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', attachConfetti);
})();
