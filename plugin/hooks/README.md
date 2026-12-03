# Hooks de vertice-skills

Aplican la política de Vértice sin que tengas que decidir nada: **Opus gestiona y verifica; Sonnet desarrolla e investiga**, y las skills correctas se cargan según la tarea. Todo es Node sin dependencias (`.cjs`) y se registra en `hooks.json`.

## Qué hace cada hook

| Hook | Script | Qué hace |
| --- | --- | --- |
| `SessionStart` | `session-start.cjs` | Inyecta la política de modelos y la tabla de skills por tipo de tarea. |
| `UserPromptSubmit` | `prompt-classifier.cjs` | Clasifica el prompt y el `cwd` (palabras clave en español e inglés y extensiones como `.jsx`, `.css`). Si hay coincidencia, inyecta `additionalContext` con las skills a invocar. Si no hay coincidencia, no inyecta nada. |
| `PreToolUse` (`Agent` y `Task`) | `agent-guard.cjs` | Si el subagente no usa `model: "sonnet"`, lo fija con `updatedInput`. Además añade al `prompt` un bloque con las skills a cargar. Se salta `subagent_type` `fork` y `claude-code-guide`. |
| `PostToolUse` (`Skill`) | `skill-recorder.cjs` | Anota la skill cargada en `os.tmpdir()/vertice-skills/<session_id>.json`. Guarda el nombre corto (lo que sigue al último `:`). |
| `PreToolUse` (`Edit`, `Write`, `MultiEdit`, `NotebookEdit`) | `edit-gate.cjs` | Según el archivo, recuerda las skills que faltan (solo `additionalContext`). Ver «Carga recomendada de skills». |
| `PreToolUse` (`Bash`) | `bash-gate.cjs` | Si el comando escribe un archivo (`>`, `>>`, `sed -i`, `tee`, `Out-File`, `Set-Content`), avisa de las skills que faltan. Nunca bloquea. |

## Carga recomendada de skills

Ningún hook bloquea nada. El mecanismo principal es `UserPromptSubmit`: revisa tu mensaje y le indica a Claude, casi como una orden, qué skills invocar antes de responder:

> [vertice-skills] Esta tarea es de diseño/UI. Antes de responder o usar cualquier otra herramienta, invoca con la herramienta Skill: vertice-brand, impeccable, design-taste-frontend, emil-design-eng. Si alguna no aplica, dilo en una línea y continúa.

- Si el registro de la sesión muestra que algunas ya están cargadas, el mensaje dice «Ya cargadas: …» y pide solo las que faltan. Si están todas, no inyecta nada.
- Si el mensaje no coincide con ningún tipo de tarea, no inyecta nada.
- `agent-guard.cjs` añade al encargo de cada subagente un bloque con la misma redacción y fija `model: "sonnet"`.
- El hook de edición (`Edit`, `Write`, `MultiEdit`, `NotebookEdit`) y el de Bash solo recuerdan, con `additionalContext`, las skills que faltan: «Antes de editar <archivo> conviene cargar con la herramienta Skill: <faltantes>.». Si no falta ninguna, no producen salida.

Skills que pide cada archivo:

| Archivo | Skills |
| --- | --- |
| `.css .scss .jsx .tsx .html .svg .dc.html` | `vertice-brand` e `impeccable` si la ruta o el `cwd` contienen «vertice» (sin distinguir mayúsculas ni tildes); fuera de Vértice, solo `impeccable` |
| `.ts .js .cjs .mjs .sql .cs .py` (incluye pruebas) | `ub-mode` |
| `.md .mdx .txt` | `vertice-brand` dentro de Vértice; fuera, nada |

Exentos: rutas con `.claude/`, `memory/`, `node_modules/`, `dist/`, `.git/`, `scratchpad/` o el directorio temporal del sistema; JSON, archivos `.lock`, `.gitignore`, `.env.example`, imágenes y fuentes.

Falla abierto: si no hay `session_id`, el estado no se puede leer o su JSON es inválido, no avisa de más ni rompe nada; solo escribe una línea de depuración por stderr. El `session_id` se sanea (solo letras, números, `_` y `-`) para que no forme una ruta. Si una llamada viene de un subagente (`agent_id` presente), su registro es aparte del principal.

Para desactivar estos recordatorios: quita de `hooks.json` los bloques `Edit|Write|...`, `Bash` y `Skill` (recordatorios de edición y registro), o `UserPromptSubmit` (sugerencia por mensaje).

Clasificación (en `lib.cjs`):

- Diseño/UI: `vertice-brand`, `impeccable`, `design-taste-frontend`, `emil-design-eng`.
- Código: `ub-mode`.
- Seguridad: `security-audit`.
- Copy y contenido corporativo: `vertice-company`.
- Video/motion: `motion-design` y las `explainer-*`.
- Si el `cwd` o el prompt mencionan Vértice, `vertice-brand` se añade también en copy y motion (en diseño/UI va siempre).

Nota sobre `PreToolUse`: la documentación oficial dice que `updatedInput` reemplaza el objeto `tool_input` completo, así que el script devuelve todos los campos originales con los cambios. Para que `updatedInput` se aplique devuelve `permissionDecision: "allow"`. No se usa `deny`.

## Cómo desactivarlos

- Todo el plugin: `/plugin` y desactiva `vertice-skills` (también se desactivan las skills).
- Un solo hook: borra su bloque en `plugin/hooks/hooks.json` y vuelve a publicar el plugin, o para pruebas locales cambia el nombre del evento.
- Solo en tu máquina, sin tocar el plugin: en `~/.claude/settings.json` pon `"disableAllHooks": true` (desactiva todos tus hooks, no solo estos). **[VERIFICAR]** esta opción en la documentación antes de depender de ella; no se comprobó en esta entrega.

## Probar a mano

Usa barras `/` en las rutas del JSON: `echo` de Bash interpreta `\\` y rompe el JSON (los hooks salen sin salida cuando el JSON es inválido, a propósito). Ejecuta desde `plugin/hooks/`.

```bash
echo '{"hook_event_name":"SessionStart","source":"startup"}' | node session-start.cjs

echo '{"prompt":"Cambia el color del logo en App.jsx","cwd":"c:/Vertice HG"}' | node prompt-classifier.cjs

echo '{"prompt":"hola","cwd":"c:/otro"}' | node prompt-classifier.cjs   # sin salida

echo '{"tool_name":"Agent","tool_input":{"description":"d","prompt":"Revisa la seguridad del token","subagent_type":"general-purpose"}}' | node agent-guard.cjs
```

En PowerShell usa `'{...}' | node script.cjs` con comillas simples.

Pruebas automáticas: `node --test` dentro de `plugin/hooks/`, o desde la raíz del repo `node --test plugin/hooks/*.test.cjs`.

## Comportamiento ante errores

Si el JSON de entrada es inválido o el script falla, sale con código 0 y sin salida: un hook roto no frena la sesión.
