(function(){
  // Keyboard shortcuts help overlay toggling.
  const helpRoot = document.querySelector('[data-keyboard-help]');
  if(!helpRoot) return;

  const dialog = helpRoot.querySelector('.keyboard-help-dialog');
  let lastFocus = null;

  function openHelp(trigger){
    lastFocus = trigger || document.activeElement;
    helpRoot.removeAttribute('hidden');
    document.body.classList.add('has-modal-open');
    const focusTarget = dialog.querySelector('button:not([disabled]), [tabindex]:not([tabindex="-1"])') || dialog;
    if(focusTarget){
      focusTarget.focus();
    }
  }

  function closeHelp(){
    helpRoot.setAttribute('hidden', '');
    document.body.classList.remove('has-modal-open');
    if(lastFocus && typeof lastFocus.focus === 'function'){
      lastFocus.focus();
    }
    lastFocus = null;
  }

  document.querySelectorAll('[data-keyboard-help-trigger]').forEach(trigger => {
    trigger.addEventListener('click', function(){
      openHelp(trigger);
    });
  });

  helpRoot.addEventListener('click', function(event){
    const closeTrigger = event.target.closest('[data-keyboard-help-close]');
    if(closeTrigger){
      closeHelp();
      return;
    }
    if(event.target === helpRoot){
      closeHelp();
    }
  });

  document.addEventListener('keydown', function(event){
    if(helpRoot.hasAttribute('hidden')) return;
    if(event.key === 'Escape'){
      event.preventDefault();
      closeHelp();
    }
  });
})();
