'use strict';
// Lógica compartida de los hooks de vertice-skills. Sin dependencias.

const POLICY =
  'Política de modelos de Vértice: Opus gestiona y verifica (planifica, pregunta al usuario, reparte el trabajo, supervisa, relee resultados, repite comprobaciones y revisa capturas). Sonnet desarrolla e investiga. Toda llamada a Agent/Task usa model: "sonnet" y el encargo dice qué skills cargar.';

const TABLE = [
  ['Diseño / UI', 'vertice-brand, impeccable, design-taste-frontend, emil-design-eng'],
  ['Código', 'ub-mode'],
  ['Revisión de seguridad', 'security-audit'],
  ['Copy y contenido corporativo', 'vertice-company'],
  ['Video / motion', 'motion-design y las skills explainer-* (explainer-default, explainer-engaging, explainer-high-energy)'],
];

const LABELS = {
  ui: 'diseño/UI',
  code: 'código',
  security: 'seguridad',
  copy: 'copy/contenido corporativo',
  motion: 'video/motion',
};

const SKILLS = {
  ui: ['vertice-brand', 'impeccable', 'design-taste-frontend', 'emil-design-eng'],
  code: ['ub-mode'],
  security: ['security-audit'],
  copy: ['vertice-company'],
  motion: ['motion-design', 'explainer-default', 'explainer-engaging', 'explainer-high-energy'],
};

// Palabras clave ya sin tildes y en minúsculas. Se buscan como palabra completa.
const KEYWORDS = {
  ui: [
    'diseno', 'pantalla', 'landing', 'css', 'componente', 'logo', 'color', 'colores',
    'jsx', 'tsx', 'scss', 'tipografia', 'interfaz', 'layout', 'maqueta', 'ui', 'ux',
    'design', 'screen', 'component', 'typography', 'font', 'styling', 'frontend',
  ],
  code: [
    'implementa', 'implementar', 'refactor', 'refactoriza', 'bug', 'prueba', 'pruebas', 'api',
    'migracion', 'endpoint', 'funcion', 'test', 'tests', 'implement', 'migration', 'function',
    'fix', 'debug', 'sql',
  ],
  security: [
    'seguridad', 'vulnerabilidad', 'vulnerabilidades', 'auditoria de seguridad', 'auth',
    'token', 'tokens', 'secreto', 'secretos', 'security', 'vulnerability', 'secret', 'secrets',
    'pentest', 'cve',
  ],
  copy: [
    'texto', 'textos', 'copy', 'propuesta', 'presentacion', 'mision', 'vision', 'servicios',
    'redacta', 'redaccion', 'proposal', 'presentation', 'mission', 'services', 'wording',
  ],
  motion: ['video', 'animacion', 'motion', 'animation', 'explainer', 'showreel'],
};

const EXT = {
  ui: ['jsx', 'tsx', 'css', 'scss', 'html', 'svg'],
  code: ['ts', 'cjs', 'mjs', 'py', 'sql'],
};

function normalize(s) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isVertice(prompt, cwd) {
  return /vertice/.test(normalize(prompt) + ' ' + normalize(cwd));
}

function classify(prompt, cwd) {
  const text = normalize(prompt);
  const vertice = isVertice(prompt, cwd);
  const cats = [];
  for (const cat of Object.keys(KEYWORDS)) {
    const kw = KEYWORDS[cat].some((k) => new RegExp('(^|[^a-z0-9])' + esc(k) + '([^a-z0-9]|$)').test(text));
    const ext = (EXT[cat] || []).some((e) => new RegExp('\\.' + e + '([^a-z0-9]|$)').test(text));
    if (kw || ext) cats.push(cat);
  }
  if (!cats.length) return { categories: [], skills: [], vertice };
  const skills = [];
  const add = (s) => { if (!skills.includes(s)) skills.push(s); };
  // La marca va primero y con prioridad en trabajo visual y copy.
  if (cats.includes('ui') || (vertice && (cats.includes('copy') || cats.includes('motion')))) add('vertice-brand');
  for (const cat of cats) SKILLS[cat].forEach(add);
  return { categories: cats, skills, vertice };
}

const MARKER = '[vertice-skills]';

// loaded: skills ya cargadas en la sesión (nombres cortos). Si no falta ninguna, no devuelve nada.
function buildPromptContext(result, loaded) {
  if (!result.skills.length) return '';
  const done = result.skills.filter((s) => (loaded || []).includes(s));
  const missing = result.skills.filter((s) => !done.includes(s));
  if (!missing.length) return '';
  const tipos = result.categories.map((c) => LABELS[c]).join(', ');
  let msg = `${MARKER} Esta tarea es de ${tipos}.`;
  if (done.length) msg += ` Ya cargadas: ${done.join(', ')}.`;
  msg += ` Antes de responder o usar cualquier otra herramienta, invoca con la herramienta Skill: ${missing.join(', ')}. Si alguna no aplica, dilo en una línea y continúa.`;
  if (missing.includes('vertice-brand')) msg += ' vertice-brand es obligatoria y tiene prioridad sobre cualquier otra skill de estilo.';
  msg += ' Si delegas el trabajo, usa subagentes con model: "sonnet" e indícales estas skills.';
  return msg;
}

function buildSubagentBlock(result) {
  if (!result.skills.length) return '';
  let msg = `

${MARKER} Esta tarea es de ${result.categories.map((c) => LABELS[c]).join(', ')}. Antes de responder o usar cualquier otra herramienta, invoca con la herramienta Skill: ${result.skills.join(', ')}. Si alguna no aplica, dilo en una línea y continúa.`;
  if (result.skills.includes('vertice-brand')) msg += ' vertice-brand es obligatoria y tiene prioridad.';
  return msg;
}

function sessionContext() {
  const rows = TABLE.map(([t, s]) => `- ${t}: ${s}`).join('\n');
  return `${POLICY}\n\nSkills por tipo de tarea (invócalas con la herramienta Skill antes de actuar):\n${rows}\n\nvertice-brand es obligatoria y tiene prioridad en toda pieza visual o de copy.`;
}

function isAgentTool(name) {
  return name === 'Agent' || name === 'Task';
}

function isSonnet(model) {
  return typeof model === 'string' && /sonnet/i.test(model);
}

const EXEMPT_TYPES = ['fork', 'claude-code-guide'];

// Devuelve null si no hay nada que hacer; si no, el objeto de salida del hook.
// updatedInput reemplaza todo tool_input (documentado), por eso se copia entero.
function handlePreToolUse(input) {
  if (!input || !isAgentTool(input.tool_name)) return null;
  const ti = input.tool_input || {};
  if (EXEMPT_TYPES.includes(ti.subagent_type)) return null;
  const updated = Object.assign({}, ti);
  const notes = [];
  if (!isSonnet(ti.model)) {
    updated.model = 'sonnet';
    notes.push('model forzado a "sonnet"');
  }
  if (typeof ti.prompt === 'string' && !ti.prompt.includes(MARKER)) {
    const block = buildSubagentBlock(classify(ti.prompt + ' ' + (ti.description || ''), input.cwd));
    if (block) {
      updated.prompt = ti.prompt + block;
      notes.push('skills añadidas al encargo');
    }
  }
  if (!notes.length) return null;
  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      permissionDecisionReason: 'vertice-skills: ' + notes.join('; '),
      updatedInput: updated,
    },
  };
}

function handleUserPrompt(input) {
  if (!input) return null;
  const result = classify(input.prompt, input.cwd);
  if (!result.skills.length) return null;
  let loaded = [];
  try {
    const en = require('./enforce.cjs'); // carga perezosa: enforce.cjs depende de este módulo
    const file = en.stateFile(input);
    const cur = file ? en.readLoaded(file) : null;
    if (cur) loaded = cur;
  } catch (e) { /* sin estado: se asume nada cargado */ }
  const ctx = buildPromptContext(result, loaded);
  if (!ctx) return null;
  return { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: ctx } };
}

function handleSessionStart() {
  return { hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: sessionContext() } };
}

// Lee stdin, ejecuta el handler y escribe JSON. Nunca falla: ante error sale 0 sin salida.
function run(handler) {
  let data = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => (data += c));
  process.stdin.on('end', () => {
    try {
      const input = data.trim() ? JSON.parse(data) : {};
      const out = handler(input);
      if (out) process.stdout.write(JSON.stringify(out));
    } catch (e) {
      // silencioso: un hook roto no debe frenar la sesión
    }
    process.exit(0);
  });
}

module.exports = {
  classify, buildPromptContext, buildSubagentBlock, sessionContext,
  handlePreToolUse, handleUserPrompt, handleSessionStart, run, isVertice, normalize,
};
