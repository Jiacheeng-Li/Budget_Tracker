/**
 * Keyboard navigation helpers for Budget Tracker.
 * Handles focusable detection, table navigation, modal traps, and Alt/Option+Shift shortcuts.
 * Meta/Ctrl are ignored to avoid OS conflicts; prefers consistent behavior on Mac/Windows.
 */

(function(){
  'use strict';

  // Detect if running on an Apple platform (incl. touch).
  function isMac(){
    return /Mac|iPhone|iPod|iPad/i.test(navigator.platform) || 
           (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  // Check whether an element can receive focus.
  function isFocusable(element){
    if(!element || element.disabled || element.hidden) return false;
    
    const tagName = element.tagName.toLowerCase();
    const tabIndex = element.tabIndex;
    
    if(['input', 'select', 'textarea', 'button', 'a'].includes(tagName)){
      return true;
    }
    
    if(tabIndex >= 0){
      return true;
    }
    
    const role = element.getAttribute('role');
    if(['button', 'link', 'menuitem', 'tab'].includes(role)){
      return true;
    }
    
    return false;
  }

  // Collect focusable elements inside a container.
  function getFocusableElements(container){
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const elements = Array.from(container.querySelectorAll(selector));
    return elements.filter(el => isFocusable(el) && !el.closest('[hidden]'));
  }

  // Handle Enter/Space activation for buttons and links.
  function initEnterSpaceActivation(){
    document.addEventListener('keydown', function(event){
      const target = event.target;
      
      if(event.key !== 'Enter' && event.key !== ' ') return;
      
      if(['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)){
        if(event.key === ' ' && target.type === 'text'){
          return;
        }
        if(event.key === 'Enter' && target.tagName === 'TEXTAREA'){
          return;
        }
        if(event.key === 'Enter' && target.tagName === 'INPUT'){
          return;
        }
      }
      
      if(target.tagName === 'BUTTON' || target.getAttribute('role') === 'button'){
        if(event.key === ' '){
          event.preventDefault();
          target.click();
        }
        return;
      }
      
      if(target.tagName === 'A' && (target.classList.contains('button') || target.hasAttribute('data-modal-url'))){
        if(event.key === ' '){
          event.preventDefault();
          target.click();
        }
        if(event.key === 'Enter' && target.hasAttribute('data-modal-url')){
          event.preventDefault();
          target.click();
        }
        return;
      }
    });
  }

  // Arrow key navigation for tables.
  function initTableArrowNavigation(){
    document.addEventListener('keydown', function(event){
      const target = event.target;
      
      if(!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)){
        return;
      }
      
      const cell = target.closest('td, th');
      if(!cell) return;
      
      const table = cell.closest('table');
      if(!table) return;
      
      if(['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)){
        return;
      }
      
      event.preventDefault();
      
      const row = cell.parentElement;
      const rows = Array.from(table.querySelectorAll('tbody tr, thead tr'));
      const rowIndex = rows.indexOf(row);
      const cells = Array.from(row.querySelectorAll('td, th'));
      const cellIndex = cells.indexOf(cell);
      
      let nextCell = null;
      
      switch(event.key){
        case 'ArrowRight':
          if(cellIndex < cells.length - 1){
            nextCell = cells[cellIndex + 1];
          }
          break;
        case 'ArrowLeft':
          if(cellIndex > 0){
            nextCell = cells[cellIndex - 1];
          }
          break;
        case 'ArrowDown':
          if(rowIndex < rows.length - 1){
            const nextRow = rows[rowIndex + 1];
            const nextRowCells = Array.from(nextRow.querySelectorAll('td, th'));
            if(nextRowCells[cellIndex]){
              nextCell = nextRowCells[cellIndex];
            }
          }
          break;
        case 'ArrowUp':
          if(rowIndex > 0){
            const prevRow = rows[rowIndex - 1];
            const prevRowCells = Array.from(prevRow.querySelectorAll('td, th'));
            if(prevRowCells[cellIndex]){
              nextCell = prevRowCells[cellIndex];
            }
          }
          break;
      }
      
      if(nextCell){
        const focusable = nextCell.querySelector('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if(focusable && isFocusable(focusable)){
          focusable.focus();
        } else if(isFocusable(nextCell)){
          nextCell.setAttribute('tabindex', '0');
          nextCell.focus();
          nextCell.addEventListener('blur', function(){
            nextCell.removeAttribute('tabindex');
          }, { once: true });
        }
      }
    });
  }

  function initRowFocusNavigation(){
    function moveFocusOutsideRow(row, backwards){
      const focusables = getFocusableElements(document);
      const index = focusables.indexOf(row);
      if(index === -1) return false;
      if(backwards){
        for(let i = index - 1; i >= 0; i--){
          if(!row.contains(focusables[i])){
            focusables[i].focus();
            return true;
          }
        }
      } else {
        for(let i = index + 1; i < focusables.length; i++){
          if(!row.contains(focusables[i])){
            focusables[i].focus();
            return true;
          }
        }
      }
      return false;
    }

    document.addEventListener('keydown', function(event){
      const row = event.target instanceof HTMLElement ? event.target.closest('[data-row-focus]') : null;
      if(!row || event.target !== row) return;

      const key = event.key;
      const tbody = row.closest('tbody');
      if(!tbody) return;

      if(key === 'Tab'){
        const rows = Array.from(tbody.querySelectorAll('[data-row-focus]'));
        const index = rows.indexOf(row);
        const nextIndex = event.shiftKey ? index - 1 : index + 1;
        if(rows[nextIndex]){
          event.preventDefault();
          rows[nextIndex].focus();
          return;
        }
        if(moveFocusOutsideRow(row, event.shiftKey)){
          event.preventDefault();
        }
        return;
      }

      if(key === 'ArrowDown' || key === 'ArrowUp'){
        event.preventDefault();
        const rows = Array.from(tbody.querySelectorAll('[data-row-focus]'));
        const index = rows.indexOf(row);
        const nextIndex = key === 'ArrowDown' ? Math.min(rows.length - 1, index + 1) : Math.max(0, index - 1);
        if(rows[nextIndex] && rows[nextIndex] !== row){
          rows[nextIndex].focus();
        }
        return;
      }

      if(key === 'Enter'){
        const edit = row.querySelector('[data-row-edit]');
        if(edit){
          event.preventDefault();
          edit.click();
        }
        return;
      }

      if(key === 'Delete' || key === 'Backspace'){
        const del = row.querySelector('[data-row-delete]');
        if(del){
          event.preventDefault();
          del.click();
        }
      }
    });
  }

  // Trap focus inside the modal when open.
  function initModalFocusTrap(){
    const modalRoot = document.querySelector('[data-modal-root]');
    if(!modalRoot) return;
    
    let trapStart = null;
    let trapEnd = null;
    
    function updateFocusTrap(){
      const isOpen = !modalRoot.hasAttribute('hidden');
      if(!isOpen){
        trapStart = null;
        trapEnd = null;
        return;
      }
      
      const modalContent = modalRoot.querySelector('[data-modal-body]');
      if(!modalContent) return;
      
      const focusable = getFocusableElements(modalContent);
      if(focusable.length === 0) return;
      
      trapStart = focusable[0];
      trapEnd = focusable[focusable.length - 1];
    }
    
    const observer = new MutationObserver(updateFocusTrap);
    observer.observe(modalRoot, {
      attributes: true,
      attributeFilter: ['hidden'],
      childList: true,
      subtree: true
    });
    
    modalRoot.addEventListener('keydown', function(event){
      if(!modalRoot.hasAttribute('hidden') && event.key === 'Tab'){
        updateFocusTrap();
        
        if(!trapStart || !trapEnd) return;
        
        const focusable = getFocusableElements(modalRoot);
        const currentFocus = document.activeElement;
        
        if(event.shiftKey && currentFocus === trapStart){
          event.preventDefault();
          trapEnd.focus();
        }
        else if(!event.shiftKey && currentFocus === trapEnd){
          event.preventDefault();
          trapStart.focus();
        }
      }
    });
  }

  function shouldIgnoreShortcut(target){
    if(!target) return false;
    const tag = target.tagName ? target.tagName.toUpperCase() : '';
    if(['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)){
      return true;
    }
    if(target.isContentEditable){
      return true;
    }
    return false;
  }

  function modifiersMatch(event){
    // Require Alt/Option + Shift; ignore Meta/Cmd and Ctrl to avoid OS conflicts.
    return event.altKey && event.shiftKey && !event.metaKey && !event.ctrlKey;
  }

  function keyMatches(event, shortcut){
    const keys = Array.isArray(shortcut.key) ? shortcut.key : [shortcut.key];
    const codes = Array.isArray(shortcut.code) ? shortcut.code : [shortcut.code];
    const eventKey = (event.key || '').toLowerCase();
    const eventCode = event.code;
    const keyMatch = keys.filter(Boolean).some(k => eventKey === k.toLowerCase());
    const codeMatch = codes.filter(Boolean).some(c => eventCode === c);
    return keyMatch || codeMatch;
  }

  function triggerShortcutTarget(selector){
    if(!selector) return false;
    const target = document.querySelector(selector);
    if(target){
      target.click();
      return true;
    }
    return false;
  }

  function handleShortcutList(event, shortcuts){
    if(!modifiersMatch(event)){
      return false;
    }
    for(const shortcut of shortcuts){
      if(keyMatches(event, shortcut)){
        if(triggerShortcutTarget(shortcut.selector)){
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
      }
    }
    return false;
  }

  // Global keyboard shortcuts for navigation and context actions.
  function initGlobalShortcuts(){
    const body = document.body;
    const currentPage = body ? body.dataset.page || '' : '';

    const navShortcuts = [
      { key: 'h', code: 'KeyH', selector: '#nav-link-home' },
      { key: 'i', code: 'KeyI', selector: '#nav-link-incomes' },
      { key: 'e', code: 'KeyE', selector: '#nav-link-expenditures' },
      { key: 'g', code: 'KeyG', selector: '#nav-link-goal' }
    ];

    const homeShortcuts = [
      { key: ['[', '{'], code: 'BracketLeft', selector: '#quick-add-income' },
      { key: [']', '}'], code: 'BracketRight', selector: '#quick-add-expenditure' }
    ];

    const goalShortcuts = [
      { key: 'enter', code: 'Enter', selector: '#goal-edit-button' },
      { key: ['delete', 'backspace'], code: ['Delete', 'Backspace'], selector: '#goal-delete-button' }
    ];

    const listShortcuts = {
      list_incomes: [
        { key: 'a', code: 'KeyA', selector: '#page-add-income' }
      ],
      list_expenditures: [
        { key: 'a', code: 'KeyA', selector: '#page-add-expenditure' }
      ]
    };

    document.addEventListener('keydown', function(event){
      if(shouldIgnoreShortcut(event.target)){
        return;
      }

      if(handleShortcutList(event, navShortcuts)){
        return;
      }

      if(currentPage === 'index' && handleShortcutList(event, homeShortcuts)){
        return;
      }

      if(currentPage === 'manage_goal' && handleShortcutList(event, goalShortcuts)){
        return;
      }

      if(listShortcuts[currentPage] && handleShortcutList(event, listShortcuts[currentPage])){
        return;
      }

      // Keyboard help overlay
      if(modifiersMatch(event) && keyMatches(event, { key: 'k', code: 'KeyK' })){
        const trigger = document.querySelector('[data-keyboard-help-trigger]');
        const helpRoot = document.querySelector('[data-keyboard-help]');
        if(trigger || helpRoot){
          event.preventDefault();
          if(trigger){
            trigger.click();
          } else if(helpRoot && helpRoot.hasAttribute('hidden')){
            helpRoot.removeAttribute('hidden');
          }
        }
      }
    }, true);
  }

  function findListRows(){
    return Array.from(document.querySelectorAll('.table tbody [data-row-focus]'));
  }

  function findPaginationLinks(){
    const pagination = document.querySelector('.pagination');
    if(!pagination) return null;
    const links = Array.from(pagination.querySelectorAll('.page-link'));
    if(links.length < 2) return null;
    return {
      prev: links[0],
      next: links[links.length - 1]
    };
  }

  function focusRow(rows, index){
    if(!rows || rows.length === 0) return false;
    const safeIndex = Math.min(rows.length - 1, Math.max(0, index));
    const targetRow = rows[safeIndex];
    if(!targetRow) return false;
    targetRow.focus();
    if(typeof targetRow.scrollIntoView === 'function'){
      targetRow.scrollIntoView({ block: 'nearest' });
    }
    return true;
  }

  function initListTableShortcuts(currentPage){
    if(currentPage !== 'list_incomes' && currentPage !== 'list_expenditures'){
      return;
    }

    document.addEventListener('keydown', function(event){
      if(!modifiersMatch(event)){
        return;
      }

      const rows = findListRows();
      const hasRows = rows.length > 0;
      const key = (event.key || '').toLowerCase();

      if(hasRows){
        let requestedIndex = null;

        // Prefer physical digit keys to avoid shifted symbol issues
        if(event.code && event.code.startsWith('Digit')){
          const digit = parseInt(event.code.replace('Digit', ''), 10);
          if(!isNaN(digit)){
            requestedIndex = digit === 0 ? 9 : digit - 1;
          }
        } else if(/^[0-9]$/.test(key)){
          const digit = parseInt(key, 10);
          requestedIndex = digit === 0 ? 9 : digit - 1;
        } else if(event.code && event.code.startsWith('Numpad')){
          const digit = parseInt(event.code.replace('Numpad', ''), 10);
          if(!isNaN(digit)){
            requestedIndex = digit === 0 ? 9 : digit - 1;
          }
        }

        if(requestedIndex !== null && requestedIndex >= 0 && requestedIndex < rows.length){
          event.preventDefault();
          focusRow(rows, requestedIndex);
          return;
        }
      }

      if((event.key === 'ArrowDown' || event.key === 'ArrowUp') && hasRows){
        event.preventDefault();
        const activeRow = document.activeElement ? document.activeElement.closest('[data-row-focus]') : null;
        const currentIndex = activeRow ? rows.indexOf(activeRow) : -1;
        const nextIndex = event.key === 'ArrowDown'
          ? (currentIndex === -1 ? 0 : Math.min(rows.length - 1, currentIndex + 1))
          : (currentIndex === -1 ? rows.length - 1 : Math.max(0, currentIndex - 1));
        focusRow(rows, nextIndex);
        return;
      }

      if(event.key === 'ArrowLeft' || event.key === 'ArrowRight'){
        const pagination = findPaginationLinks();
        if(!pagination) return;
        const target = event.key === 'ArrowLeft' ? pagination.prev : pagination.next;
        if(target && target.getAttribute('aria-disabled') !== 'true'){
          event.preventDefault();
          target.click();
        }
      }
    }, true);
  }

  // Initialize all keyboard navigation features.
  function init(){
    console.log('[Keyboard] Initializing keyboard navigation system...');
    initEnterSpaceActivation();
    initTableArrowNavigation();
    initRowFocusNavigation();
    initModalFocusTrap();
    initGlobalShortcuts();
    initListTableShortcuts(document.body ? document.body.dataset.page || '' : '');
    console.log('[Keyboard] Keyboard navigation system initialized.');
  }

  // Initialize when DOM is ready
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', function(){
      console.log('[Keyboard] DOMContentLoaded fired, initializing...');
      init();
    });
  } else {
    console.log('[Keyboard] DOM already ready, initializing immediately...');
    init();
  }

  // Export for external use
  window.BudgetKeyboard = {
    isFocusable,
    getFocusableElements,
    isMac,
    testShortcut: function(key){
      const map = {
        h: '#nav-link-home',
        i: '#nav-link-incomes',
        e: '#nav-link-expenditures',
        g: '#nav-link-goal',
        '[': '#quick-add-income',
        ']': '#quick-add-expenditure',
        a: '#page-add-income, #page-add-expenditure',
        k: '[data-keyboard-help-trigger]'
      };
      const selector = map[key.toLowerCase()];
      const target = selector ? document.querySelector(selector) : null;
      if(target){
        target.click();
      }
      return target;
    }
  };
})();
