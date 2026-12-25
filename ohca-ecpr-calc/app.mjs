import { survivalModel } from './model.mjs?v=20261225';
import { predictOutcome, estimates } from './predict.mjs?v=20261225';
import { formatProbability } from './presentation.mjs?v=20261225';

const form = document.getElementById('calculator');
const el = id => document.getElementById(id);
const fields = survivalModel.variables.map(name => form.elements.namedItem(name));

function readInputs() {
  const values = {};
  for (const name of survivalModel.variables) {
    const field = form.elements.namedItem(name);
    if (!field || field.value.trim() === '' || !field.checkValidity()) {
      const error = new Error('Complete all 10 fields with valid values. Unknown values cannot be entered as zero or “No.”');
      error.field = field;
      throw error;
    }
    values[name] = Number(field.value);
  }
  return values;
}

function clearResult() {
  el('riskOut').textContent = '—';
  el('cpcOut').hidden = false;
  el('cpcOut').textContent = '—';
  el('cnote').hidden = true;
  el('stability').hidden = true;
  el('stability').open = false;
  el('limits').textContent = '';
  el('ageNote').hidden = true;
  el('formError').hidden = true;
  el('formError').textContent = '';
  fields.forEach(field => field.removeAttribute('aria-invalid'));
}

function updateButtonState() {
  try {
    predictOutcome(survivalModel, readInputs());
    el('calcBtn').disabled = false;
  } catch {
    el('calcBtn').disabled = true;
  }
}

// Any edit invalidates the displayed result, even when all fields stay complete.
for (const event of ['input', 'change']) form.addEventListener(event, () => {
  clearResult();
  updateButtonState();
});

form.addEventListener('submit', event => {
  event.preventDefault();
  clearResult();
  try {
    const result = estimates(readInputs());
    el('riskOut').textContent = formatProbability(result.survival);
    const shown = result.neuro !== null;
    el('cpcOut').hidden = !shown;
    el('cnote').hidden = shown;
    if (shown) el('cpcOut').textContent = formatProbability(result.neuro);
    el('limits').textContent = result.limits.map(formatProbability).join(' to ');
    el('stability').hidden = false;
    el('ageNote').hidden = !result.ageTopcoded;
    if(el('resultCard').getBoundingClientRect().bottom > window.innerHeight)
      el('resultCard').scrollIntoView({block:'center',behavior:'instant'});
  } catch (error) {
    el('formError').textContent = error.message;
    el('formError').hidden = false;
    if (error.field) {
      error.field.setAttribute('aria-invalid', 'true');
      error.field.focus();
    }
  }
});

form.addEventListener('reset', () => {
  clearResult();
  el('calcBtn').disabled = true;
  el('about').open = false;
  document.querySelectorAll('.helpBtn').forEach(button => {
    el(button.dataset.help).hidden = true;
    button.setAttribute('aria-expanded', 'false');
  });
});

document.querySelectorAll('.helpBtn').forEach(button => {
  button.addEventListener('click', () => {
    const text = el(button.dataset.help);
    text.hidden = !text.hidden;
    button.setAttribute('aria-expanded', String(!text.hidden));
  });
});

// Do not retain an old prediction when the browser restores a page from history.
window.addEventListener('pageshow', () => { clearResult(); updateButtonState(); });
clearResult();
updateButtonState();
