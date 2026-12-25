import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { frozenModel, survivalModel } from './model.mjs';
import { predictOutcome, estimates } from './predict.mjs';
import { formatProbability } from './presentation.mjs';

// The bundled cases are hypothetical R-generated cases, never patient records.
// An optional path runs the same checks against the full frozen R fixture bank.
const fixture = JSON.parse(readFileSync(process.argv[2] || new URL('./fixtures.json', import.meta.url), 'utf8'));
assert.equal(fixture.hypothetical_inputs, true);
assert.equal(fixture.source_model_sha256, '38cccb14a81e40793f4e18f21a8eeba8e05903aeb1285af5565d385b3e9de2a5');
if (fixture.model) assert.deepEqual(frozenModel, fixture.model);
assert.equal(frozenModel.variables.length, 10);
assert.equal(frozenModel.approved_for_clinical_use, false);
assert.ok(!frozenModel.variables.includes('ph_pre'));
assert.ok(!frozenModel.variables.includes('bystander_cpr'));
assert.ok(!frozenModel.variables.includes('witnessed_arrest'));
let maxError = 0;
for (const row of fixture.rows) {
  const result = predictOutcome(frozenModel, row.inputs);
  maxError = Math.max(maxError, Math.abs(result.probability - row.expected));
  assert.ok(Math.abs(result.probability - row.expected) < 1e-12);
  assert.equal(result.ageTopcoded, row.inputs.age >= 80);
}
const example = {...fixture.rows[0].inputs};
for (const variable of frozenModel.variables) {
  for (const value of [undefined, null, '', NaN, Infinity, '0'])
    assert.throws(() => predictOutcome(frozenModel, {...example, [variable]: value}));
  const absent = {...example}; delete absent[variable];
  assert.throws(() => predictOutcome(frozenModel, absent));
}
for (const [variable, value] of [['age',17], ['age',121], ['shocks',-1], ['shocks',.5], ['shocks',101],
  ['cpr_minutes',-1], ['cpr_minutes',351], ['cannulation_rhythm',4], ['pulse',2]])
  assert.throws(() => predictOutcome(frozenModel, {...example, [variable]: value}));
for (const age of [80, 90, 120]) assert.equal(
  predictOutcome(frozenModel, {...example, age}).probability,
  predictOutcome(frozenModel, {...example, age: 80}).probability);
assert.equal(predictOutcome(frozenModel, {...example, ph_pre:6.8, bystander_cpr:1, y:1}).probability,
  predictOutcome(frozenModel, example).probability);

assert.deepEqual(frozenModel.variables, survivalModel.variables);
assert.equal(survivalModel.approved_for_clinical_use, false);
assert.equal(survivalModel.age_cap, 80);
assert.equal(formatProbability(.00001), '<0.1%');
assert.equal(formatProbability(.99999), '>99.9%');
assert.throws(() => formatProbability(NaN));

// Regression checks from the reviewed calculator for synthetic inputs.
const sample = { age:55, location:1, multiple_arrests:0, initial_rhythm:1, shocks:3,
  cpr_minutes:53, rosc:1, signs_of_life:0, pulse:0, cannulation_rhythm:1 };
const pair = estimates(sample);
assert.ok(Math.abs(pair.survival - 0.28637457153115725) < 1e-12);
assert.ok(Math.abs(pair.neuro - 0.20683874289279658) < 1e-12);
assert.ok(Math.abs(pair.limits[0] - 0.21402617067694674) < 1e-12);
assert.ok(Math.abs(pair.limits[1] - 0.33748547213615904) < 1e-12);
assert.deepEqual(estimates({...sample, age:80}), estimates({...sample, age:95}));
const conflict = {...sample, age:52, initial_rhythm:0, shocks:100, cpr_minutes:77,
  rosc:0, signs_of_life:1, cannulation_rhythm:3};
const only = estimates(conflict);
assert.ok(predictOutcome(frozenModel, conflict).probability > only.survival);
assert.equal(only.neuro, null);
assert.equal(only.survival, predictOutcome(survivalModel, conflict).probability);

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
assert.doesNotMatch(html, /PRIVATE RESEARCH PREVIEW|Interpreting the estimates\.|Model stability\.|bandPill|bandNote/i);
assert.match(html, /<h1>ELSO-derived ECPR Calculator<\/h1>/);
assert.match(html, /For research only\./);
assert.match(html, /withdraw life-sustaining therapy/);
assert.match(html, /connect-src 'none'/);
const about = /<details id="about">([\s\S]*?)<\/details>/.exec(html)?.[1];
assert.match(about, /264 of 473/);
assert.match(about, /exploratory/);
assert.match(about, /Last updated <time datetime="2026-12-25">/);
assert.equal(html.match(/exploratory/g).length, 1);
const ids = [...html.matchAll(/\bid="([^"]*)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length);
const fields = {};
const nodes = Object.fromEntries(ids.map(id => [id, {
  hidden: true, textContent:'', dataset:{}, attrs:{}, disabled:true,
  removeAttribute(name){delete this.attrs[name];}, setAttribute(name,v){this.attrs[name]=v;},
  focus(){this.focused=true;}
}]));
for (const m of html.matchAll(/<input\b([^>]+)>|<select\b([^>]+)>([\s\S]*?)<\/select>/g)) {
  const attrs = m[1] || m[2], body = m[3] || '';
  const attr = name => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1];
  const name = attr('name'); if (!name) continue;
  assert.ok(/\brequired\b/.test(attrs));
  const options = m[2] ? [...body.matchAll(/<option value="([^"]*)"/g)].map(o => o[1]) : null;
  const field = nodes[attr('id')];
  Object.assign(field, {value:'', checkValidity(){
    if (!this.value.trim()) return false;
    if (options) return options.includes(this.value);
    const n = Number(this.value);
    return Number.isFinite(n) && n >= Number(attr('min')) && n <= Number(attr('max')) &&
      (attr('step') !== '1' || Number.isInteger(n));
  }});
  fields[name] = field;
}
assert.deepEqual(Object.keys(fields).sort(), [...frozenModel.variables].sort());
const events = {}, windowEvents = {};
nodes.calculator.elements = {namedItem: name => fields[name]};
nodes.calculator.addEventListener = (event, handler) => {events[event] = handler;};
nodes.resultCard.getBoundingClientRect = () => ({bottom: 0});
const sandbox = vm.createContext({
  survivalModel, predictOutcome, estimates, formatProbability,
  document: {getElementById: id => nodes[id], querySelectorAll: () => []},
  window: {addEventListener: (event, handler) => {windowEvents[event] = handler;}},
  location: {hostname:'localhost'}, console
});
const app = readFileSync(new URL('./app.mjs', import.meta.url), 'utf8');
assert.doesNotMatch(app, /bandPill|bandNote|band\.label/);
assert.doesNotMatch(readFileSync(new URL('./presentation.mjs', import.meta.url), 'utf8'), /Probability band:/);
assert.doesNotMatch(app, /\b(fetch|localStorage|sessionStorage|XMLHttpRequest|WebSocket|gtag)\b/);
new vm.Script(app.replace(/^import .+;\n/gm, ''), {filename:'app.mjs'}).runInContext(sandbox);
assert.equal(nodes.calcBtn.disabled, true);
const fill = inputs => Object.entries(inputs).forEach(([key, value]) => fields[key].value = String(value));
const submit = () => events.submit({preventDefault(){}});
for (const row of fixture.rows) {
  fill(row.inputs); events.input();
  assert.equal(nodes.calcBtn.disabled, false);
  submit();
  const result = estimates(row.inputs);
  assert.equal(nodes.riskOut.textContent, formatProbability(result.survival));
  assert.equal(nodes.cpcOut.textContent, result.neuro === null ? '—' : formatProbability(row.expected));
  assert.equal(nodes.limits.textContent, result.limits.map(formatProbability).join(' to '));
  assert.equal(nodes.ageNote.hidden, row.inputs.age < 80);
  fields.age.value = '50'; events.input();
  assert.equal(nodes.riskOut.textContent, '—');
  assert.equal(nodes.cpcOut.textContent, '—');
  assert.equal(nodes.stability.hidden, true);
  assert.equal(nodes.limits.textContent, '');
}
fill(conflict); events.input(); submit();
assert.equal(nodes.cpcOut.hidden, true);
assert.equal(nodes.cnote.hidden, false);
assert.equal(nodes.riskOut.textContent, formatProbability(only.survival));
assert.equal(nodes.stability.hidden, false);
fill(sample); events.change(); submit();
assert.equal(nodes.cpcOut.hidden, false);
assert.equal(nodes.cnote.hidden, true);
assert.equal(nodes.riskOut.textContent, '28.6%');
assert.equal(nodes.cpcOut.textContent, '20.7%');
assert.equal(nodes.limits.textContent, '21.4% to 33.7%');
for (const name of frozenModel.variables) {
  fill(example); fields[name].value = ''; events.change(); submit();
  assert.equal(nodes.calcBtn.disabled, true);
  assert.equal(nodes.formError.hidden, false);
  assert.equal(nodes.riskOut.textContent, '—');
}
for (const [name,value] of [['age','17'],['age','121'],['shocks','0.5'],['shocks','101'],['cpr_minutes','351'],['pulse','2'],['cannulation_rhythm','4']]) {
  fill(example); fields[name].value = value; events.input(); submit();
  assert.equal(nodes.calcBtn.disabled, true);
  assert.equal(nodes.formError.hidden, false);
}
fill(example); events.input(); submit(); events.reset();
assert.equal(nodes.calcBtn.disabled, true);
assert.equal(nodes.riskOut.textContent, '—');
fill(example); events.input(); submit(); windowEvents.pageshow();
assert.equal(nodes.riskOut.textContent, '—');
console.log(JSON.stringify({passed:true, hypotheticalCases:fixture.rows.length, maxAbsoluteError:maxError,
  numericInputGuards:true, allTenFieldsRequired:true, staleResultClearing:true, resetAndHistory:true,
  ageTopcoding:true, bothOutcomes:true, stability:true, inconsistentPairSuppressed:true}));
