(function(){
  // Lightweight tooltip for overflowing table cell text.
  function createTooltip(){
    const el = document.createElement('div');
    el.className = 'table-tooltip';
    el.setAttribute('role', 'status');
    el.hidden = true;
    document.body.appendChild(el);
    return el;
  }

  function showTooltip(tooltip, target, text){
    if(!text) return;
    tooltip.textContent = text;
    tooltip.hidden = false;
    tooltip.dataset.active = 'true';
    positionTooltip(tooltip, target._lastPointerEvent);
  }

  function hideTooltip(tooltip){
    tooltip.hidden = true;
    delete tooltip.dataset.active;
  }

  function positionTooltip(tooltip, evt){
    if(!tooltip || tooltip.hidden) return;
    const position = evt
      ? { x: evt.clientX, y: evt.clientY }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const padding = 12;
    let left = position.x + padding;
    let top = position.y + padding;
    const { offsetWidth, offsetHeight } = tooltip;

    if(left + offsetWidth > window.innerWidth - padding){
      left = window.innerWidth - offsetWidth - padding;
    }
    if(top + offsetHeight > window.innerHeight - padding){
      top = position.y - offsetHeight - padding;
      if(top < padding){
        top = padding;
      }
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }

  function attachHandlers(cell, tooltip){
    const text = cell.dataset.tooltip || cell.textContent.trim();
    if(!text) return;

    function handleEnter(evt){
      cell._lastPointerEvent = evt;
      clearTimeout(cell._tooltipTimeout);
      cell._tooltipTimeout = setTimeout(() => showTooltip(tooltip, cell, text), 1000);
    }

    function handleLeave(){
      clearTimeout(cell._tooltipTimeout);
      hideTooltip(tooltip);
    }

    function handleMove(evt){
      cell._lastPointerEvent = evt;
      positionTooltip(tooltip, evt);
    }

    cell.addEventListener('mouseenter', handleEnter);
    cell.addEventListener('mouseleave', handleLeave);
    cell.addEventListener('mousemove', handleMove);
    cell.addEventListener('focus', handleEnter);
    cell.addEventListener('blur', handleLeave);
  }

  function init(){
    const tooltip = createTooltip();
    const cells = document.querySelectorAll('.table .cell-name');
    cells.forEach(cell => attachHandlers(cell, tooltip));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
