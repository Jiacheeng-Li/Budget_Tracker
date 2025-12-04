(function(){
  // Client-side form validation for names and currency amounts.
  const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;
  const MAX_NAME_LENGTH = 60;
  const MAX_AMOUNT = 1000000000;

  function normalizeAmount(value){
    if(value === null || value === undefined) return '';
    return value.toString().replace(/,/g, '').trim();
  }

  function setFieldState(field, message){
    if(!field) return;
    if(message){
      field.classList.add('input-invalid');
      field.setAttribute('aria-invalid', 'true');
    } else {
      field.classList.remove('input-invalid');
      field.removeAttribute('aria-invalid');
    }
  }

  function validateMoney(value, label){
    if(value === ''){
      return `${label} is required.`;
    }
    if(!MONEY_PATTERN.test(value)){
      return `Enter ${label.toLowerCase()} using digits and up to 2 decimal places.`;
    }
    const n = Number(value);
    if(!Number.isFinite(n)){
      return `Enter a valid number for ${label.toLowerCase()}.`;
    }
    if(n <= 0){
      return `${label} must be greater than 0.`;
    }
    if(n > MAX_AMOUNT){
      return `${label} must be £1,000,000 or less.`;
    }
    return '';
  }

  function validateName(value, label, required){
    const trimmed = value.trim();
    if(required && trimmed === ''){
      return `${label} is required.`;
    }
    if(trimmed === ''){
      return '';
    }
    if(value.length > MAX_NAME_LENGTH){
      return `${label} must be ${MAX_NAME_LENGTH} characters or fewer.`;
    }
    return '';
  }

  function showClientErrors(form, errors){
    const region = form.querySelector('.client-errors');
    if(!region) return;
    region.innerHTML = '';
    if(errors.length){
      const ul = document.createElement('ul');
      errors.forEach(msg => {
        const li = document.createElement('li');
        li.textContent = msg;
        ul.appendChild(li);
      });
      region.appendChild(ul);
    }
  }

  function evaluateField(field, force){
    if(!field) return '';
    const isTouched = force || field.dataset.touched === 'true';
    let message = '';

    if(field.id === 'name'){
      const label = field.dataset.fieldLabel || 'Name';
      const required = field.hasAttribute('aria-required') || field.required;
      const currentValue = field.value || '';
      if(isTouched){
        message = validateName(currentValue, label, required);
      } else {
        message = '';
      }
    } else if(field.id === 'amount' || field.id === 'target_amount'){
      const label = field.dataset.fieldLabel || (field.id === 'target_amount' ? 'Target amount' : 'Amount');
      const normalized = normalizeAmount(field.value);
      if(field.value !== normalized){
        field.value = normalized;
      }
      if(isTouched){
        message = validateMoney(normalized, label);
      } else {
        message = '';
      }
    }

    setFieldState(field, message);
    return message;
  }

  function collectErrors(fields, force){
    const messages = [];
    fields.forEach(field => {
      const msg = evaluateField(field, force);
      if(msg){
        messages.push(msg);
      }
    });
    return Array.from(new Set(messages));
  }

  function bindForm(form){
    if(!form || form.dataset.validationAttached === 'true') return;
    form.dataset.validationAttached = 'true';

    const trackedFields = Array.from(form.querySelectorAll('#name, #amount, #target_amount'));

    form.addEventListener('submit', function(e){
      trackedFields.forEach(field => {
        if(field){
          field.dataset.touched = 'true';
        }
      });
      const errors = collectErrors(trackedFields, true);
      if(errors.length){
        e.preventDefault();
        showClientErrors(form, errors);
        const firstInvalid = form.querySelector('.input-invalid');
        if(firstInvalid){
          firstInvalid.focus({ preventScroll: true });
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else {
        showClientErrors(form, []);
      }
    });

    trackedFields.forEach(field => {
      if(!field) return;
      field.addEventListener('blur', function(){
        field.dataset.touched = 'true';
        const errors = collectErrors(trackedFields, false);
        if(errors.length){
          showClientErrors(form, errors);
        } else {
          showClientErrors(form, []);
        }
      });
      field.addEventListener('input', function(){
        field.dataset.touched = 'true';
        const errors = collectErrors(trackedFields, false);
        if(errors.length){
          showClientErrors(form, errors);
        } else {
          showClientErrors(form, []);
        }
      });
    });
  }

  function init(root){
    const scope = root || document;
    scope.querySelectorAll('form.validated-form').forEach(bindForm);
  }

  window.BudgetValidation = {
    attach: bindForm,
    init
  };

  document.addEventListener('DOMContentLoaded', function(){
    init(document);
  });
})();
