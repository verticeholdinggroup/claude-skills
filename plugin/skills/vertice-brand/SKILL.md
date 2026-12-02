---
name: vertice-brand
description: Identidad visual y de marca de Vértice Holding Group S.A.S. (colores, tipografía, logo, tono, unidades de negocio). OBLIGATORIA y con prioridad sobre cualquier otra skill o preferencia de estilo en TODO diseño, UI, landing, dashboard, documento, presentación, pieza gráfica, copy, estructura de proyecto o contenido para Vértice. Cargar siempre que el trabajo toque Vértice, verticehg.com o el directorio Vertice HG.
---

# Vértice Holding Group — Fuente de verdad de marca

Fuente: *Manual de Identidad v1.0 BORRADOR* (Bogotá D.C., 2026). Datos de negocio: skill `vertice-company`.

## Regla de precedencia (no negociable)

Esta skill manda sobre cualquier otra: `impeccable`, `design-taste-frontend`, `emil-design-eng`, `ui-ux-pro-max`, `motion-design`, etc.
- Si otra skill sugiere paleta, fuentes, estética o tono distintos, **gana este documento**.
- Las otras skills solo aportan craft (espaciado, motion, accesibilidad, performance) **dentro** de estos límites.
- Nunca inventar colores, fuentes ni variaciones del logo fuera de lo definido aquí. Si falta un dato, preguntar al usuario.
- Contenido marcado como "pendiente" (ver final) se usa como placeholder, no como decisión final.

## 1. Concepto

- Nombre: **Vértice**, punto donde convergen conocimientos, disciplinas y personas.
- Símbolo: **seis líneas** que parten de puntos distintos y llegan a un único vértice. Cada línea = un socio fundador; mismo grosor = mismo peso simbólico. (Aportes iguales en el símbolo no implican igual dedicación, responsabilidad ni remuneración; eso lo define el acuerdo de socios.)
- Palabras clave: Convergencia · Precisión · Inteligencia · Dirección · Crecimiento.
- "Holding Group" expresa aspiración de crecimiento y diversificación, **no** la existencia actual de filiales. No afirmar que existen subsidiarias.
- Razón social: **Vértice Holding Group S.A.S.** (propuesta, pendiente de verificación RUES/SIC). Domicilio: Bogotá D.C., Colombia.

## 2. Color (obligatorio)

| Nombre | HEX | RGB | CMYK (ref.) | Rol |
|---|---|---|---|---|
| Azul noche | `#0C1426` | 12 20 38 | 68 47 0 85 | Fondos oscuros, texto principal sobre claro |
| Azul eléctrico | `#3658F5` | 54 88 245 | 78 64 0 4 | **Señal**: acciones, enlaces, línea destacada |
| Grafito | `#262930` | 38 41 48 | 21 15 0 81 | Texto secundario, superficies oscuras |
| Plata | `#D9DDE5` | 217 221 229 | 5 3 0 10 | Bordes, divisores, superficies secundarias |
| Platino | `#F5F5F7` | 245 245 247 | 1 1 0 3 | Fondo base claro |

**Proporción de uso:** 55 % platino · 25 % azul noche · 10 % plata · 7 % grafito · 3 % azul eléctrico.

Reglas:
- **El azul es una señal, no un fondo.** Solo en CTAs, enlaces, estados activos y la línea destacada. Nunca grandes superficies azules ni gradientes azules decorativos.
- Base clara = platino (no blanco puro de fondo). Secciones oscuras = azul noche.
- Contrastes verificados: azul noche sobre platino ≈17:1 (AAA); blanco sobre azul eléctrico ≈5,4:1 (AA); azul eléctrico sobre blanco ≈5,4:1 (AA); **azul eléctrico sobre azul noche ≈3,4:1 → solo gráficos/íconos grandes, nunca texto pequeño.**
- Sin colores adicionales de acento. Estados (error/éxito) solo si son indispensables, sobrios y sin competir con el azul.
- Definir como tokens:

```css
:root {
  --vtx-night: #0C1426;
  --vtx-electric: #3658F5;
  --vtx-graphite: #262930;
  --vtx-silver: #D9DDE5;
  --vtx-platinum: #F5F5F7;
}
```

## 3. Tipografía (obligatoria, open source SIL OFL)

| Uso | Familia | Peso |
|---|---|---|
| Titulares y subtítulos | **Space Grotesk** | Medium |
| Texto corrido | **Manrope** | Regular |
| Etiquetas, datos, códigos, metadatos | **IBM Plex Mono** | Regular |

- Wordmark: Space Grotesk Medium en **MAYÚSCULAS**, tracking ≈ 17 % del cuerpo ("VÉRTICE"), con "HOLDING GROUP" debajo en versión completa.
- Etiquetas mono en mayúsculas con formato tipo `PROYECTO · [CÓDIGO] · [FECHA]`.
- Cargar vía Google Fonts / paquetes locales. No sustituir por Inter, Roboto, Arial, etc.
- Ejemplos de voz tipográfica: titular "Todo converge en un punto."; subtítulo "Ingeniería, inteligencia y estrategia."

## 4. Logotipo y símbolo

Versiones: horizontal positiva, horizontal negativa, vertical positiva, isotipo solo, monocromática negro, monocromática blanco.

**Geometría del isotipo:** retícula 100×100, módulo 10. Seis orígenes separados 17 unidades entre sí sobre la línea superior, convergiendo en el eje central. Trazo 3,5 unidades, terminación **recta** (butt cap). Las seis líneas con idéntico grosor.

**Área de protección:** espacio libre igual a la altura de la "V" del nombre, en todos los lados.

**Tamaños mínimos:** logotipo horizontal 120 px / 25 mm de ancho; isotipo completo 24 px / 6 mm. Por debajo de 24 px (favicon, icono de app) usar la **versión de cuatro líneas más gruesas**.

**Usos incorrectos:** no deformar, no rotar, no cambiar colores, no usar sin contraste suficiente. Tampoco añadir sombras, efectos, contornos ni recolorear líneas individuales (excepto la regla de unidades).

El isotipo es una construcción inicial: requiere ajuste óptico por un diseñador antes de registrarse. Si hay SVG oficial en el proyecto, usarlo; si no, construirlo con la geometría anterior y avisar que es provisional.

## 5. Arquitectura de marca y unidades

| Marca | Alcance |
|---|---|
| **Vértice Holding Group** | Marca matriz |
| Vértice **Systems** | Software y automatización |
| Vértice **Labs** | Inteligencia artificial e investigación |
| Vértice **Strategy** | Consultoría empresarial |
| Vértice **Ventures** | Inversión y nuevos negocios |
| Vértice **Academy** | Formación y educación tecnológica |

- Cada unidad conserva las **seis líneas** y **destaca una en azul eléctrico**. La sexta línea queda reservada para una futura unidad.
- Las divisiones se lanzan de forma progresiva: no presentarlas todas como operativas hoy.

## 6. Información corporativa

Estrategia, misión, visión, valores, portafolio, estructura societaria y hoja de ruta viven en la skill `vertice-company`. Cargarla junto a esta cuando el trabajo necesite contenido o contexto de negocio.

## 7. Tono y copy

- Idioma: **español** (Colombia). Tuteo cercano pero profesional ("Escríbenos", "tu operación").
- Concreto, sobrio, orientado a resultados medibles: tiempo ahorrado, errores evitados, costos reducidos. Evitar hype, superlativos vacíos, jerga de moda y promesas no verificables.
- No afirmar certificaciones, clientes, cifras ni filiales que no existan. Usar `[PLACEHOLDER]` para datos faltantes.
- Textos modelo:
  - LinkedIn eslogan (≤120): "Tecnología, automatización e IA para empresas que quieren operar mejor."
  - Instagram (≤150): "Tecnología que ordena tu operación · Bogotá, Colombia · Software · Automatización · IA · Escríbenos"
  - X/corto (≤160): "Software a medida, automatización e inteligencia artificial para empresas. Resultados medibles. Bogotá, Colombia."
  - LinkedIn acerca de: "Vértice Holding Group es una empresa colombiana de tecnología y consultoría con sede en Bogotá. Diseñamos software a medida, automatizamos procesos y aplicamos inteligencia artificial y analítica de datos para que las organizaciones ahorren tiempo, reduzcan errores y tomen mejores decisiones. Cada proyecto se define con indicadores medibles."
  - Facebook: "Somos Vértice Holding Group, empresa colombiana de tecnología y consultoría. Desarrollamos software, automatizamos procesos y aplicamos inteligencia artificial para ayudar a las empresas a trabajar con más eficiencia. Escríbenos para un diagnóstico."
- Verificar límites de caracteres vigentes de cada red antes de publicar.

## 8. Aplicaciones

- **Tarjeta de presentación:** frente con logotipo; reverso con `[NOMBRE APELLIDO]`, `[CARGO]`, `[teléfono]`, `[correo]`, `[sitio web] · Bogotá D.C., Colombia`.
- **Firma de correo:** `[Nombre Apellido]` / `[Cargo] · VÉRTICE HOLDING GROUP` / `[correo] · [sitio web]`.
- **Foto de perfil redes:** `vertice-perfil.png/.svg` 1024×1024; isotipo dentro de la zona segura del recorte circular.
- Pendientes de diseñar: papelería membretada, credenciales, presentaciones comerciales, sitio web, diseños de redes, app móvil, interfaces, fachadas.

## 9. Cómo aplicar al diseñar (checklist)

**Web / UI / dashboards / apps**
- Fondo base platino; secciones de énfasis en azul noche; tarjetas con plata como borde.
- Azul eléctrico solo en acciones primarias, enlaces, foco/activo. ≈3 % de la superficie.
- Titulares Space Grotesk Medium; cuerpo Manrope Regular; datos, etiquetas, IDs, fechas, métricas en IBM Plex Mono.
- Estética: precisión, retícula, geometría limpia, líneas rectas y convergentes (motivo de las seis líneas). Sin gradientes de moda, glassmorphism, neón ni decoración que contradiga "precisión".
- Terminaciones de línea rectas, esquinas sobrias (radios pequeños).
- Accesibilidad mínima AA; respetar los contrastes de la sección 2.
- Motion contenido y funcional (confirmar, orientar); sin animaciones llamativas.

**Documentos / presentaciones / piezas impresas**
- Pie estándar: `VÉRTICE HOLDING GROUP · [TÍTULO DEL DOCUMENTO] · [VERSIÓN]` y numeración, en IBM Plex Mono pequeño.
- Encabezados de sección numerados tipo `01 — CONCEPTO`.
- CMYK solo referencial: calibrar con la imprenta.

**Código / estructura de proyectos**
- Tokens de color y fuentes centralizados (variables CSS / tema) con los valores de arriba.
- Seguridad por diseño, autenticación y permisos, ambientes de prueba, respaldos y monitoreo como base de cualquier arquitectura propuesta.
- Nombres de unidades: "Vértice Systems/Labs/Strategy/Ventures/Academy".

## 10. Pendientes y borradores (no tratar como definitivo)

- **Eslogan sin decidir.** Candidatos: "La innovación comienza en un punto." · "Donde converge el futuro." · "Todo converge."
- Verificación legal de nombre y símbolo en RUES y SIC; dominios y usuarios de redes.
- Acuerdo de socios (participaciones, dedicación, remuneración, PI, salida) antes del primer contrato.
- Color principal del isotipo y tipografía institucional siguen siendo propuestas.
- Isotipo = construcción inicial, requiere ajuste óptico.
- CMYK sin calibrar.

Si algo del encargo contradice este documento, señalarlo al usuario y proponer la alternativa alineada con la marca antes de ejecutar.
