'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const lib = require('./lib.cjs');
const en = require('./enforce.cjs');

const vert = 'c:/Vertice HG/paginaweb-vertice';
const other = 'c:/proyectos/otro';
let n = 0;
const sid = () => 'test-' + process.pid + '-' + Date.now() + '-' + n++;
const cleanup = (id) => { try { fs.unlinkSync(en.stateFile({ session_id: id })); } catch (e) { /* nada */ } };
const skill = (id, name) => en.recordSkill({ tool_name: 'Skill', session_id: id, tool_input: { skill: name } });
const edit = (id, file, cwd = vert, tool = 'Edit') =>
  en.handleEditGate({ tool_name: tool, session_id: id, cwd, tool_input: { file_path: file } });

test('clasificador: extensión sin punto como palabra', () => {
  assert.ok(lib.classify('arregla el jsx', other).categories.includes('ui'));
  assert.ok(lib.classify('revisa el tsx', other).categories.includes('ui'));
  assert.ok(lib.classify('optimiza este sql', other).categories.includes('code'));
});

test('Skill se registra con y sin prefijo', () => {
  const id = sid();
  skill(id, 'anthropic-skills:vertice-brand');
  skill(id, 'impeccable');
  skill(id, 'vertice-skills:ub-mode');
  assert.deepStrictEqual(en.readLoaded(en.stateFile({ session_id: id })), ['vertice-brand', 'impeccable', 'ub-mode']);
  cleanup(id);
});

test('css en Vértice sin skills -> recordatorio, nunca deny', () => {
  const id = sid();
  const o = edit(id, 'c:/Vertice HG/paginaweb-vertice/src/styles.css');
  assert.strictEqual(o.hookSpecificOutput.permissionDecision, undefined);
  assert.ok(o.hookSpecificOutput.additionalContext.includes("conviene cargar con la herramienta Skill: vertice-brand, impeccable."));
});

test('css en Vértice con ambas skills -> sin salida; con una sola -> pide la faltante', () => {
  const id = sid();
  skill(id, 'anthropic-skills:vertice-brand');
  assert.match(edit(id, 'c:/Vertice HG/x/a.css').hookSpecificOutput.additionalContext, /: impeccable\./);
  skill(id, 'impeccable');
  assert.strictEqual(edit(id, 'c:/Vertice HG/x/a.css'), null);
  cleanup(id);
});

test('css fuera de Vértice solo pide impeccable', () => {
  const id = sid();
  const o = edit(id, 'c:/proyectos/otro/a.css', other);
  assert.match(o.hookSpecificOutput.additionalContext, /Skill: impeccable\./);
  assert.ok(!/vertice-brand/.test(o.hookSpecificOutput.additionalContext));
});

test('ts sin ub-mode -> recordatorio; con ub-mode -> pasa; tests también', () => {
  const id = sid();
  assert.strictEqual(edit(id, 'c:/x/a.test.ts', other, 'Write').hookSpecificOutput.additionalContext.includes('ub-mode'), true);
  skill(id, 'ub-mode');
  assert.strictEqual(edit(id, 'c:/x/a.test.ts', other, 'Write'), null);
  cleanup(id);
});

test('md: en Vértice pide vertice-brand, fuera nada; notebook_path', () => {
  const id = sid();
  assert.match(edit(id, 'c:/Vertice HG/docs/a.md').hookSpecificOutput.additionalContext, /vertice-brand/);
  assert.strictEqual(edit(id, 'c:/proyectos/otro/a.md', other), null);
  const o = en.handleEditGate({ tool_name: 'NotebookEdit', session_id: id, cwd: other, tool_input: { notebook_path: 'c:/x/a.py' } });
  assert.match(o.hookSpecificOutput.additionalContext, /ub-mode/);
});

test('archivos exentos nunca bloquean', () => {
  const id = sid();
  const files = [
    'c:/Vertice HG/p/.claude/settings.css', 'c:/Users/d/.claude/projects/x/memory/a.md', 'c:/Vertice HG/p/node_modules/a/i.js',
    'c:/Vertice HG/p/dist/a.js', 'c:/Vertice HG/p/.git/hooks/a.js', 'c:/Vertice HG/p/package.json', 'c:/Vertice HG/p/package-lock.json',
    'c:/Vertice HG/p/.gitignore', 'c:/Vertice HG/p/.env.example', 'c:/Vertice HG/p/a.png', 'c:/Vertice HG/p/f.woff2',
    'c:/Vertice HG/p/yarn.lock', path.join(os.tmpdir(), 'x', 'a.ts'), 'c:/Users/d/AppData/Local/Temp/claude/abc/scratchpad/a.js',
  ];
  for (const f of files) assert.strictEqual(edit(id, f), null, f);
});

test('.dc.html cuenta como UI', () => {
  assert.deepStrictEqual(en.requiredFor('c:/Vertice HG/a.dc.html', vert), ['vertice-brand', 'impeccable']);
});

test('nunca bloquea: VERTICE_SKILLS_ENFORCE=1 ya no tiene efecto', () => {
  const id = sid();
  for (const v of [undefined, '0', '1']) {
    if (v === undefined) delete process.env.VERTICE_SKILLS_ENFORCE; else process.env.VERTICE_SKILLS_ENFORCE = v;
    try {
      const o = edit(id, 'c:/Vertice HG/a.css');
      assert.strictEqual(o.hookSpecificOutput.permissionDecision, undefined);
      assert.strictEqual(o.hookSpecificOutput.additionalContext,
        'Antes de editar c:/Vertice HG/a.css conviene cargar con la herramienta Skill: vertice-brand, impeccable.');
    } finally { delete process.env.VERTICE_SKILLS_ENFORCE; }
  }
  assert.ok(!/deny|ENFORCE/.test(fs.readFileSync(path.join(__dirname, 'enforce.cjs'), 'utf8')));
});

test('sin faltantes no hay salida', () => {
  const id = sid();
  skill(id, 'ub-mode');
  assert.strictEqual(edit(id, 'c:/x/a.ts', other), null);
  cleanup(id);
});

test('estado corrupto -> falla abierto', () => {
  const id = sid();
  fs.mkdirSync(en.stateDir(), { recursive: true });
  fs.writeFileSync(en.stateFile({ session_id: id }), '{no es json');
  assert.strictEqual(edit(id, 'c:/Vertice HG/a.css'), null);
  fs.writeFileSync(en.stateFile({ session_id: id }), '{"skills":"x"}');
  assert.strictEqual(edit(id, 'c:/Vertice HG/a.css'), null);
  cleanup(id);
});

test('sin session_id -> falla abierto', () => {
  assert.strictEqual(en.handleEditGate({ tool_name: 'Edit', cwd: vert, tool_input: { file_path: 'c:/Vertice HG/a.css' } }), null);
});

test('session_id malicioso no sale del directorio de estado', () => {
  const f = en.stateFile({ session_id: '../../evil' });
  assert.strictEqual(path.dirname(f), en.stateDir());
  assert.ok(!path.basename(f).includes('..') && !/[\\/]/.test(path.basename(f)));
  en.recordSkill({ tool_name: 'Skill', session_id: '../../evil', tool_input: { skill: 'ub-mode' } });
  assert.ok(fs.existsSync(f));
  fs.unlinkSync(f);
  assert.strictEqual(en.stateFile({ session_id: '../..' }) === null || path.dirname(en.stateFile({ session_id: '../..' })) === en.stateDir(), true);
});

test('subagente con agent_id tiene registro propio', () => {
  const id = sid();
  en.recordSkill({ tool_name: 'Skill', session_id: id, agent_id: 'a1', tool_input: { skill: 'ub-mode' } });
  const g = (extra) => en.handleEditGate(Object.assign({ tool_name: 'Edit', session_id: id, cwd: other, tool_input: { file_path: 'x.ts' } }, extra));
  assert.ok(g({}).hookSpecificOutput.additionalContext.includes('ub-mode'));
  assert.strictEqual(g({ agent_id: 'a1' }), null);
  cleanup(id + '__a1'); fs.rmSync(en.stateFile({ session_id: id, agent_id: 'a1' }), { force: true });
});

test('Bash con redirección: solo aviso, nunca deny', () => {
  const id = sid();
  const o = en.handleBashGate({ tool_name: 'Bash', session_id: id, cwd: vert, tool_input: { command: 'echo "a{}" > src/styles.css' } });
  assert.strictEqual(o.hookSpecificOutput.permissionDecision, undefined);
  assert.match(o.hookSpecificOutput.additionalContext, /vertice-brand, impeccable/);
  const o2 = en.handleBashGate({ tool_name: 'Bash', session_id: id, cwd: other, tool_input: { command: "sed -i 's/a/b/' lib/a.ts" } });
  assert.match(o2.hookSpecificOutput.additionalContext, /ub-mode/);
  assert.ok(en.handleBashGate({ tool_name: 'Bash', session_id: id, cwd: other, tool_input: { command: 'cat a.ts | tee out.sql' } }));
});

test('Bash sin escritura, a /dev/null o con archivo exento -> nada', () => {
  const id = sid();
  const b = (command) => en.handleBashGate({ tool_name: 'Bash', session_id: id, cwd: vert, tool_input: { command } });
  assert.strictEqual(b('cat src/styles.css'), null);
  assert.strictEqual(b('npm test 2>&1 | tail'), null);
  assert.strictEqual(b('node a.js > /dev/null'), null);
  assert.strictEqual(b('echo {} > package.json'), null);
});

test('scripts por stdin: recorder, gate recordatorio, gate permitido, JSON inválido', () => {
  const id = sid();
  const exec = (f, inp) => execFileSync(process.execPath, [path.join(__dirname, f)], { input: inp, stdio: ['pipe', 'pipe', 'pipe'] }).toString();
  const editIn = JSON.stringify({ tool_name: 'Write', session_id: id, cwd: other, tool_input: { file_path: 'c:/x/a.py' } });
  assert.match(exec('edit-gate.cjs', editIn), /additionalContext/);
  assert.doesNotMatch(exec('edit-gate.cjs', editIn), /deny/);
  assert.strictEqual(exec('skill-recorder.cjs', JSON.stringify({ tool_name: 'Skill', session_id: id, tool_input: { skill: 'x:ub-mode' } })), '');
  assert.strictEqual(exec('edit-gate.cjs', editIn), '');
  assert.strictEqual(exec('edit-gate.cjs', 'no json'), '');
  assert.strictEqual(exec('bash-gate.cjs', 'no json'), '');
  cleanup(id);
});

test('UserPromptSubmit: redacción firme y, si hay skills cargadas, «Ya cargadas»', () => {
  const id = sid();
  const inp = { prompt: 'Cambia el color del logo', cwd: vert, session_id: id };
  const a = lib.handleUserPrompt(inp).hookSpecificOutput.additionalContext;
  assert.ok(a.includes("[vertice-skills] Esta tarea es de diseño/UI. Antes de responder o usar cualquier otra herramienta, invoca con la herramienta Skill: vertice-brand, impeccable, design-taste-frontend, emil-design-eng. Si alguna no aplica, dilo en una línea y continúa."));
  assert.ok(!/Ya cargadas/.test(a));
  skill(id, 'anthropic-skills:vertice-brand');
  const b = lib.handleUserPrompt(inp).hookSpecificOutput.additionalContext;
  assert.ok(b.includes("Ya cargadas: vertice-brand."));
  assert.ok(b.includes("Skill: impeccable, design-taste-frontend, emil-design-eng."));
  for (const x of ['impeccable', 'design-taste-frontend', 'emil-design-eng']) skill(id, x);
  assert.strictEqual(lib.handleUserPrompt(inp), null);
  cleanup(id);
});

test('UserPromptSubmit: estado corrupto no rompe y sin coincidencia no inyecta', () => {
  const id = sid();
  fs.mkdirSync(en.stateDir(), { recursive: true });
  fs.writeFileSync(en.stateFile({ session_id: id }), '{roto');
  assert.ok(lib.handleUserPrompt({ prompt: 'arregla el bug', cwd: other, session_id: id }));
  assert.strictEqual(lib.handleUserPrompt({ prompt: 'hola', cwd: other, session_id: id }), null);
  cleanup(id);
});

test('bloque del subagente usa la misma redacción firme', () => {
  const o = lib.handlePreToolUse({ tool_name: 'Agent', cwd: other, tool_input: { prompt: 'implementa la API', model: 'sonnet' } });
  assert.ok(o.hookSpecificOutput.updatedInput.prompt.includes("[vertice-skills] Esta tarea es de código. Antes de responder o usar cualquier otra herramienta, invoca con la herramienta Skill: ub-mode. Si alguna no aplica, dilo en una línea y continúa."));
});
