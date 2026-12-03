'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const lib = require('./lib.cjs');

const other = 'C:\\proyectos\\otro';
const vert = 'c:\\Vertice HG\\paginaweb-vertice';

test('español: diseño de landing con CSS -> UI con marca primero', () => {
  const r = lib.classify('Mejora el diseño de la landing y el CSS', other);
  assert.deepStrictEqual(r.categories, ['ui']);
  assert.strictEqual(r.skills[0], 'vertice-brand');
  assert.ok(r.skills.includes('impeccable') && r.skills.includes('emil-design-eng'));
});

test('español: implementa + migración -> ub-mode', () => {
  const r = lib.classify('Implementa la migración de la API', other);
  assert.deepStrictEqual(r.skills, ['ub-mode']);
});

test('seguridad con tildes', () => {
  const r = lib.classify('Haz una auditoría de seguridad del token', other);
  assert.ok(r.categories.includes('security'));
  assert.ok(r.skills.includes('security-audit'));
});

test('inglés: refactor, bug y design', () => {
  const r = lib.classify('Fix this bug and refactor the component design', other);
  assert.ok(r.categories.includes('code') && r.categories.includes('ui'));
});

test('extensiones mencionadas', () => {
  assert.ok(lib.classify('mira src/App.jsx', other).categories.includes('ui'));
  assert.ok(lib.classify('revisa styles.css', other).categories.includes('ui'));
});

test('copy en Vértice incluye vertice-brand y vertice-company', () => {
  const r = lib.classify('Redacta el texto de la propuesta', vert);
  assert.ok(r.skills.includes('vertice-brand') && r.skills.includes('vertice-company'));
});

test('copy fuera de Vértice no añade vertice-brand', () => {
  const r = lib.classify('Redacta el texto de la propuesta', other);
  assert.ok(!r.skills.includes('vertice-brand'));
});

test('motion en Vértice', () => {
  const r = lib.classify('Haz un video corto', vert);
  assert.ok(r.skills.includes('vertice-brand') && r.skills.includes('motion-design'));
});

test('sin coincidencia no inyecta nada', () => {
  assert.strictEqual(lib.handleUserPrompt({ prompt: 'hola, qué tal', cwd: vert }), null);
  assert.strictEqual(lib.handleUserPrompt({ prompt: '', cwd: vert }), null);
});

test('palabra completa: "autor" no es "auth"', () => {
  assert.deepStrictEqual(lib.classify('el autor del libro', other).categories, []);
});

test('UserPromptSubmit devuelve additionalContext', () => {
  const o = lib.handleUserPrompt({ prompt: 'cambia el color del logo', cwd: vert });
  assert.strictEqual(o.hookSpecificOutput.hookEventName, 'UserPromptSubmit');
  assert.match(o.hookSpecificOutput.additionalContext, /vertice-brand/);
});

test('Agent sin model -> sonnet y skills en el prompt', () => {
  const o = lib.handlePreToolUse({
    tool_name: 'Agent', cwd: vert,
    tool_input: { description: 'x', prompt: 'Arregla el bug de la API', subagent_type: 'general-purpose' },
  });
  const u = o.hookSpecificOutput.updatedInput;
  assert.strictEqual(u.model, 'sonnet');
  assert.strictEqual(u.subagent_type, 'general-purpose');
  assert.match(u.prompt, /ub-mode/);
  assert.strictEqual(o.hookSpecificOutput.permissionDecision, 'allow');
});

test('Task con model opus -> sonnet', () => {
  const o = lib.handlePreToolUse({ tool_name: 'Task', tool_input: { prompt: 'hola', model: 'opus' } });
  assert.strictEqual(o.hookSpecificOutput.updatedInput.model, 'sonnet');
  assert.strictEqual(o.hookSpecificOutput.updatedInput.prompt, 'hola');
});

test('Agent con sonnet y sin tarea clasificable -> no toca nada', () => {
  assert.strictEqual(lib.handlePreToolUse({ tool_name: 'Agent', tool_input: { prompt: 'hola', model: 'sonnet' } }), null);
});

test('Agent con sonnet y tarea de diseño -> solo añade skills', () => {
  const o = lib.handlePreToolUse({ tool_name: 'Agent', cwd: vert, tool_input: { prompt: 'diseña la pantalla de login', model: 'sonnet' } });
  assert.strictEqual(o.hookSpecificOutput.updatedInput.model, 'sonnet');
  assert.match(o.hookSpecificOutput.updatedInput.prompt, /vertice-brand/);
});

test('fork y claude-code-guide quedan exentos', () => {
  for (const t of ['fork', 'claude-code-guide']) {
    assert.strictEqual(lib.handlePreToolUse({ tool_name: 'Agent', tool_input: { prompt: 'diseño', subagent_type: t } }), null);
  }
});

test('no duplica el bloque y otras herramientas se ignoran', () => {
  const o = lib.handlePreToolUse({ tool_name: 'Agent', cwd: vert, tool_input: { prompt: 'diseño de pantalla' } });
  const again = lib.handlePreToolUse({ tool_name: 'Agent', cwd: vert, tool_input: Object.assign({}, o.hookSpecificOutput.updatedInput) });
  assert.strictEqual(again, null);
  assert.strictEqual(lib.handlePreToolUse({ tool_name: 'Bash', tool_input: { command: 'ls' } }), null);
});

test('scripts por stdin', () => {
  const exec = (f, inp) => execFileSync(process.execPath, [path.join(__dirname, f)], { input: inp }).toString();
  assert.match(JSON.parse(exec('session-start.cjs', '{}')).hookSpecificOutput.additionalContext, /sonnet/);
  assert.strictEqual(exec('prompt-classifier.cjs', JSON.stringify({ prompt: 'hola', cwd: 'x' })), '');
  assert.match(exec('agent-guard.cjs', JSON.stringify({ tool_name: 'Agent', tool_input: { prompt: 'x' } })), /"model":"sonnet"/);
  assert.strictEqual(exec('agent-guard.cjs', 'no es json'), '');
});
