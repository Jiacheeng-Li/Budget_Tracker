(function(){
  // AJAX modal loader with accessibility focus management.
  const PARTIAL_QUERY = 'partial=1';
  let lastFocusedElement = null;

  function combineUrl(url){
    if(url.includes(PARTIAL_QUERY)) return url;
    return url.includes('?') ? `${url}&${PARTIAL_QUERY}` : `${url}?${PARTIAL_QUERY}`;
  }

  function findFirstFocusable(root){
    if(!root) return null;
    return root.querySelector('input:not([type="hidden"]), select, textarea, button:not([type="hidden"]), [tabindex]:not([tabindex="-1"])');
  }

  function ensureId(element, fallback){
    if(!element) return null;
    if(element.id) return element.id;
    const id = `${fallback}-${Math.random().toString(36).slice(2, 8)}`;
    element.id = id;
    return id;
  }

  document.addEventListener('DOMContentLoaded', function(){
    const modalRoot = document.querySelector('[data-modal-root]');
    if(!modalRoot) return;

    const modalShell = modalRoot.querySelector('[data-modal-section]');
    const modalContent = modalRoot.querySelector('[data-modal-body]');

    const backgroundTargets = () => Array.from(document.body.children)
      .filter(el => !el.hasAttribute('data-modal-root') && !el.hasAttribute('data-keyboard-help') && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE');

    function setBackgroundInert(state){
      backgroundTargets().forEach(el => {
        if(state){
          if(!el.dataset.modalMasked){
            el.dataset.modalMasked = 'true';
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('inert', '');
          }
        } else if(el.dataset.modalMasked){
          el.removeAttribute('aria-hidden');
          el.removeAttribute('inert');
          delete el.dataset.modalMasked;
        }
      });
    }

    if(!modalShell || !modalContent) return;

    function teardownContent(){
      modalShell.removeAttribute('aria-labelledby');
      modalShell.removeAttribute('aria-describedby');
      modalContent.innerHTML = '';
    }

    function closeModal(){
      modalRoot.setAttribute('hidden', '');
      document.body.classList.remove('has-modal-open');
      setBackgroundInert(false);
      teardownContent();
      if(lastFocusedElement && typeof lastFocusedElement.focus === 'function'){
        lastFocusedElement.focus({ preventScroll: true });
      }
      lastFocusedElement = null;
    }

    function applyAccessibility(){
      const title = modalContent.querySelector('[data-modal-title]');
      const description = modalContent.querySelector('[data-modal-description]');
      const titleId = ensureId(title, 'modal-title');
      const descId = ensureId(description, 'modal-description');
      if(titleId){
        modalShell.setAttribute('aria-labelledby', titleId);
      }
      if(descId){
        modalShell.setAttribute('aria-describedby', descId);
      }
    }

    function focusContent(){
      const explicit = modalContent.querySelector('[data-initial-focus]');
      const fallbackField = findFirstFocusable(modalContent);
      const focusTarget = explicit || fallbackField || modalShell;
      if(focusTarget && typeof focusTarget.focus === 'function'){
        focusTarget.focus({ preventScroll: true });
      }
    }

    function hydrateForm(){
      if(window.BudgetValidation && typeof window.BudgetValidation.init === 'function'){
        window.BudgetValidation.init(modalContent);
      }
    }

    function openModal(url, trigger){
      lastFocusedElement = trigger || document.activeElement;
      modalRoot.removeAttribute('hidden');
      document.body.classList.add('has-modal-open');
      setBackgroundInert(true);

      modalContent.innerHTML = '<p class="modal-intro">Loading…</p>';

      const requestUrl = combineUrl(url);
      fetch(requestUrl, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'text/html'
        }
      })
        .then(response => {
          if(!response.ok){
            throw new Error(`Failed to load modal content (${response.status})`);
          }
          return response.text();
        })
        .then(html => {
          modalContent.innerHTML = html;
          applyAccessibility();
          hydrateForm();
          focusContent();
        })
        .catch(() => {
          closeModal();
          window.location.href = url;
        });
    }

    function submitModalForm(form, submitter){
      const originalAction = form.getAttribute('action') || window.location.href;
      const method = (form.getAttribute('method') || 'GET').toUpperCase();
      const actionUrl = new URL(originalAction, window.location.href);
      actionUrl.searchParams.set('partial', '1');

      const formData = new FormData(form);
      if(submitter && submitter.name){
        formData.append(submitter.name, submitter.value || '');
      }

      const fetchOptions = {
        method,
        headers: {
          'X-Requested-With': 'XMLHttpRequest'
        }
      };

      if(method === 'GET'){
        formData.forEach((value, key) => {
          actionUrl.searchParams.append(key, value);
        });
      } else {
        fetchOptions.body = formData;
      }

      const submitButtons = Array.from(form.querySelectorAll('[type="submit"]'));
      submitButtons.forEach(btn => btn.setAttribute('disabled', 'true'));

      return fetch(actionUrl.toString(), fetchOptions)
        .then(response => {
          submitButtons.forEach(btn => btn.removeAttribute('disabled'));

          if(response.redirected){
            closeModal();
            window.location.href = response.url;
            return null;
          }

          if(!response.ok){
            throw new Error(`Submit failed (${response.status})`);
          }

          return response.text();
        })
        .then(html => {
          if(html === null){
            return;
          }
          modalContent.innerHTML = html;
          applyAccessibility();
          hydrateForm();
          focusContent();
        })
        .catch(() => {
          submitButtons.forEach(btn => btn.removeAttribute('disabled'));
          window.location.href = originalAction;
        });
    }

    document.addEventListener('click', function(event){
      const trigger = event.target.closest('[data-modal-url]');
      if(!trigger) return;
      const url = trigger.getAttribute('data-modal-url') || trigger.getAttribute('href');
      if(!url) return;
      event.preventDefault();
      openModal(url, trigger);
    });

    modalRoot.addEventListener('click', function(event){
      const dismissTarget = event.target.closest('[data-modal-dismiss]');
      if(dismissTarget){
        event.preventDefault();
        closeModal();
        return;
      }
      if(event.target === modalRoot){
        closeModal();
      }
    });

    modalRoot.addEventListener('submit', function(event){
      const form = event.target;
      if(!(form instanceof HTMLFormElement)) return;
      if(!modalRoot.contains(form)) return;
      event.preventDefault();
      submitModalForm(form, event.submitter);
    });

    document.addEventListener('keydown', function(event){
      if(event.key === 'Escape' && !modalRoot.hasAttribute('hidden')){
        event.preventDefault();
        closeModal();
      }
    });
  });
})();
