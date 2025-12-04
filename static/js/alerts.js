(function(){
  // Auto-dismiss flash messages after a short delay.
  const DISMISS_DELAY = 2000;
  const TRANSITION_BUFFER = 50;

  function dismissFlash(el){
    if(!el || el.dataset.dismissed === 'true') return;
    el.dataset.dismissed = 'true';
    el.classList.add('is-dismissed');
    setTimeout(() => {
      if(el && el.parentElement){
        el.parentElement.removeChild(el);
      }
    }, TRANSITION_BUFFER);
  }

  function init(){
    const flashes = document.querySelectorAll('.flash');
    flashes.forEach(flash => {
      const delay = Number(flash.dataset.dismissAfter) || DISMISS_DELAY;
      setTimeout(() => dismissFlash(flash), delay);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
