import type { ReleaseChangelog } from '../changelog';

export const APP_CHANGELOG_ES: ReleaseChangelog[] = [
  {
    version: '1.1.2',
    date: '2026-12-26',
    title: 'PC Tracker 1.1.2 — Nuevo Logo, Fix Kernel-Power 41 y Potencia GPU AMD',
    summary:
      'Parche de mantenimiento que incorpora el nuevo logotipo oficial de PC Tracker en la aplicación y el instalador de Windows, corrige el bloqueo de la página Mantenimiento con eventos Kernel-Power 41 y ajusta la escala de vatios para GPU AMD Radeon (ADL Overdrive6).',
    wikiArticleId: 'release-v1.1.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Nuevo Logotipo Oficial de PC Tracker',
        description:
          'Actualizados el logotipo superior izquierdo de la barra lateral, el favicon, los iconos de escritorio Tauri y los gráficos del instalador NSIS de Windows con la nueva identidad visual de 3 bloques.',
        tag: 'UI y Marca',
      },
    ],
    fixed: [
      {
        title: 'Corrección de Bloqueo en Mantenimiento por Kernel-Power 41',
        description:
          'Los campos de EventPayload en Rust ahora se serializan en camelCase (rename_all_fields) junto con validaciones defensivas de bugcheckCode en healthEngine y diagnosticCorrelationEngine.',
        tag: 'Diagnóstico',
      },
      {
        title: 'Corrección de Escala de Potencia AMD (ADL Overdrive6 Q24.8)',
        description:
          'Convertido correctamente el valor bruto de ADL_Overdrive6_CurrentPower_Get desde punto fijo Q24.8 (1/256 W) a vatios reales redondeados a un decimal.',
        tag: 'Telemetría',
      },
    ],
  },
  {
    version: '1.1.1',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.1 — Sitio Web en los Créditos e Icono de Instagram Fucsia',
    summary:
      'Pequeña actualización que añade el sitio oficial giuseppz.vercel.app a los canales del creador y aplica un tono fucsia a Instagram para diferenciarlo del rojo de YouTube.',
    wikiArticleId: 'release-v1.1.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Sitio Web en los Créditos',
        description:
          'El panel de créditos @giuseppz incluye ahora el enlace rápido al sitio oficial giuseppz.vercel.app, traducido a los 6 idiomas.',
        tag: 'Créditos & UI',
      },
    ],
    improved: [
      {
        title: 'Icono de Instagram Fucsia',
        description:
          'Actualizado el color del icono de Instagram de rojo a fucsia (#e879f9) para distinguirlo claramente del canal de YouTube.',
        tag: 'UI',
      },
    ],
    fixed: [],
  },
  {
    version: '1.1.0',
    date: '2026-12-21',
    title: 'PC Tracker 1.1.0 — Refuerzo de Seguridad, Fuentes Locales e Integridad de Datos',
    summary:
      'Versión consolidada de calidad que aplica la revisión de código completa: refuerzo Win32/MCP, fuentes locales con CSP estricta, invariantes de dominio e integridad referencial total en copias de seguridad e IndexedDB.',
    wikiArticleId: 'release-v1.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Fuentes Locales Autoalojadas y CSP Estricta',
        description:
          'Inter, Outfit y JetBrains Mono ahora se incluyen localmente mediante @fontsource sin solicitudes externas a Google Fonts, protegidas por una Content Security Policy restrictiva.',
        tag: 'Privacidad',
      },
      {
        title: 'Pruebas Reales de IndexedDB y CI Dual-OS',
        description:
          'Nueva suite de integración sobre IndexedDB real (fake-indexeddb), pruebas Rust nativas en Windows dentro de CI y GitHub Actions fijadas por SHA verificado.',
        tag: 'Calidad',
      },
    ],
    improved: [
      {
        title: 'Acceso Restringido al Sistema de Archivos de AI Workspace',
        description:
          'Se eliminó el permiso global fs:scope con comodín; las operaciones de AI Workspace pasan ahora por comandos Rust con validación canónica de la carpeta raíz y protección frente a traversal.',
        tag: 'Seguridad',
      },
      {
        title: 'Concurrencia y Durabilidad del Almacén Local',
        description:
          'Cola serializada de cambios para ajustes y recordatorios en PCContext, recargas sin parpadeos y guardado atómico de componente, eventos y recibo inicial.',
        tag: 'Fiabilidad',
      },
    ],
    fixed: [
      {
        title: 'Endurecimiento de Win32 FFI, PowerShell UAC, NVML/ADL y Pipe MCP',
        description:
          'Carga de librerías solo desde System32, elevación con -EncodedCommand UTF-16LE y scripts temporales CSPRNG, SDDL por SID en la Named Pipe MCP y ocultación estricta de precios.',
        tag: 'Seguridad',
      },
      {
        title: 'Invariantes de Ciclo de Vida, Checkpoints y Validadores',
        description:
          'Corregido el orden de eventos del mismo día, detección de discrepancias de coste en Checkpoints, validación segura de URL http/https y eliminación de imports circulares en src/domain/.',
        tag: 'Dominio',
      },
      {
        title: 'Integridad Referencial de Copias JSON y Protección CSV',
        description:
          'Validación exhaustiva de todas las secciones del backup, limpieza en cascada de referencias débiles al borrar o reemplazar datos, defensa contra prototype pollution y escape CSV seguro.',
        tag: 'Backup',
      },
      {
        title: 'Endurecimiento de Recibos, Modales y Parser de Parches IA',
        description:
          'Vista previa PDF en iframe aislado sin scripts, gestión de z-index y bloqueo de scroll para modales apilados, análisis numérico EU/US estricto y selección múltiple de bloques JSON.',
        tag: 'UI & IA',
      },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-20',
    title: 'PC Tracker 1.0.2 — Enlaces de X y GitHub en los Créditos',
    summary:
      'Pequeña actualización que añade los enlaces oficiales de X (@giuseppz_) y GitHub (collabwithglab-rgb) al panel de créditos junto a YouTube e Instagram.',
    wikiArticleId: 'release-v1.0.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Enlaces de X y GitHub en los Créditos',
        description:
          'La insignia de créditos @giuseppz en la barra lateral y en Ajustes incluye ahora accesos directos a los perfiles oficiales de X (@giuseppz_) y GitHub (collabwithglab-rgb), localizados en los 6 idiomas.',
        tag: 'Créditos y UI',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.1',
    date: '2026-12-15',
    title: 'PC Tracker 1.0.1 — Zoom del diseño con Ctrl + / Ctrl −',
    summary:
      'Actualización de mantenimiento que añade zoom de la interfaz desde el teclado en la app de escritorio: Ctrl + amplía, Ctrl − reduce y Ctrl 0 restablece el 100%. El nivel elegido se recuerda entre sesiones.',
    wikiArticleId: 'release-v1.0.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Zoom del diseño desde el teclado',
        description:
          'Ctrl + y Ctrl − (también desde el teclado numérico) amplían y reducen toda la interfaz por pasos del 50% al 200%; Ctrl 0 vuelve al 100%. El factor de zoom se guarda y se restaura automáticamente al iniciar.',
        tag: 'Ventana y accesibilidad',
      },
    ],
    improved: [],
    fixed: [],
  },
  {
    version: '1.0.0',
    date: '2026-12-15',
    title: 'PC Tracker 1.0 — Configuración Calm Unificada, Nuevo Changelog Master-Detail y Lanzamiento Estable',
    summary:
      'Primera versión oficial 1.0.0 de PC Tracker (con consolidación limpia del historial previo hasta la v0.9.0). Unifica Configuración en modo Resumen y Detallado bajo la misma arquitectura con barra lateral izquierda y búsqueda transversal, rediseña el diálogo «Novedades» en formato Master-Detail de dos columnas y reúne el ecosistema IA (Hub + Workspace + Live Local MCP Bridge), gráficos SVG, localización al 100 % en 6 idiomas y pantalla completa F11.',
    wikiArticleId: 'release-v1.0.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Experiencia de Configuración Unificada (Resumen y Detallado Calm)',
        description:
          'Resumen y Detallado comparten ahora la misma barra lateral izquierda, buscador instantáneo y filas translúcidas. El modo Detallado añade secciones específicas de Vistas y Recordatorios junto a opciones avanzadas en Aspecto, Respaldo y Datos.',
        tag: 'Configuración y UX',
      },
      {
        title: 'Diálogo «Novedades» Rediseñado (Master-Detail)',
        description:
          'Nuevo diseño de dos columnas con índice de versiones desplazable a la izquierda, selector compacto en pantallas pequeñas, cabecera editorial limpia y tarjetas agrupadas por categoría sin bordes redundantes.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Lanzamiento Oficial v1.0.0 y Reajuste Histórico Pre-1.0 (v0.6.0–v0.9.0)',
        description:
          'Las iteraciones anteriores v1.0.0–v1.0.3 se han archivado de forma ordenada como v0.6.0–v0.9.0, consagrando esta compilación como PC Tracker v1.0.0 estable con AI Assistant Hub, Live Local MCP Bridge, gráficos SVG, 6 idiomas, F11 e instalador NSIS oscuro.',
        tag: 'Lanzamiento',
      },
      {
        title: 'Búsqueda Transversal en Configuración y Coherencia Glass',
        description:
          'El buscador de Configuración filtra ahora en tiempo real entre todas las secciones activas mostrando el total de coincidencias, manteniendo jerarquía y legibilidad en ambos modos.',
        tag: 'UI y UX',
      },
    ],
    fixed: [
      {
        title: 'Eliminada la Discontinuidad Visual entre Resumen y Detallado en Configuración',
        description:
          'Se retiraron las tarjetas en cuadrícula fragmentadas de la antigua vista Detallada para que el cambio entre modo esencial y completo sea totalmente fluido.',
        tag: 'Coherencia UI',
      },
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-15',
    title: 'Soporte Nativo de Pantalla Completa con F11 y Acción en Command Palette',
    summary:
      'Incorpora soporte nativo de pantalla completa mediante la tecla F11 en escritorio Windows (Tauri 2) con respaldo automático Web Fullscreen API en navegadores, junto con la acción rápida en Command Palette (Ctrl+K) en los 6 idiomas.',
    wikiArticleId: 'release-v0.9.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Soporte Nativo de Pantalla Completa con F11',
        description:
          'Al pulsar F11 se alterna al instante la pantalla completa sin bordes en Tauri 2 Windows (con respaldo DOM Fullscreen en navegadores web) y protección contra repetición de tecla.',
        tag: 'Escritorio y UX',
      },
      {
        title: 'Acción Rápida de Pantalla Completa en Command Palette (Ctrl+K)',
        description:
          'Nueva acción "Activar/Desactivar Pantalla Completa" con atajo F11 visible y palabras clave localizadas en los 6 idiomas compatibles.',
        tag: 'Command Palette',
      },
    ],
    improved: [
      {
        title: 'Permisos de Ventana Tauri 2 y Escucha en Fase de Captura',
        description:
          'Habilitadas las capacidades de ventana dedicadas (core:window:allow-is-fullscreen y core:window:allow-set-fullscreen) con detector F11 en fase de captura para funcionar también con modales o buscadores activos.',
        tag: 'Tauri 2',
      },
    ],
    fixed: [],
  },
  {
    version: '0.8.0',
    date: '2026-12-14',
    title: 'Fase 3: Bridge MCP Local en Vivo, Gráficos SVG en Dashboard y Pulido UI/UX Integral',
    summary:
      'Completa la Fase 3 del ecosistema de IA de PC Tracker con el Bridge MCP Local nativo (servidor JSON-RPC 2.0 stdio integrado en pc-tracker.exe --mcp-server + Named Pipe de Windows por usuario sin puertos TCP y sin requerir Node.js) para Antigravity, Claude Code y Codex bajo seguridad Human-in-the-Loop en 3 niveles. Incluye además los nuevos gráficos SVG puros en el Dashboard y el rediseño visual completo en Mi PC, Time Travel, Cuidado del PC, Archivo, Estadísticas, Marketplace, Wiki y Configuración.',
    wikiArticleId: 'release-v0.8.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Live Local MCP Bridge (pc-tracker.exe --mcp-server + Named Pipe Windows)',
        description:
          'Nueva pestaña Live MCP en el Hub de IA con estado en tiempo real, interruptor de activación también en Configuración, fragmentos 1-click para Antigravity, Claude Code y Codex y cola en vivo de propuestas entrantes. Aislamiento por SID de usuario sin puertos TCP.',
        tag: 'IA y MCP',
      },
      {
        title: '7 Herramientas MCP en 3 Niveles de Seguridad Human-in-the-Loop',
        description:
          'Nivel 1 solo lectura (get_rig_summary, list_components, run_hardware_detection, get_diagnostics_snapshot, get_monitoring_snapshot), Nivel 2 propose_changeset (abre Vista Previa Diff y commit atómico en IndexedDB) y Nivel 3 propose_windows_action (cola de confirmación explícita, cero ejecución UAC silenciosa).',
        tag: 'Seguridad',
      },
      {
        title: 'Gráficos SVG Puros en Dashboard (Historial Económico y Desglose del Rig)',
        description:
          'Nuevas visualizaciones SVG interactivas sin dependencias externas: evolución Acumulada/Anual (Comprado, Costo Neto, Valor Rig, Recuperado) con hitos de upgrade y gráfico Donut de distribución de costos.',
        tag: 'Dashboard',
      },
    ],
    improved: [
      {
        title: 'Rediseño Cristal Satinado y Distribución Equilibrada en Toda la App',
        description:
          'Nuevo diseño de Mi PC en 2 filas (spotlight + ficha técnica + workbench 2x2 y Power Budget compacto), consola Time Travel unificada, matriz de severidad integrada en Cuidado del PC con recordatorios sin duplicados y coherencia visual en Detalle, Archivo, Estadísticas, Wiki y Configuración.',
        tag: 'UI y UX',
      },
      {
        title: 'Guía Wiki Nativa AI/MCP y Pruebas Ampliadas en 6 Idiomas',
        description:
          'Nueva guía sobre el ecosistema IA y Live MCP Bridge en los 6 idiomas (4.189 claves 1:1) junto con pruebas nativas Rust de Named Pipe/JSON-RPC y nuevos tests Vitest.',
        tag: 'Calidad',
      },
    ],
    fixed: [
      {
        title: 'Alineación KPI, Ajuste de Cabeceras y QA Visual Multisección',
        description:
          'Corregido el recorte de tarjetas KPI en el Dashboard, mejorado el ajuste de cabecera en Marketplace, alineadas las insignias de garantía/categoría en Archivo y unificados los bordes translúcidos sin franjas verticales laterales.',
        tag: 'UI y QA',
      },
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-14',
    title: 'Localización 100 % Real en 6 Idiomas, Mini-Wiki Nativa y Pulido de QA',
    summary:
      'Actualización de calidad que lleva la localización de PC Tracker al 100 % real en los 6 idiomas compatibles (IT, EN, ES, FR, DE, ZH): se eliminaron las 535 líneas históricas en italiano sin traducir (línea base puesta a {}), se localizaron todos los motores puros, copias JSON/CSV, las notas de novedades y toda la Mini-Wiki (12 categorías y 31 artículos base + guías de versión) sin recurrir al inglés.',
    wikiArticleId: 'release-v0.7.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Mini-Wiki Nativa Completa en los 6 Idiomas (Cero Fallback)',
        description:
          'Toda la base de conocimiento integrada (12 categorías, 31 artículos de guía/FAQ/glosario y todas las guías de versión generadas automáticamente) cuenta ahora con traducciones nativas idiomáticas en Español, Francés, Alemán y Chino Simplificado.',
        tag: 'Mini-Wiki',
      },
      {
        title: 'Historial "Novedades" y Aviso de Actualización en 6 Idiomas',
        description:
          'Todas las notas de versión históricas (de v0.1.0 a v0.7.0), el diálogo de novedades y el aviso de actualización cambian al instante según el idioma activo.',
        tag: 'Changelog',
      },
    ],
    improved: [
      {
        title: 'Cobertura i18n al 100 % en Motores, Storage, CSV y Modales (4.090 Claves 1:1)',
        description:
          'Localización completa de Paleta de Comandos (Ctrl+K), Presupuesto Energético y PSU, Generador de Anuncios, Exportación de Rig, PC Care Center (Diagnóstico, Herramientas Windows, Tuning, Mantenimiento), validaciones JSON, encabezados CSV, Puntos de Control, Upgrades y modales principales.',
        tag: 'i18n',
      },
      {
        title: 'Línea Base Anti-Hardcoding a Cero ({}) y Pruebas de Paridad Ampliadas',
        description:
          'La guardia hardcodedStringsBaseline.json queda en 0 archivos / 0 líneas, respaldada por pruebas automáticas de paridad en 6 idiomas sobre las 4.090 claves, el changelog y la Mini-Wiki.',
        tag: 'Calidad',
      },
    ],
    fixed: [
      {
        title: 'Ajustes de QA Real en Navegador en los 6 Idiomas',
        description:
          'Se localizaron las etiquetas ARIA y tooltips restantes en Panel y Barra Lateral, insignias de reversión/área en PC Care Center, se corrigieron expresiones semánticas en ES/FR y se mejoró el ajuste de línea en Mi PC y el espaciado del buscador Wiki.',
        tag: 'UI y QA',
      },
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-14',
    title: 'PC Tracker 0.6 — Centro de IA, Puente para Agentes, Interfaz Dual-Layer y 6 Idiomas',
    summary:
      'Hito previo a 1.0 de PC Tracker (con renumeración histórica limpia 0.1 → 0.5.1 → 0.6.0). Introduce el ecosistema de IA 100 % local-first sin clave API ("Pregunta a tu IA" + AiChangeSet v1 + Puente Local AI Workspace para Antigravity, Claude Code y Codex), la nueva interfaz dual-layer (Resumen / Detallado), soporte completo en 6 idiomas, rutinas de mantenimiento recurrentes y un profundo endurecimiento arquitectónico. En curso para próximas versiones: Fase 3 — Puente MCP local en vivo (stdio + Named Pipe de Windows) para interacción directa desde agentes de programación.',
    wikiArticleId: 'release-v0.6.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Centro de Asistencia IA sin Fricción ("Pregunta a tu IA" sin API Key)',
        description:
          'Genera prompts contextuales para 4 escenarios (configuración de PC, actualizaciones, diagnóstico/cuidado, preferencias y rutinas) con el estado compacto del equipo y el escaneo de hardware en vivo. Pega la respuesta de ChatGPT, Gemini o Claude para revisar un Diff Preview determinista (AiChangeSet v1) con selección granular, autorreparación de esquema y confirmación atómica ACID en IndexedDB.',
        tag: 'AI Hub',
      },
      {
        title: 'Puente Local AI Workspace para Antigravity, Claude Code y Codex',
        description:
          'Sincronización en 1 clic de una carpeta local de trabajo con AGENTS.md, CLAUDE.md, JSON Schema generado dinámicamente, context/rig-state.json, system-facts.json, skills y carpeta inbox/ para archivos *.pctracker-patch.json con revisión Human-in-the-Loop, arrastrar y soltar global y archivado automático.',
        tag: 'Agentes IA',
      },
      {
        title: 'Interfaz Dual-Layer (Resumen frente a Detallado)',
        description:
          'Nuevo modo Resumen esencial (4 secciones principales, cabecera minimalista y panel limpio) junto al modo Detallado completo con las 10 secciones, barra lateral plegable, superficies translúcidas y cero sobrecarga cognitiva.',
        tag: 'Interfaz',
      },
      {
        title: 'Soporte Completo en 6 Idiomas (IT, EN, ES, FR, DE, ZH)',
        description:
          'Localización íntegra con paridad 1:1 (más de 3.000 claves por idioma), formato multidivisa en tiempo real y guardia automática contra textos sin traducir.',
        tag: 'i18n',
      },
      {
        title: 'Rutinas de Mantenimiento Recurrentes y Planificador Ampliado',
        description:
          'Define y gestiona rutinas recurrentes personalizadas (limpieza de filtros, revisiones S.M.A.R.T., copias de seguridad) configurables a mano o mediante parches IA e integradas en los recordatorios.',
        tag: 'Mantenimiento',
      },
    ],
    improved: [
      {
        title: 'Reajuste Cronológico Pre-1.0 (0.1 → 0.5.1 → 0.6.0)',
        description:
          'Las versiones previas a 1.0 se han renumerado de forma coherente desde v0.1.0 hasta v0.6.0 (antes v3.1.0–v3.2.1), preparando el camino hacia la versión estable v1.0.0 mientras todos los datos locales en IndexedDB se conservan intactos.',
        tag: 'Lanzamiento',
      },
      {
        title: 'Mapas de Repositorio para IA y Playbooks Técnicos',
        description:
          'Se añadieron AGENTS.md, CLAUDE.md, 3 playbooks operativos en .agent/skills/ y la documentación arquitectónica docs/ai-integration.md para facilitar contribuciones y automatizaciones con agentes IA.',
        tag: 'Docs & IA',
      },
      {
        title: 'Hoja de Ruta v1.1+ (En Curso): Fase 3 — Puente MCP en Vivo',
        description:
          'Ya está en diseño la Fase 3 de integración IA: un servidor MCP local (stdio + Named Pipe de Windows hacia Tauri) para que agentes autorizados consulten telemetría en vivo, diagnóstico Win32 y preparen parches verificados en tiempo real.',
        tag: 'Roadmap',
      },
    ],
    fixed: [
      {
        title: 'Eliminación de Ciclos de Importación entre Domain, Locales y Storage',
        description:
          'Se eliminaron los ciclos latentes en los barrel files entre los motores de dominio, localización y backupService, logrando un 100 % de pruebas Vitest y Rust en verde.',
        tag: 'Arquitectura',
      },
      {
        title: 'Endurecimiento del Auto-Updater, Cabecera Responsiva y QA Visual',
        description:
          'Se reforzaron tiempos de espera, gestión de errores IPC del actualizador de Tauri 2, orden de hooks React, capas z-index de menús y espaciado del Quick Setup en pantallas compactas.',
        tag: 'Estabilidad',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-10-04',
    title: 'Hotfix de Escritorio — Protocolo de Arranque y Empaquetado NSIS',
    summary:
      'Actualización correctiva para el ejecutable de escritorio en Windows: corrige el error de inicio que podía mostrar fallos de conexión a localhost, elimina binarios de prueba residuales del instalador y consolida custom-protocol para un funcionamiento 100 % offline.',
    wikiArticleId: 'release-v0.5.1',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [],
    improved: [
      {
        title: 'Arranque de Escritorio y Custom Protocol Integrado',
        description:
          'Se resolvió el retorno anómalo a localhost:3000 en producción activando permanentemente la característica custom-protocol de Tauri e integrando los recursos directamente en el binario nativo.',
        tag: 'Escritorio',
      },
      {
        title: 'Limpieza del Instalador y Accesos Directos de Windows',
        description:
          'Se eliminó el binario de pruebas verify_facts de la carpeta de compilación para asegurar que los accesos directos del Escritorio y menú Inicio apunten siempre a pc-tracker.exe.',
        tag: 'Empaquetado',
      },
    ],
    fixed: [
      {
        title: 'Corrección de Error de Conexión Localhost (ERR_CONNECTION_REFUSED)',
        description:
          'Se eliminó la pantalla de error de WebView2 ocasionada por la ausencia del flag custom-protocol en el binario compilado.',
        tag: 'Bugfix',
      },
      {
        title: 'Eliminación del Destello de PowerShell al Iniciar',
        description:
          'Se retiró el binario auxiliar de consola que se lanzaba por error en lugar de la interfaz gráfica de PC Tracker.',
        tag: 'Bugfix',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-10-04',
    title: 'PC Care Center Completo — Diagnóstico Profundo, Inteligencia de Hardware y Mantenimiento',
    summary:
      'Versión oficial estable al completar las 12 fases de desarrollo. PC Care Center incorpora telemetría GPU AMD Radeon (ADL FFI), detección de fallos CfgMgr32, guardia de memoria commit, correlación nativa de eventos WHEA y Kernel-Power 41, inspección de servicios SCM, diagnóstico de pantallas, audio WASAPI, velocidad Ethernet y señal Wi-Fi nativa.',
    wikiArticleId: 'release-v0.5.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Telemetría AMD Radeon y Control de Hotspot',
        description:
          'Integración nativa FFI con AMD Display Library (ADL) para monitorizar frecuencias VRAM/Núcleo, carga GPU, temperaturas Edge y Hotspot (Tjunction) y ventiladores en tarjetas AMD Radeon.',
        tag: 'AMD Radeon',
      },
      {
        title: 'Fallos de Hardware y Detección de Errores CfgMgr32',
        description:
          'Escaneo Win32 en tiempo real para detectar controladores defectuosos y códigos de error de dispositivos (Código 43, Código 10, etc.) antes de que causen inestabilidad.',
        tag: 'Diagnóstico',
      },
      {
        title: 'Guardia de Memoria Commit e Inteligencia Energética',
        description:
          'Seguimiento avanzado del commit charge mediante PSAPI para evitar bloqueos por falta de memoria y detección de arquitectura (Sobremesa vs Portátil) con umbrales inteligentes.',
        tag: 'Memoria y Energía',
      },
      {
        title: 'Correlación Profunda del Visor de Eventos (WHEA, BSOD, Disco)',
        description:
          'Inspección de registros de Windows en busca de errores críticos WHEA (Machine Check/PCIe), Kernel-Power 41 y corrupción NTFS/Disco sin doble penalización.',
        tag: 'Event Log',
      },
      {
        title: 'Catálogo Nativo de Servicios Windows (SCM)',
        description:
          'Comprobación del estado y tipo de inicio de servicios esenciales de Windows (SysMain, WSearch, WinDefend, BITS, wuauserv) para mantener un sistema fluido.',
        tag: 'Servicios Windows',
      },
      {
        title: 'Aplicaciones al Inicio y Calidad de Red ICMP',
        description:
          'Análisis de aplicaciones de arranque automático (StartupApproved\\Run) según su impacto y pruebas bajo demanda de latencia, jitter y pérdida de paquetes hacia Cloudflare, Google y OpenDNS.',
        tag: 'Inicio y Red',
      },
      {
        title: 'Diagnóstico de Pantallas y Latencia de Audio WASAPI',
        description:
          'Detección de configuraciones multimonitor y frecuencias limitadas (p. ej. 144 Hz bloqueados a 60 Hz), junto con análisis de frecuencia de muestreo y latencia de audio WASAPI.',
        tag: 'Pantalla y Audio',
      },
      {
        title: 'Velocidad de Enlace Ethernet y Señal Wi-Fi Nativa',
        description:
          'Detección de degradación del enlace Ethernet (Gigabit reducido a 100 Mbps) y escaneo nativo de radio Wi-Fi (802.11ax/ac, bandas 2.4/5/6 GHz, RSSI dBm y calidad de señal).',
        tag: 'Conectividad',
      },
      {
        title: 'Exportación Completa de Informes de Salud',
        description:
          'Exportación en un clic del estado diagnóstico completo del equipo en formatos Markdown (.md) y JSON siguiendo la filosofía Local-First.',
        tag: 'Exportación',
      },
    ],
    improved: [
      {
        title: 'Salida Oficial de la Fase Beta (v0.5.0 Estable)',
        description:
          'Todos los motores de cálculo, ciclo de vida, Time Travel, puntos de control, recomendaciones de mantenimiento y diagnósticos de hardware están completos y validados al 100 %.',
      },
      {
        title: 'Sistema de Diseño y Microinteracciones Refinadas',
        description:
          'Feedback visual armonizado, avisos diagnósticos reactivos con acciones directas y respeto estricto a los principios "Anti AI-Slop" y "Less, but better".',
      },
    ],
    fixed: [
      {
        title: 'Prevención de Sobrescritura y Doble Penalización Diagnóstica',
        description:
          'Aislamiento completo entre sensores hardware nativos y valores de respaldo, eliminando falsos positivos en el cálculo del Health Score.',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-09-24',
    title: 'PC Care Center (Beta) — Telemetría en Vivo Win32/NVML, Salud y Optimización',
    summary:
      'Un punto de inflexión para PC Tracker: nace PC Care Center con monitorización hardware nativa en tiempo real (CPU, RAM, GPU NVIDIA vía NVML y Discos), motor determinista de salud (Health Score 0-100) y centro de optimización proactiva.',
    wikiArticleId: 'release-v0.4.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Monitorización Hardware Nativa y Telemetría en Vivo',
        description:
          'Instantáneas de alto rendimiento mediante Win32 (carga CPU con GetSystemTimes, memoria física y commit con GlobalMemoryStatusEx, discos) y telemetría dinámica NVIDIA NVML (VRAM, temperaturas, ventiladores y frecuencias).',
        tag: 'Telemetría',
      },
      {
        title: 'Motor Determinista de Salud y Health Score (0-100)',
        description:
          'Evaluación continua y determinista del sistema: telemetría S.M.A.R.T., saturación de RAM, temperaturas frente a la Personal Baseline, desgaste de pasta térmica y filtros, integridad SFC y Secure Boot.',
        tag: 'Salud del PC',
      },
      {
        title: 'Motor de Optimización y Línea Base Personal',
        description:
          'Sugerencias de optimización justificadas con etiquetas de riesgo (TRIM SSD, Cleanmgr, puntos de restauración, reparación SFC, caché de shaders DirectX y plan de alto rendimiento) integradas con tu perfil diario.',
        tag: 'Optimización',
      },
      {
        title: 'Pausa Inteligente y Protección de Recursos',
        description:
          'Arquitectura ligera que suspende el sondeo automáticamente cuando la app está minimizada o en segundo plano para evitar cualquier impacto en juegos.',
        tag: 'Rendimiento',
      },
      {
        title: 'Navegación Unificada de 5 Pestañas en PC Care Center',
        description:
          'Vista modular dividida en Resumen, Monitorización en Vivo, Registro de Mantenimiento, Herramientas de Windows y Registro de Tuning con enlaces profundos.',
        tag: 'Interfaz',
      },
    ],
    improved: [
      {
        title: 'Indicador de Pulso en el Panel ("Cuidado del PC y Salud")',
        description:
          'Indicador dinámico en el panel principal que muestra la salud general del equipo y lleva a la solución con un solo clic.',
        tag: 'Panel',
      },
      {
        title: 'Navegación Profunda desde la Paleta de Comandos (Ctrl+K)',
        description:
          'Comandos directos añadidos para saltar al instante a "Resumen de Cuidado del PC" y "Monitorización en Vivo".',
        tag: 'Productividad',
      },
    ],
    fixed: [
      {
        title: 'Arquitectura Cero Datos Ficticios y Respaldos Limpios',
        description:
          'Eliminación total de valores inventados: los entornos no de escritorio o sin GPU NVIDIA muestran claramente "No disponible" sin simular lecturas.',
        tag: 'Fiabilidad',
      },
      {
        title: 'Integridad de Memoria y Cero Contaminación en IndexedDB',
        description:
          'La telemetría en vivo reside únicamente en un búfer volátil de 30 muestras, manteniendo IndexedDB limpio y veloz como única fuente de verdad.',
        tag: 'Estabilidad',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-09-19',
    title: 'Paleta de Comandos Global (Ctrl+K), Comparación de Equipos y Navegación Profunda',
    summary:
      'Una versión clave para productividad y análisis de hardware: nueva Paleta de Comandos universal, motor de comparación de configuraciones con diferencias de coste y consumo, y base de navegación sincronizada en 3 niveles.',
    wikiArticleId: 'release-v0.3.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Paleta de Comandos Global (Ctrl+K / Cmd+K)',
        description:
          'Interfaz estilo Spotlight accesible desde cualquier pantalla para ejecutar comandos rápidos, abrir subpestañas y buscar componentes reales al instante.',
        tag: 'Productividad',
      },
      {
        title: 'Comparación de Configuraciones (Rig Comparison)',
        description:
          'Comparativa detallada entre el PC Actual, puntos de control congelados o fechas históricas con variación de gasto (€ y %), conteo de piezas y consumo en vatios (W).',
        tag: 'Análisis',
      },
      {
        title: 'Base de Navegación y Acceso Directo a Subpestañas',
        description:
          'Arquitectura reactiva con NavigationTarget tipados, sincronización inmediata de subpestañas incluso en vistas activas y retorno contextual.',
        tag: 'Navegación',
      },
    ],
    improved: [
      {
        title: 'Botón Invertir ⇄ en 1 Clic',
        description:
          'Invierte la referencia de comparación al instante recalculando todos los diferenciales de coste y consumo.',
        tag: 'UX',
      },
      {
        title: 'Accesos Directos a la Comparación',
        description:
          'Botón "Comparar Rig" en la cabecera del equipo actual y "Comparar con el PC Actual" directamente en los banners de puntos de control.',
        tag: 'Interfaz',
      },
    ],
    fixed: [
      {
        title: 'Resiliencia en Configuraciones con Coste Cero',
        description:
          'Prevención total de divisiones por cero y valores NaN cuando una configuración no tiene gastos registrados.',
        tag: 'Fiabilidad',
      },
    ],
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    title: 'Inteligencia de Hardware, Presupuesto Energético y Centro de Ventas',
    summary:
      'Una gran actualización para PC Tracker: llega la estimación completa de consumo TDP, el generador profesional de anuncios de venta y la bóveda local de recibos.',
    wikiArticleId: 'release-v0.2.2',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Presupuesto Energético y Estimación de Consumo TDP',
        description:
          'Cálculo automático del consumo de pico, carga típica y reposo, con validación de la fuente de alimentación (PSU), margen de seguridad y recomendaciones.',
        tag: 'Hardware',
      },
      {
        title: 'Generador Automático de Anuncios de Venta',
        description:
          'Creación en un clic de anuncios optimizados para Subito.it, eBay y Vinted con títulos ajustados al límite de caracteres, tiempo real de uso y super-prompt para IA.',
        tag: 'Marketplace',
      },
      {
        title: 'Gestión de Garantías y Bóveda de Recibos (Receipt Vault)',
        description:
          'Seguimiento del vencimiento de garantías con cuenta atrás legible y almacenamiento local en IndexedDB de tickets, facturas y documentos RMA en PDF o imagen.',
        tag: 'Seguridad',
      },
      {
        title: 'Notificación de Actualizaciones y Notas de Versión',
        description:
          'Indicador luminoso cuando hay una nueva versión en GitHub y ventana automática con el resumen de novedades tras actualizar.',
        tag: 'Sistema',
      },
    ],
    improved: [
      {
        title: 'Auto-Updater con Firma Criptográfica Minisign Ed25519',
        description:
          'Verificación e instalación segura de actualizaciones de escritorio para Windows desde GitHub Releases con reinicio automático.',
      },
      {
        title: 'Navegación Reorganizada en 4 Áreas Principales',
        description:
          'Barra lateral rediseñada con insignias dinámicas para piezas en almacén listas para vender y jerarquía visual de alto contraste.',
      },
      {
        title: 'Rendimiento de Renderizado y Estabilidad en IndexedDB',
        description:
          'Carga de componentes optimizada con índices dedicados y transacciones aisladas para evitar bloqueos de memoria.',
      },
    ],
    fixed: [
      {
        title: 'Corrección del Cálculo de Garantías en Años Bisiestos',
        description:
          'Se corrigió un desajuste temporal en el cálculo exacto de los meses de garantía restantes.',
      },
      {
        title: 'Vista Previa de PDF en la Bóveda de Recibos',
        description:
          'Mayor compatibilidad entre navegadores para visualizar facturas PDF integradas.',
      },
    ],
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    title: 'Viaje en el Tiempo, Motor de Checkpoints y Máquina del Tiempo Histórica',
    summary:
      'Introducción de la máquina del tiempo de hardware para viajar al pasado y reconstruir la composición exacta del PC en cualquier fecha histórica.',
    wikiArticleId: 'release-v0.2.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Reconstrucción Histórica Point-in-Time (Time Travel)',
        description:
          'Permite seleccionar cualquier fecha pasada para ver el estado exacto de tu ordenador en ese día.',
        tag: 'Línea temporal',
      },
      {
        title: 'Checkpoints Inmutables con Instantáneas Congeladas',
        description:
          'Guarda fotografías históricas voluntarias de la configuración con detección transparente de discrepancias.',
        tag: 'Backup',
      },
    ],
    improved: [
      {
        title: 'Motor Financiero Formal de 4 Métricas',
        description:
          'Distinción clara entre Total Comprado Histórico, Recuperado en Ventas, Coste Neto Histórico y Coste de la Configuración Actual.',
      },
    ],
    fixed: [
      {
        title: 'Orden Cronológico de Microeventos en el Mismo Día',
        description:
          'Se corrigió el seguimiento preciso de múltiples montajes y desmontajes registrados en una misma fecha.',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-09-15',
    title: 'Primera Versión de PC Tracker: Cimientos Local-First',
    summary:
      'Primera versión oficial de la aplicación para registrar la vida completa de tu ordenador, sus componentes, gastos y actualizaciones.',
    wikiArticleId: 'release-v0.1.0',
    wikiUrl: 'https://github.com/collabwithglab-rgb/pc-tracker/wiki',
    added: [
      {
        title: 'Arquitectura Event-Driven sobre IndexedDB',
        description:
          'Identidades estables de componentes respaldadas por un historial de eventos (Compra, Montaje, Desmontaje, Venta, Gasto Extra).',
        tag: 'Núcleo',
      },
      {
        title: 'Asistente de Actualizaciones Generacionales',
        description:
          'Transición guiada del componente antiguo al nuevo con cálculo del coste neto de sustitución.',
        tag: 'Hardware',
      },
    ],
    improved: [
      {
        title: 'Diseño Dark Hardware Enthusiast',
        description:
          'Paleta funcional en cian, esmeralda y rubí escrita 100 % en Vanilla CSS con microinteracciones fluidas y sin frameworks pesados.',
      },
    ],
    fixed: [
      {
        title: 'Validación de Copias de Seguridad JSON',
        description:
          'Restauración con vista previa detallada y control de versiones de esquema para impedir sobrescrituras accidentales.',
      },
    ],
  },
];
