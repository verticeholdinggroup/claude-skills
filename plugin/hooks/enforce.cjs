'use strict';
// Carga obligatoria de skills: registro (PostToolUse Skill) y puertas (PreToolUse Edit/Write/Bash).
// Sin dependencias. Falla abierto: ante cualquier problema no bloquea.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { normalize } = require('./lib.cjs');

const UI_EXT = ['css', 'scss', 'jsx', 'tsx', 'html', 'svg'];
const CODE_EXT = ['ts', 'js', 'cjs', 'mjs', 'sql', 'cs', 'py'];
const DOC_EXT = ['md', 'mdx', 'txt'];
const EXEMPT_EXT = [
  'json', 'lock', 'png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'ico', 'bmp',
  'woff', 'woff2', 'ttf', 'otf', 'eot',
];
const EXEMPT_NAMES = ['.gitignore', '.env.example', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'];
const EXEMPT_DIRS = ['/.claude/', '/memory/', '/node_modules/', '/dist/', '/.git/', '/scratchpad/'];

function debug(msg) {
  try { process.stderr.write('[vertice-skills] ' + msg + '\n'); } catch (e) { /* nada */ }
}

function safeId(s) {
  const clean = String(s == null ? '' : s).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120);
  return clean;
}

function stateDir() {
  return path.join(os.tmpdir(), 'vertice-skills');
}

// Los subagentes llevan agent_id; si comparten session_id con el padre, cada uno tiene su propio registro.
function stateFile(input) {
  const sid = safeId(input && input.session_id);
  if (!sid || /^_+$/.test(sid)) return null;
  const aid = input.agent_id ? '__' + safeId(input.agent_id) : '';
  return path.join(stateDir(), sid + aid + '.json');
}

function shortName(name) {
  const s = String(name || '').trim();
  return s.slice(s.lastIndexOf(':') + 1).toLowerCase();
}

// Devuelve el arreglo de skills cargadas, [] si no hay registro, o null si el estado es ilegible.
function readLoaded(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    if (e && e.code === 'ENOENT') return [];
    debug('no se pudo leer el estado: ' + e.message);
    return null;
  }
  try {
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.skills)) throw new Error('formato inesperado');
    return data.skills.map(shortName);
  } catch (e) {
    debug('estado corrupto: ' + e.message);
    return null;
  }
}

function recordSkill(input) {
  if (!input || input.tool_name !== 'Skill') return;
  const ti = input.tool_input || {};
  const name = shortName(ti.skill || ti.name || ti.command);
  if (!name) return;
  const file = stateFile(input);
  if (!file) return;
  try {
    fs.mkdirSync(stateDir(), { recursive: true });
    let cur = readLoaded(file);
    if (cur === null) cur = []; // estado corrupto: se reescribe
    if (!cur.includes(name)) cur.push(name);
    fs.writeFileSync(file, JSON.stringify({ skills: cur }), 'utf8');
  } catch (e) {
    debug('no se pudo guardar el estado: ' + e.message);
  }
}

function fwd(p) {
  return String(p || '').replace(/\\/g, '/');
}

function isVerticePath(p, cwd) {
  return /vertice/.test(normalize(p) + ' ' + normalize(cwd));
}

function isExempt(file) {
  const f = fwd(file);
  const lower = f.toLowerCase();
  const base = lower.slice(lower.lastIndexOf('/') + 1);
  if (EXEMPT_NAMES.includes(base)) return true;
  const ext = base.includes('.') ? base.slice(base.lastIndexOf('.') + 1) : '';
  if (EXEMPT_EXT.includes(ext)) return true;
  const padded = '/' + lower.replace(/^\/+/, '');
  if (EXEMPT_DIRS.some((d) => padded.includes(d))) return true;
  const tmp = fwd(os.tmpdir()).toLowerCase().replace(/\/+$/, '');
  if (tmp && lower.startsWith(tmp + '/')) return true;
  return false;
}

// Skills exigidas para editar un archivo.
function requiredFor(file, cwd) {
  if (!file || isExempt(file)) return [];
  const base = fwd(file).toLowerCase();
  const name = base.slice(base.lastIndexOf('/') + 1);
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : '';
  const vertice = isVerticePath(file, cwd);
  if (UI_EXT.includes(ext)) return vertice ? ['vertice-brand', 'impeccable'] : ['impeccable'];
  if (CODE_EXT.includes(ext)) return ['ub-mode'];
  if (DOC_EXT.includes(ext)) return vertice ? ['vertice-brand'] : [];
  return [];
}

function targetFile(ti) {
  return (ti && (ti.file_path || ti.notebook_path || ti.path)) || '';
}

function missingFor(input, files) {
  const file = stateFile(input);
  if (!file) return null; // sin session_id válido: falla abierto
  const loaded = readLoaded(file);
  if (loaded === null) return null;
  const missing = [];
  for (const f of files) {
    for (const s of requiredFor(f, input.cwd)) {
      if (!loaded.includes(s) && !missing.includes(s)) missing.push(s);
    }
  }
  return missing;
}

function warnText(label, missing) {
  return `Aviso de vertice-skills: antes de tocar ${label} deberías cargar con la herramienta Skill: ${missing.join(', ')}.`;
}

function handleEditGate(input) {
  if (!input || !/^(Edit|Write|MultiEdit|NotebookEdit)$/.test(input.tool_name || '')) return null;
  const target = targetFile(input.tool_input);
  if (!target) return null;
  const missing = missingFor(input, [target]);
  if (!missing || !missing.length) return null;
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      additionalContext: `Antes de editar ${target} conviene cargar con la herramienta Skill: ${missing.join(', ')}.`,
    },
  };
}

const WRITE_OP = /(^|[^>0-9&<])>>?\s*(?!&)\S|\bsed\s+(-[A-Za-z]*i|--in-place)|\btee\b|\bOut-File\b|\bSet-Content\b|\bAdd-Content\b/;
const FILE_TOKEN = /[^\s"'<>|;&=()`]+\.(?:[A-Za-z0-9]+)(?=$|[\s"'<>|;&)`])/g;

function bashTargets(command) {
  // Se ignoran las redirecciones que no escriben archivos (2>&1, >/dev/null, >$null).
  const cmd = String(command || '').replace(/\d*>>?\s*(\/dev\/null|\$null|NUL\b)/gi, ' ').replace(/\d*>&\d/g, ' ');
  if (!WRITE_OP.test(cmd)) return [];
  const out = [];
  for (const m of cmd.match(FILE_TOKEN) || []) {
    if (m === '/dev/null') continue;
    if (!out.includes(m)) out.push(m);
  }
  return out;
}

// Nunca bloquea: solo avisa.
function handleBashGate(input) {
  if (!input || input.tool_name !== 'Bash') return null;
  const files = bashTargets((input.tool_input || {}).command);
  if (!files.length) return null;
  const missing = missingFor(input, files);
  if (!missing || !missing.length) return null;
  return { hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: warnText('estos archivos (' + files.join(', ') + ')', missing) } };
}

module.exports = {
  recordSkill, handleEditGate, handleBashGate, requiredFor, isExempt, shortName,
  safeId, stateFile, stateDir, readLoaded, bashTargets,
};
