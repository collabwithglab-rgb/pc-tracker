import { WikiArticle, WikiCategoryMeta } from '../types/wiki';

export const WIKI_CATEGORIES_ES: WikiCategoryMeta[] = [
  {
    id: 'all',
    label: 'Todos los Temas',
    description: 'Explora toda la base de conocimientos de PC Tracker',
  },
  {
    id: 'releases',
    label: '🚀 Versiones y Registro de Cambios',
    description: 'Notas de la versión, novedades de hardware y guías operativas de cada actualización',
  },
  {
    id: 'getting-started',
    label: 'Primeros Pasos y Configuración',
    description: 'Guía de inicio rápido y cómo añadir tu primer PC',
  },
  {
    id: 'event-lifecycle',
    label: 'Ciclo de Vida y Eventos',
    description: 'La lógica cronológica de línea temporal que impulsa el seguimiento del hardware',
  },
  {
    id: 'finances',
    label: 'Finanzas y Métricas',
    description: 'Explicación formal de costos, recuperación y depreciación',
  },
  {
    id: 'time-travel',
    label: 'Viaje en el Tiempo y Checkpoints',
    description: 'Navegación histórica e hitos congelados de tu configuración',
  },
  {
    id: 'upgrades',
    label: 'Actualizaciones y Reemplazos',
    description: 'Sustituciones de componentes y cálculo del costo generacional',
  },
  {
    id: 'marketplace',
    label: 'Ventas y Anuncios',
    description: 'Inventario en almacenamiento, anuncios de venta y recuperación de capital',
  },
  {
    id: 'maintenance',
    label: 'Cuidado y Salud de Windows',
    description: 'Optimización de caché de shaders, ajuste de DNS y registros térmicos',
  },
  {
    id: 'backup-privacy',
    label: 'Copias de Seguridad y Privacidad Local',
    description: 'Arquitectura 100% local en IndexedDB con exportaciones JSON',
  },
  {
    id: 'glossary',
    label: '📖 Glosario de Hardware',
    description: 'Términos técnicos y acrónimos para entusiastas explicados con claridad',
  },
  {
    id: 'faq',
    label: 'Preguntas Frecuentes (FAQ)',
    description: 'Respuestas rápidas a dudas habituales sobre hardware y software',
  },
];

export const WIKI_ARTICLES_ES: WikiArticle[] = [
  // --- PRIMEROS PASOS Y CONFIGURACIÓN ---
  {
    id: 'first-rig-setup',
    title: 'Primeros Pasos: Cómo configurar tu PC en PC Tracker',
    category: 'getting-started',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Guía rápida para añadir los componentes de tu ordenador y empezar a registrar tu configuración.',
    content: [
      'PC Tracker está diseñado para ofrecerte la máxima flexibilidad: puedes configurar tu equipo actual en menos de dos minutos usando el asistente guiado de Configuración Rápida, o añadir cada componente manualmente mediante el botón "+ Nuevo movimiento".',
      'Durante la configuración inicial, para cada componente introducido (CPU, GPU, RAM, almacenamiento, etc.) se crean automáticamente tanto un evento de compra (PURCHASE) como un evento de instalación (INSTALL) en la ranura correspondiente.',
    ],
    steps: [
      'Usa el asistente de "Configuración rápida" para rellenar en bloque los componentes principales de tu ordenador.',
      'Como alternativa, haz clic en "+ Nuevo movimiento" arriba a la derecha para añadir un componente individual indicando la fecha de compra y el precio.',
      'Revisa la pantalla "Mi PC" para confirmar que todos los componentes aparecen con el estado EN USO.',
      'Descarga una primera copia de seguridad preventiva haciendo clic en el botón "Copia de seguridad JSON" del encabezado.',
    ],
    tips: [
      'No te preocupes si no recuerdas el precio exacto al céntimo o el día concreto: siempre podrás editar o completar los detalles más adelante desde la ficha del componente.',
      'Puedes personalizar el nombre y la descripción de tu PC desde la sección Configuración.',
    ],
    keywords: ['primeros pasos', 'configuración', 'setup', 'inicio rápido', 'nuevo pc', 'montaje', 'crear pc'],
    actionLinks: [
      { label: 'Iniciar Configuración Rápida', actionType: 'quick-setup', iconName: 'Sparkles' },
      { label: 'Abrir Mi PC', targetSection: 'current-rig', iconName: 'Cpu' },
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'event-driven-philosophy',
    title: 'La Filosofía Basada en Eventos: Por qué las listas estáticas están obsoletas',
    category: 'getting-started',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 min',
    summary: 'Descubre por qué PC Tracker se basa en eventos cronológicos en lugar de casillas estáticas.',
    content: [
      'En las hojas de cálculo de inventario tradicionales, cuando vendes una pieza borras una fila o cambias manualmente un desplegable de "Actual" a "Vendido". Eso destruye para siempre el historial de tu equipo e impide saber qué tenías montado hace 6 meses.',
      'En PC Tracker, cada componente de hardware posee una identidad permanente y una secuencia cronológica ordenada de eventos: PURCHASE, INSTALL, UNINSTALL, SALE, EXTRA_EXPENSE, GIFT y DISPOSAL.',
      'El estado actual, los días en servicio y todas las métricas financieras se calculan de forma instantánea y determinista al reproducir el historial de eventos.',
    ],
    tips: [
      'No hace falta "mover" un componente a otra lista: basta con registrar el movimiento correspondiente (por ejemplo, "Desinstalar" o "Venta") y la aplicación actualizará todo automáticamente.',
    ],
    keywords: ['filosofía', 'event-driven', 'eventos', 'línea temporal', 'historial', 'identidad', 'arquitectura'],
    actionLinks: [
      { label: 'Explorar Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Abrir Viaje en el Tiempo', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- CICLO DE VIDA Y EVENTOS ---
  {
    id: 'component-states-explained',
    title: 'Los 5 Estados Dinámicos de un Componente de Hardware',
    category: 'event-lifecycle',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Cómo determina automáticamente el motor de cálculo si una pieza está En uso, En almacenamiento, Vendida, Regalada o Desechada.',
    content: [
      'En función del último evento cronológico registrado, cada componente adopta uno de los siguientes 5 estados:',
      '• EN USO (IN_USE): El último evento es INSTALL. El componente está montado activamente en tu PC actual y suma al Costo de Configuración Actual.',
      '• EN ALMACENAMIENTO (IN_STORAGE): El último evento es UNINSTALL (o únicamente PURCHASE). La pieza sigue físicamente en tu poder (en un cajón o estantería), lista para volver a montarse o ponerse en venta.',
      '• VENDIDO (SOLD): El último evento es SALE. La pieza dejó de pertenecerte y se han registrado los ingresos netos de la venta.',
      '• REGALADO (GIFTED): El último evento es GIFT. El componente fue regalado a un amigo, familiar o donado.',
      '• DESECHADO (DISPOSED): El último evento es DISPOSAL. La pieza estaba averiada u obsoleta y se llevó a reciclaje o se descartó.',
    ],
    tips: [
      'Si desinstalas un componente y vuelves a montarlo tres meses después, PC Tracker contabiliza con precisión únicamente los días reales que pasó dentro de la caja, excluyendo el periodo en almacenamiento.',
    ],
    keywords: ['estados', 'en uso', 'en almacenamiento', 'almacén', 'vendido', 'regalado', 'desechado', 'ciclo de vida'],
    actionLinks: [
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'receipts-and-warranties',
    title: 'Bóveda de Recibos y Seguimiento de Vencimiento de Garantías',
    category: 'event-lifecycle',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Cómo resguardar tickets, facturas y controlar las garantías legales y del fabricante de tu hardware.',
    content: [
      'Para cada componente puedes registrar la fecha de vencimiento de la garantía y adjuntar documentos digitales (fotos de tickets, capturas de pedidos o facturas en PDF/PNG/JPG).',
      'Los recibos se guardan de forma segura directamente dentro de tu base de datos local IndexedDB, garantizando acceso instantáneo sin conexión aunque pierdas los enlaces originales de la tienda.',
      'En la ficha detallada de cada componente verás una barra de progreso de garantía activa con los días restantes y avisos visuales en ámbar/naranja cuando se acerque el vencimiento.',
    ],
    steps: [
      'Abre el Archivo de Componentes y selecciona la pieza deseada.',
      'En la sección "Garantía y Documentos", verifica o establece la fecha de finalización de la garantía.',
      'Arrastra y suelta o selecciona el archivo del ticket o factura: se guardará en tu Bóveda local.',
      'Si necesitas revender la pieza o abrir una solicitud de RMA, podrás consultar y descargar el archivo original con un solo clic.',
    ],
    tips: [
      'Las copias de seguridad JSON incluyen los metadatos de los recibos; para archivos muy pesados, conserva también las copias originales en tu carpeta personal de documentos.',
    ],
    keywords: ['recibo', 'ticket', 'factura', 'garantía', 'rma', 'bóveda', 'documentos', 'vencimiento'],
    actionLinks: [
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- FINANZAS Y MÉTRICAS ---
  {
    id: 'the-four-financial-metrics',
    title: 'Las 4 Métricas Financieras Formales Explicadas',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '3 min',
    summary: 'Cero confusión entre compras brutas, dinero recuperado, costo neto histórico y valor del hardware actual.',
    content: [
      'Para gestionar las finanzas de tu hardware sin ambigüedades, PC Tracker implementa 4 métricas puras y aisladas, cada una con un significado económico distinto:',
      '1. Total Histórico Comprado: La suma de todos los precios de compra y gastos extra (cables mallados, almohadillas térmicas, racores) a lo largo de todo el historial.',
      '2. Total Recuperado de Ventas: Los ingresos netos obtenidos al vender hardware retirado (descontando gastos de envío y comisiones de la plataforma).',
      '3. Costo Neto Histórico: La diferencia entre todo el dinero gastado y todo el dinero recuperado. Representa el gasto real a fondo perdido de tu afición al PC a lo largo de los años.',
      '4. Costo de Configuración Actual: El costo histórico de compra únicamente de los componentes que están instalados actualmente dentro de tu ordenador.',
    ],
    formula: {
      title: 'Ecuaciones del Motor Financiero',
      equation: 'Total Comprado = Σ(Precios de Compra) + Σ(Gastos Extra)\nTotal Recuperado = Σ(Precio de Venta - Envío - Comisiones)\nCosto Neto Histórico = Total Comprado - Total Recuperado\nCosto Configuración Actual = Σ(Precio de Compra de componentes IN_USE)',
      explanation: 'Todos los cálculos están aislados en src/domain/financialEngine.ts y garantizan una coherencia matemática exacta.',
    },
    tips: [
      'Los gastos extra (por ejemplo, envíos de devolución, pasta térmica o cables modulares) incrementan el Total Comprado y el Costo Neto, ofreciéndote un balance 100% honesto.',
    ],
    keywords: ['finanzas', 'métricas', 'total comprado', 'total recuperado', 'costo neto', 'coste neto', 'costo actual', 'fórmulas', 'dinero'],
    actionLinks: [
      { label: 'Abrir Estadísticas y Finanzas', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Abrir Panel Principal', targetSection: 'dashboard', iconName: 'Cpu' },
    ],
  },
  {
    id: 'daily-cost-and-retention',
    title: 'Costo por Día (€/día) y Depreciación Real del Hardware',
    category: 'finances',
    badge: 'FINANZE',
    readTime: '2 min',
    summary: 'Descubre cuánto te ha costado realmente usar cada componente cada día.',
    content: [
      'Los entusiastas a menudo se preguntan si un componente caro mereció de verdad su precio. El Costo por Día mide el retorno real de tu inversión en hardware.',
      'Si compraste una tarjeta gráfica por 800 €, la usaste durante 730 días (2 años) y la vendiste por 400 € netos, su costo neto real fue de 400 € en total, ¡lo que equivale a solo 0,55 € al día!',
    ],
    formula: {
      title: 'Fórmula del Costo por Día',
      equation: 'Costo por Día = (Costo de Compra - Ingresos Netos de Venta) / Días Activos en Servicio',
      explanation: 'Los días en servicio contabilizan estrictamente el tiempo que el componente estuvo realmente montado en el equipo.',
    },
    tips: [
      'Puedes ordenar el Archivo de Componentes por costo diario para descubrir qué pieza te ha ofrecido la mejor relación longevidad-precio de toda tu historia.',
    ],
    keywords: ['costo diario', 'coste diario', 'días de uso', 'depreciación', 'amortización', 'valor en el tiempo', 'retención'],
    actionLinks: [
      { label: 'Ver Estadísticas de Uso', targetSection: 'stats', iconName: 'BarChart3' },
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
    ],
  },

  // --- VIAJE EN EL TIEMPO Y CHECKPOINTS ---
  {
    id: 'time-travel-slider',
    title: 'Viaje en el Tiempo: Reconstruye tu PC en Cualquier Fecha Pasada',
    category: 'time-travel',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Usa el deslizador temporal para ver qué componentes formaban tu ordenador en cualquier día concreto.',
    content: [
      'El Viaje en el Tiempo es una de las funciones estrella de PC Tracker: impulsada por historyEngine, la aplicación reconstruye tu ordenador en cualquier fecha pasada T.',
      'El motor reúne todos los eventos registrados en la fecha T o anteriores: si el último evento de un componente en esa fecha era INSTALL, estaba montado dentro del equipo; si era UNINSTALL, estaba en almacenamiento; si era anterior a su compra o posterior a su venta, no formaba parte de tu PC.',
    ],
    steps: [
      'Accede a la sección "Viaje en el Tiempo" desde la barra lateral.',
      'Arrastra el deslizador temporal hasta la fecha que desees (o haz clic en un hito de la línea temporal).',
      'Inspecciona la configuración del ordenador reconstruida de manera determinista para ese día.',
      'Comprueba el costo total del montaje y las especificaciones de los componentes en aquel momento histórico.',
    ],
    tips: [
      'Si corriges retroactivamente una fecha de instalación antigua, el Viaje en el Tiempo se ajusta automáticamente para reflejar el cambio.',
    ],
    keywords: ['viaje en el tiempo', 'time travel', 'pasado', 'reconstrucción', 'fecha histórica', 'línea temporal', 'pc anterior'],
    actionLinks: [
      { label: 'Abrir Viaje en el Tiempo', targetSection: 'time-travel', iconName: 'History' },
    ],
  },
  {
    id: 'checkpoints-immutability',
    title: 'Checkpoints Históricos frente al Viaje en el Tiempo Dinámico',
    category: 'time-travel',
    badge: 'CONCETTO CHIAVE',
    readTime: '3 min',
    summary: 'Por qué los Checkpoints son instantáneas congeladas y cómo funcionan las discrepancias informativas.',
    content: [
      'Entender la diferencia conceptual entre el Viaje en el Tiempo y los Checkpoints es fundamental:',
      '• Viaje en el Tiempo (Dinámico): Un cálculo en vivo. Si modificas eventos históricos, el Viaje en el Tiempo se adapta a la nueva realidad.',
      '• Checkpoint (Instantánea Inmutable): Una fotografía explícita guardada en un momento concreto (por ejemplo, "PC de principios de 2024"). Contiene una instantánea congelada de los componentes y un anchorEventId único.',
      '¿Qué ocurre si más adelante se editan o eliminan eventos pasados? Según las reglas de diseño de PC Tracker, un Checkpoint NUNCA se modifica ni se sobrescribe en silencio. En su lugar, el sistema muestra una insignia de "Discrepancia informativa" para ofrecer transparencia total, avisándote de que el historial de eventos actual difiere de la instantánea congelada.',
    ],
    tips: [
      'Crea un Checkpoint cada vez que completes un hito importante de tu montaje o una gran actualización para conservar una marca permanente de la evolución de tu equipo.',
    ],
    keywords: ['checkpoint', 'punto de control', 'instantánea', 'snapshot', 'discrepancia', 'inmutable', 'anchorEventId', 'memoria histórica'],
    actionLinks: [
      { label: 'Gestionar Checkpoints en Viaje en el Tiempo', targetSection: 'time-travel', iconName: 'History' },
    ],
  },

  // --- ACTUALIZACIONES Y REEMPLAZOS ---
  {
    id: 'upgrade-wizard-guide',
    title: 'Cómo Registrar Cambios de Hardware con el Asistente de Actualización',
    category: 'upgrades',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Procedimiento guiado para sustituir un componente (p. ej., de RTX 3080 a RTX 4090) en un solo paso atómico.',
    content: [
      'Al sustituir hardware, registrar manualmente la compra, desinstalar la pieza antigua e instalar la nueva requiere varios pasos. El Asistente de Actualización lo automatiza todo de una sola vez.',
      'En una única operación:',
      '1. Desinstala el componente saliente y lo pasa a almacenamiento.',
      '2. Registra los datos de compra y metadatos del componente entrante.',
      '3. Instala la nueva pieza en la ranura correspondiente de tu equipo.',
      '4. Crea un vínculo formal de actualización generacional con el desembolso neto calculado.',
    ],
    steps: [
      'Ve a "Historial de Actualizaciones" y haz clic en "+ Nueva Actualización" (o abre la ficha de cualquier componente en uso y pulsa "Reemplazar / Actualizar").',
      'Selecciona el componente saliente que vas a retirar.',
      'Introduce el modelo, marca, precio y fecha de compra de la nueva pieza.',
      'Confirma: el componente anterior pasará a almacenamiento y el nuevo aparecerá de inmediato en tu equipo activo.',
    ],
    tips: [
      'Si planeas vender la pieza antigua enseguida, la encontrarás lista en "Ventas y Anuncios" para generar publicaciones de segunda mano.',
    ],
    keywords: ['actualización', 'upgrade', 'reemplazo', 'sustitución', 'asistente', 'wizard', 'nuevo componente', 'rtx', 'generación'],
    actionLinks: [
      { label: 'Abrir Historial de Actualizaciones', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'upgrade-net-cost',
    title: 'Fórmula del Costo Neto de Actualización',
    category: 'upgrades',
    badge: 'FINANZE',
    readTime: '2 min',
    summary: 'Cómo calcular con exactitud el gasto neto de tus saltos generacionales de hardware.',
    content: [
      'Si compras una tarjeta gráfica nueva por 1.200 € y vendes tu tarjeta anterior por 600 € netos, tu actualización no te costó 1.200 €, sino exactamente la diferencia de 600 €.',
      'PC Tracker calcula el Costo Neto de Actualización comparando el precio de compra del componente nuevo con los ingresos netos obtenidos al vender su predecesor.',
    ],
    formula: {
      title: 'Fórmula del Costo Neto de Actualización',
      equation: 'Costo Neto de Actualización = Costo de Compra de la Pieza Nueva - Ingresos Netos de Venta de la Pieza Antigua',
      explanation: 'Si el predecesor aún no se ha vendido (sigue en almacenamiento), el costo refleja temporalmente el desembolso de compra de la pieza nueva.',
    },
    tips: [
      'En la sección "Historial de Actualizaciones" puedes repasar todos los saltos generacionales realizados a lo largo de los años y el desembolso neto total.',
    ],
    keywords: ['costo neto de actualización', 'coste neto upgrade', 'costo actualización', 'diferencial', 'salto generacional', 'cálculo'],
    actionLinks: [
      { label: 'Ver Historial de Actualizaciones', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },

  // --- VENTAS Y ANUNCIOS ---
  {
    id: 'listing-generator-guide',
    title: 'Generador de Anuncios con AI Prompt Builder para Subito, eBay y Vinted',
    category: 'marketplace',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Genera anuncios claros y efectivos adaptados a mercados de compraventa de hardware online.',
    content: [
      'Cuando tienes hardware guardado en almacenamiento, ponerlo a la venta resulta rápido y sencillo gracias al Generador de Anuncios integrado.',
      'Selecciona la plataforma de destino (Subito.it, eBay, Vinted, Facebook Marketplace), especifica el estado (Como nuevo, Excelente, Con caja, Con garantía) y obtén una descripción bien estructurada lista para copiar.',
      'Además, el AI Prompt Builder te permite copiar un prompt avanzado para pegarlo en ChatGPT o Claude y generar resúmenes personalizados con especificaciones técnicas.',
    ],
    steps: [
      'Accede a "Ventas y Anuncios" desde la barra lateral.',
      'Selecciona la pieza en almacenamiento que quieras vender y haz clic en "Generar anuncio".',
      'Configura la plataforma, el estado, el precio solicitado y los accesorios incluidos.',
      'Haz clic en "Copiar texto del anuncio" y pégalo directamente en tu plataforma de venta elegida.',
    ],
    tips: [
      'Los anuncios que indican la fecha exacta de compra y los meses de garantía restantes se venden de media un 40% más rápido.',
    ],
    keywords: ['guía', 'mercado', 'marketplace', 'ventas', 'anuncios', 'subito', 'ebay', 'vinted', 'prompt builder', 'descripción'],
    actionLinks: [
      { label: 'Abrir Ventas y Anuncios', targetSection: 'marketplace', iconName: 'Tag' },
    ],
  },
  {
    id: 'fees-and-shipping',
    title: 'Cálculo de Venta Neta con Comisiones de Plataforma y Envío',
    category: 'marketplace',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Registra tus ventas teniendo en cuenta comisiones y gastos de envío para mantener un libro financiero impecable.',
    content: [
      'Al vender hardware por internet, el importe total que paga el comprador rara vez coincide con el dinero que realmente acaba en tu cartera:',
      '• Comisiones de la plataforma (p. ej., protección al comprador, tasas de pago o comisión por venta).',
      '• Gastos de embalaje y envío asumidos por el vendedor.',
      'Al registrar una venta en PC Tracker, puedes introducir las deducciones de envío y comisiones por separado. La aplicación calcula los Ingresos Netos y actualiza automáticamente el Total Recuperado.',
    ],
    formula: {
      title: 'Fórmula de Ingresos Netos de Venta',
      equation: 'Ingresos Netos de Venta = Precio Bruto de Venta - Envío Pagado por el Vendedor - Comisiones de Plataforma',
      explanation: 'El Total Recuperado de Ventas suma exclusivamente el dinero neto real recibido.',
    },
    tips: [
      'Si vendes en mano en efectivo a nivel local, deja simplemente los campos de envío y comisiones en 0 €.',
    ],
    keywords: ['comisiones', 'envío', 'ingresos netos', 'venta neta', 'tasas de plataforma', 'gastos de envío'],
    actionLinks: [
      { label: 'Abrir Ventas y Anuncios', targetSection: 'marketplace', iconName: 'Tag' },
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },

  // --- MANTENIMIENTO DE WINDOWS ---
  {
    id: 'windows-tools-explained',
    title: 'Herramientas Nativas de Windows: Caché de Shaders, DNS y Drivers Gráficos',
    category: 'maintenance',
    badge: 'WINDOWS',
    readTime: '3 min',
    summary: 'Qué hacen las rutinas nativas de mantenimiento de PC Tracker para mantener Windows rápido y fluido.',
    content: [
      'El centro de "Cuidado y Salud del PC" ofrece comandos nativos seguros para optimizar el rendimiento de Windows:',
      '• Limpieza de Caché de Shaders de DirectX: Elimina la carpeta D3DSCache en AppData. Resuelve tirones (micro-stutter) y fallos visuales tras actualizar drivers.',
      '• Limpieza de Caché de Shaders de Nvidia / AMD: Limpia las cachés de los controladores gráficos (NV_Cache y DxCache). Muy útil si los juegos se cierran al arrancar tras cambiar de GPU.',
      '• Vaciado de Caché DNS: Ejecuta `ipconfig /flushdns` para solucionar cortes intermitentes de conexión y borrar registros de red obsoletos.',
      '• Limpieza de Carpetas Temporales: Limpia los directorios temporales del usuario para liberar espacio en disco y eliminar restos de instaladores.',
      '• Atajo de Reinicio del Driver Gráfico: Te recuerda el atajo nativo `Win + Ctrl + Shift + B`, que reinicia el subsistema gráfico de Windows en 1 segundo si la pantalla se congela.',
    ],
    tips: [
      'Todos los scripts de limpieza son 100% seguros: actúan únicamente sobre archivos de caché regenerables y nunca tocan archivos personales, partidas guardadas ni configuraciones.',
    ],
    keywords: ['mantenimiento', 'windows', 'caché de shaders', 'shader cache', 'directx', 'nvidia', 'amd', 'dns', 'driver gráfico', 'temporales'],
    actionLinks: [
      { label: 'Abrir Centro de Cuidado del PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'thermal-maintenance-schedule',
    title: 'Registros Térmicos, Cambio de Pasta Térmica y Limpieza de Polvo',
    category: 'maintenance',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Programa limpiezas periódicas para mantener temperaturas bajas y un funcionamiento silencioso.',
    content: [
      'La acumulación de polvo en los radiadores y la pasta térmica reseca son las principales causas de thermal throttling y ruido excesivo en los ventiladores.',
      'En el Centro de Cuidado del PC puedes:',
      '1. Registrar limpiezas de filtros antipolvo (recomendado cada 3-6 meses).',
      '2. Llevar el control de las fechas de cambio de pasta térmica de CPU y GPU (recomendado cada 18-24 meses usando pasta de alta calidad).',
      '3. Anotar configuraciones estables de undervolting y temperaturas de benchmarks en el Diario de Ajuste (Tuning).',
    ],
    tips: [
      'Anota las temperaturas base justo después de aplicar pasta térmica nueva: te servirá como referencia para detectar si el rendimiento térmico se degrada con el tiempo.',
    ],
    keywords: ['pasta térmica', 'polvo', 'temperaturas', 'repaste', 'limpieza', 'filtros', 'undervolt', 'tuning'],
    actionLinks: [
      { label: 'Abrir Diario de Mantenimiento', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- COPIAS DE SEGURIDAD Y PRIVACIDAD ---
  {
    id: 'local-first-and-privacy',
    title: '100% Local en IndexedDB: Privacidad Total y Cero Nube',
    category: 'backup-privacy',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Tus datos viven exclusivamente en tu ordenador. Sin cuentas, sin servidores remotos y sin rastreo.',
    content: [
      'PC Tracker está construido bajo el paradigma Local-First:',
      '• Todos los componentes, eventos, gastos y recibos residen en el motor de persistencia IndexedDB dentro de tu navegador o entorno webview local.',
      '• No existen servidores en la nube, bases de datos remotas ni sistemas de inicio de sesión. Nadie más puede ver tu hardware, tus precios ni tu historial de actualizaciones.',
      '• La aplicación funciona completamente sin conexión: puedes abrirla y usarla sin acceso a internet.',
    ],
    tips: [
      'Al no haber un servidor en la nube sincronizando tus datos en segundo plano, la responsabilidad de las copias de seguridad está en tus manos. ¡Exporta un backup JSON con regularidad para total tranquilidad!',
    ],
    keywords: ['privacidad', 'local', 'local-first', 'indexeddb', 'sin conexión', 'offline', 'sin nube', 'seguridad'],
    actionLinks: [
      { label: 'Ir a Configuración', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'backup-restore-safeguards',
    title: 'Copias de Seguridad JSON Versionadas y Validación Previa a la Importación',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '2 min',
    summary: 'Cómo exportar y restaurar tu base de datos de forma segura con validación automática de esquema.',
    content: [
      'Las copias de seguridad de PC Tracker se guardan en formato JSON estándar legible con cabecera de versión de esquema (`schemaVersion: 1`).',
      'Antes de restaurar cualquier archivo de copia de seguridad, el sistema ejecuta una auditoría estructural automática: verifica la integridad de los ID, valida las relaciones entre eventos y muestra una vista previa detallada de los componentes y movimientos.',
      'Si un archivo está dañado o no es válido, la importación se bloquea para proteger tu base de datos local existente.',
    ],
    steps: [
      'Para descargar una copia instantánea, haz clic en "Copia de seguridad JSON" en el encabezado superior.',
      'El archivo se guarda con la fecha del día (por ejemplo, `pc-tracker-backup-2026-10-02.json`).',
      'Para restaurarlo en otro equipo o tras reinstalar Windows, haz clic en "Importar JSON" en el encabezado o en Configuración.',
      'Revisa la vista previa antes de importar y confirma para restaurar tus datos.',
    ],
    tips: [
      'Guarda copias periódicas de tu archivo JSON de respaldo en una memoria USB o en un almacenamiento local seguro.',
    ],
    keywords: ['copia de seguridad', 'backup', 'restaurar', 'importar', 'exportar', 'json', 'validación', 'seguridad de datos'],
    actionLinks: [
      { label: 'Abrir Configuración y Copias de Seguridad', targetSection: 'settings', iconName: 'Settings' },
    ],
  },
  {
    id: 'ai-hub-and-mcp-bridge',
    title: 'Ecosistema IA y Live MCP Bridge (Antigravity, Claude Code, Codex)',
    category: 'backup-privacy',
    badge: 'TUTORIAL',
    readTime: '3 min',
    summary: 'Cómo usar "Pregunta a tu IA", el AI Workspace local y el Bridge MCP en Vivo bajo estricta seguridad Human-in-the-Loop.',
    content: [
      'PC Tracker ofrece 3 modos progresivos para colaborar con ChatGPT, Gemini, Claude y agentes de código locales sin claves API ni nube obligatoria:',
      '• Fase 1 — Pregunta a tu IA: genera un prompt contextual con estado compacto y escaneo de hardware, luego pega la respuesta para revisar la Vista Previa Diff (AiChangeSet v1) antes de guardar en IndexedDB.',
      '• Fase 2 — AI Workspace Local: sincroniza AGENTS.md, CLAUDE.md, JSON Schema, context/*.json e inbox/ en una carpeta autorizada para archivos *.pctracker-patch.json.',
      '• Fase 3 — Live MCP Bridge (pc-tracker.exe --mcp-server): conecta Antigravity, Claude Code o Codex directamente por Named Pipe local de Windows por usuario (CERO puertos TCP). Las 5 herramientas Tier 1 son de solo lectura, mientras que propose_changeset (Tier 2) y propose_windows_action (Tier 3) siempre exigen confirmación explícita en PC Tracker.',
    ],
    steps: [
      'Abre Asistente IA y Agentes desde la barra lateral (o Ctrl+K → Asistente IA) y entra en la pestaña "Live MCP".',
      'Verifica que el servidor Named Pipe esté activo y copia el fragmento 1-click para Antigravity, Claude Code o Codex.',
      'Cuando el agente proponga un parche o acción de Windows, revisa siempre la Vista Previa Diff o la cola de confirmación antes de aplicar.',
    ],
    tips: [
      'Los recibos del Vault y los Puntos de Control históricos nunca se modifican mediante parches de IA. Puedes desactivar el Bridge MCP cuando quieras en Configuración o en la pestaña Live MCP.',
    ],
    keywords: ['ia', 'mcp', 'bridge', 'named pipe', 'antigravity', 'claude code', 'codex', 'aichangeset', 'human in the loop'],
    actionLinks: [
      { label: 'Abrir Configuración y Bridge', targetSection: 'settings', iconName: 'Settings' },
      { label: 'Abrir Cuidado del PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },

  // --- PREGUNTAS FRECUENTES (FAQ) ---
  {
    id: 'faq-ram-kit',
    title: '¿Cómo debo registrar un kit de RAM con varios módulos (2 o 4 sticks)?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: '¿Es mejor añadir un kit de memoria como un único elemento o registrar cada módulo por separado?',
    content: [
      'La práctica recomendada es registrar el kit como un único componente (p. ej., "Corsair Vengeance DDR5 32GB (2x16GB) 6000MHz CL30"), con el precio total pagado.',
      'Esto simplifica el seguimiento de la garantía y la factura, ya que los kits de RAM se venden, cubren en garantía y sustituyen como conjuntos emparejados.',
      'Si compraste módulos individuales en momentos distintos o en tiendas diferentes, regístralos como componentes separados para controlar cada ranura de instalación (p. ej., "Slot DDR5 A2" y "Slot DDR5 B2").',
    ],
    tips: [
      'En el campo Notas del componente puedes apuntar las latencias primarias (tCL, tRCD, tRP, tRAS) y el voltaje de funcionamiento.',
    ],
    keywords: ['ram', 'kit ram', 'dual channel', 'módulos', 'sticks', 'memoria', 'ddr4', 'ddr5', 'faq'],
    actionLinks: [
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-used-and-free',
    title: '¿Puedo registrar componentes de segunda mano o hardware regalado a 0 €?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Cómo gestionar piezas usadas, regalos o hardware reutilizado de ordenadores antiguos.',
    content: [
      '¡Por supuesto! PC Tracker admite de forma nativa cualquier vía de adquisición:',
      '• Componentes Usados: En el evento de compra, selecciona el estado "Usado" e introduce el precio pagado al vendedor.',
      '• Hardware Regalado o Gratuito: Puedes establecer el precio de compra en 0,00 €. La pieza se integrará en tu montaje sin inflar el Total Histórico Comprado.',
      '• Hardware Donado o Cedido: Si más adelante regalas una pieza a un amigo, utiliza el movimiento "Regalo (GIFT)" para dejar constancia del destinatario.',
    ],
    tips: [
      'Incluso en piezas de segunda mano puedes indicar la fecha de compra original en tienda (si el vendedor te entrega la factura) para controlar la garantía restante del fabricante.',
    ],
    keywords: ['usado', 'segunda mano', 'regalo', 'cero euros', 'gratis', 'condición', 'estado', 'faq'],
    actionLinks: [
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'faq-wrong-dates',
    title: '¿Qué hago si introduje una fecha o un precio incorrectos en el pasado?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Cómo corregir o eliminar eventos pasados con seguridad sin romper la integridad de la base de datos.',
    content: [
      'No te preocupes: ¡puedes corregir cualquier dato en cualquier momento!',
      '1. Abre el "Archivo de Componentes" y haz clic en el componente afectado.',
      '2. Desplázate hacia abajo hasta la línea temporal vertical de eventos.',
      '3. Haz clic en el evento que quieras ajustar para modificar la fecha, el precio, la ranura o las notas (o elimínalo si lo añadiste por error).',
      'Los motores de ciclo de vida y finanzas recalcularán al instante el estado del componente, los días de uso y todas las métricas globales.',
    ],
    tips: [
      'Gracias a la arquitectura basada en eventos, las correcciones retroactivas se propagan de forma limpia y determinista por toda la aplicación.',
    ],
    keywords: ['error', 'equivocación', 'corregir', 'editar evento', 'eliminar', 'fecha incorrecta', 'precio incorrecto', 'faq'],
    actionLinks: [
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'faq-offline-use',
    title: '¿Funciona PC Tracker completamente sin conexión a internet?',
    category: 'faq',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Compatibilidad sin conexión e independencia de la red.',
    content: [
      '¡Sí, al 100%! PC Tracker es un software totalmente local. Todos los recursos de la interfaz, los motores de cálculo y la base de datos IndexedDB se ejecutan en tu ordenador.',
      'No se requiere conexión a internet para consultar, crear, editar, buscar, guardar checkpoints ni ejecutar las rutinas de mantenimiento de Windows.',
      'La única función opcional que accede a la red es la comprobación de actualizaciones (cuando está activada).',
    ],
    tips: [
      'Puedes usar PC Tracker en un portátil de viaje o en un banco de pruebas aislado sin perder ninguna funcionalidad.',
    ],
    keywords: ['offline', 'sin conexión', 'internet', 'conexión', 'red', 'autónomo', 'faq'],
    actionLinks: [
      { label: 'Abrir Configuración', targetSection: 'settings', iconName: 'Settings' },
    ],
  },

  // --- GLOSARIO DE HARDWARE ---
  {
    id: 'glossary-tdp-tgp',
    title: 'TDP frente a TGP: Consumo Eléctrico y Disipación Térmica',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Qué significan Thermal Design Power en las CPU y Total Graphics Power en las GPU.',
    content: [
      'TDP (Thermal Design Power) indica el calor máximo en vatios que el sistema de refrigeración de una CPU debe ser capaz de disipar bajo cargas intensas.',
      'TGP (Total Graphics Power) mide el consumo eléctrico total de toda la tarjeta gráfica: silicio de la GPU, chips de VRAM, fases VRM, ventiladores e iluminación RGB.',
    ],
    tips: [
      'Al dimensionar tu fuente de alimentación (PSU) o el disipador de la CPU, comprueba siempre el consumo máximo en modo boost (Package Power o Power Limit), no solo el TDP base.',
    ],
    keywords: ['tdp', 'tgp', 'consumo', 'vatios', 'watt', 'calor', 'refrigeración', 'psu', 'glosario'],
    actionLinks: [
      { label: 'Abrir Mi PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-undervolt',
    title: 'Undervolting: Reducir Temperaturas y Consumo sin Perder Rendimiento',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'La técnica de optimización de curva voltaje/frecuencia favorita de los entusiastas.',
    content: [
      'El undervolting consiste en reducir el voltaje de funcionamiento (Vcore en CPU, VGPU en GPU) manteniendo intactas las frecuencias de serie o de boost.',
      'Como la disipación de potencia escala de forma cuadrática con el voltaje, una pequeña rebaja de 50-100 mV puede reducir las temperaturas entre 5 y 10 °C, evitar el thermal throttling y disminuir drásticamente el ruido de los ventiladores.',
    ],
    tips: [
      'Verifica siempre la estabilidad mediante pruebas de estrés y benchmarks, y registra tus ajustes probados en el Diario de Ajuste (Tuning).',
    ],
    keywords: ['undervolt', 'undervolting', 'voltaje', 'vcore', 'temperaturas', 'acústica', 'eficiencia', 'curva', 'glosario'],
    actionLinks: [
      { label: 'Abrir Centro de Cuidado del PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-thermal-throttling',
    title: 'Thermal Throttling: Mecanismo de Autoprotección del Hardware',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Cómo y por qué los procesadores y tarjetas gráficas reducen frecuencias al superar sus límites térmicos.',
    content: [
      'Cuando el silicio alcanza su temperatura máxima de unión (TjMax, normalmente entre 90 °C y 105 °C), los sensores internos ordenan una caída inmediata de la frecuencia de reloj y del voltaje para evitar daños irreversibles.',
      'Este fenómeno, conocido como "thermal throttling", se manifiesta en forma de tirones (stutter) en juegos y tiempos más largos en renderizado.',
    ],
    tips: [
      'Si tu PC sufre thermal throttling, revisa si hay polvo en los radiadores y valora renovar la pasta térmica desde el Centro de Cuidado del PC.',
    ],
    keywords: ['thermal throttling', 'throttling', 'temperaturas altas', 'sobrecalentamiento', 'stutter', 'tjmax', 'glosario'],
    actionLinks: [
      { label: 'Abrir Centro de Cuidado del PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-coil-whine',
    title: 'Coil Whine: Origen del Zumbido Eléctrico y Cómo Mitigarlo',
    category: 'glossary',
    badge: 'FAQ',
    readTime: '1 min',
    summary: 'Qué provoca el zumbido eléctrico en las GPU a altas tasas de fotogramas y cómo atenuarlo.',
    content: [
      'El coil whine es una vibración acústica de alta frecuencia producida por las bobinas inductoras en los circuitos VRM de la GPU o dentro de la fuente de alimentación cuando circulan corrientes elevadas por ellas.',
      'Es un fenómeno físico completamente normal e inofensivo que no tiene ningún impacto en la vida útil ni en el rendimiento del componente.',
    ],
    tips: [
      'Activar G-Sync/FreeSync o limitar la tasa máxima de fotogramas (por ejemplo, a 144 o 165 FPS) reduce drásticamente la carga de corriente en las bobinas, mitigando o eliminando el zumbido.',
    ],
    keywords: ['coil whine', 'zumbido', 'bobinas', 'inductores', 'vrm', 'gpu', 'ruido eléctrico', 'glosario'],
    actionLinks: [
      { label: 'Abrir Centro de Cuidado del PC', targetSection: 'maintenance', iconName: 'Wrench' },
    ],
  },
  {
    id: 'glossary-xmp-expo',
    title: 'XMP frente a EXPO: Perfiles de Overclocking de Memoria',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'La diferencia entre Intel Extreme Memory Profiles y AMD Extended Profiles for Overclocking.',
    content: [
      'De fábrica, los kits de memoria arrancan a frecuencias base JEDEC conservadoras (p. ej., 4800 MHz en DDR5). Para alcanzar la velocidad anunciada (p. ej., 6000 MHz), es necesario activar el perfil de memoria en la BIOS.',
      '• XMP: Estándar de perfiles de Intel diseñado para plataformas Core.',
      '• EXPO: Estándar libre de regalías de AMD diseñado para plataformas AM5 / Ryzen, con subtimings ajustados específicamente para la arquitectura Zen.',
    ],
    tips: [
      'Las placas base modernas permiten cargar sin problemas kits XMP en equipos AMD Ryzen y kits EXPO en sistemas Intel.',
    ],
    keywords: ['xmp', 'expo', 'overclock memoria', 'velocidad ram', 'bios', 'perfil memoria', 'jedec', 'glosario'],
    actionLinks: [
      { label: 'Abrir Mi PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-cas-latency',
    title: 'Latencia CAS (CL) y Timings de Memoria',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Cómo interpretar valores como CL30, CL36 o CL40 y calcular la latencia real en nanosegundos.',
    content: [
      'La latencia CAS (CL) indica el número de ciclos de reloj que tarda la memoria RAM en entregar datos al procesador tras recibir una orden de lectura.',
      'A igual frecuencia de funcionamiento (p. ej., 6000 MHz), un CL más bajo (p. ej., CL30 frente a CL36) se traduce en una menor latencia real de respuesta.',
    ],
    formula: {
      title: 'Fórmula de Latencia Real de Memoria (en Nanosegundos)',
      equation: 'Latencia Real (ns) = (CL * 2000) / Frecuencia Nominal en MHz\nEjemplo DDR5-6000 CL30: (30 * 2000) / 6000 = 10.00 ns\nEjemplo DDR5-6000 CL36: (36 * 2000) / 6000 = 12.00 ns',
      explanation: 'Una frecuencia ligeramente menor con timings CL ajustados puede ofrecer mejor latencia de acceso que kits de muchos MHz con timings relajados.',
    },
    tips: [
      'Para procesadores AMD Ryzen 7000 y 9000, DDR5-6000 CL30 representa el punto óptimo por equilibrio de subtimings y relación 1:1 del controlador de memoria.',
    ],
    keywords: ['latencia cas', 'cas latency', 'cl', 'timings', 'cl30', 'cl36', 'latencia ram', 'nanosegundos', 'glosario'],
    actionLinks: [
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-bottleneck',
    title: 'Cuellos de Botella en Hardware: Equilibrio entre CPU y GPU',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'Cómo identificar qué componente está limitando el rendimiento máximo de tu sistema.',
    content: [
      'Un cuello de botella (bottleneck) ocurre cuando el rendimiento general del sistema queda limitado por el componente más lento de la cadena, dejando a los demás infrautilizados.',
      '• Cuello de botella de CPU: Suele aparecer a bajas resoluciones (1080p) en juegos competitivos a muchos FPS. La GPU se queda al 60-70% de uso porque el procesador no logra preparar fotogramas lo bastante rápido.',
      '• Cuello de botella de GPU: Se produce a resoluciones altas (1440p / 4K) o con Ray Tracing activado. La tarjeta gráfica trabaja al 99-100% mientras la CPU permanece holgada.',
    ],
    tips: [
      'Todo PC gaming tiene un factor limitante: el escenario ideal es una GPU funcionando en torno al 99% a la resolución nativa de tu monitor.',
    ],
    keywords: ['cuello de botella', 'bottleneck', 'límite cpu', 'límite gpu', 'equilibrio', 'framerate', 'glosario'],
    actionLinks: [
      { label: 'Ver Historial de Actualizaciones', targetSection: 'upgrades', iconName: 'ArrowUpRight' },
    ],
  },
  {
    id: 'glossary-rma',
    title: 'RMA (Autorización de Devolución de Mercancía): Garantías y Devoluciones',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '1 min',
    summary: 'Qué es un RMA y cómo funcionan las sustituciones oficiales a través del fabricante.',
    content: [
      'Un RMA es el código de autorización único que facilitan los fabricantes de hardware (p. ej., Corsair, Seasonic, ASUS, MSI) para permitir el envío de un componente defectuoso para su reparación o sustitución.',
      'Muchas marcas ofrecen garantías ampliadas de 3 a 10 años (especialmente en kits de RAM, refrigeraciones líquidas y fuentes de alimentación) que siguen vigentes incluso después de vencer la garantía de la tienda.',
    ],
    tips: [
      'Guarda siempre tus facturas de compra en la Bóveda de Recibos de PC Tracker: podrás iniciar un RMA con tu justificante de compra en un solo clic.',
    ],
    keywords: ['rma', 'garantía', 'devolución', 'reparación', 'sustitución', 'fabricante', 'soporte', 'glosario'],
    actionLinks: [
      { label: 'Abrir Archivo de Componentes', targetSection: 'archive', iconName: 'Archive' },
    ],
  },
  {
    id: 'glossary-pcie-gen',
    title: 'PCI Express: Diferencias entre PCIe 4.0 y PCIe 5.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Duplicación del ancho de banda por línea y compatibilidad en GPU y SSD NVMe modernos.',
    content: [
      'Cada generación de PCI Express duplica el rendimiento teórico por línea (lane):',
      '• PCIe 4.0: ~2 GB/s por línea (~32 GB/s en ranura x16). Ideal para las tarjetas gráficas gaming actuales y SSD de hasta 7.500 MB/s.',
      '• PCIe 5.0: ~4 GB/s por línea (~64 GB/s en ranura x16). Permite que los SSD NVMe de nueva generación superen los 14.000 MB/s en lectura secuencial.',
      'Las ranuras PCIe son totalmente retrocompatibles y compatibles hacia delante: una tarjeta PCIe 4.0 funciona en una ranura PCIe 5.0 y viceversa sin ningún problema.',
    ],
    tips: [
      'En los juegos actuales, la diferencia real de rendimiento entre PCIe 4.0 x16 y PCIe 5.0 x16 para GPU es inferior al 1%. ¡No necesitas cambiar de placa base solo por el PCIe 5.0 de la gráfica!',
    ],
    keywords: ['pcie', 'pci express', 'pcie 4.0', 'pcie 5.0', 'ancho de banda', 'líneas', 'lanes', 'nvme gen5', 'glosario'],
    actionLinks: [
      { label: 'Abrir Mi PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
  {
    id: 'glossary-dual-channel',
    title: 'Dual Channel: Por qué Dos Módulos de Memoria Duplican el Ancho de Banda',
    category: 'glossary',
    badge: 'TIP PRO',
    readTime: '2 min',
    summary: 'La importancia de instalar los módulos de memoria en las ranuras correctas de la placa base.',
    content: [
      'El Dual Channel permite que el controlador de memoria integrado en el procesador se comunique simultáneamente a través de dos canales independientes de 64 bits, duplicando el ancho de banda teórico respecto a un solo módulo.',
      'En placas base con 4 ranuras, los módulos de memoria deben insertarse en las ranuras recomendadas por el fabricante (en prácticamente todas las placas modernas: ranuras 2 y 4, conocidas como A2 y B2).',
    ],
    tips: [
      'Evita montar un PC gaming moderno con un único módulo de 16 GB o 32 GB: el Single Channel reduce a la mitad el ancho de banda de la memoria y provoca caídas severas en los 1% Low de los juegos.',
    ],
    keywords: ['dual channel', 'canales de memoria', 'slot a2 b2', 'single channel', 'ancho de banda ram', 'glosario'],
    actionLinks: [
      { label: 'Nuevo Movimiento', actionType: 'new-movement', iconName: 'Plus' },
    ],
  },
  {
    id: 'glossary-80-plus-atx3',
    title: 'Certificaciones 80 Plus y Estándares de Fuentes ATX 3.0',
    category: 'glossary',
    badge: 'CONCETTO CHIAVE',
    readTime: '2 min',
    summary: 'Niveles de eficiencia energética (Bronze, Gold, Platinum) y gestión de picos transitorios con conectores 12V-2x6.',
    content: [
      'La certificación 80 Plus mide la eficiencia con la que una fuente de alimentación convierte la corriente alterna (AC) del enchufe en corriente continua (DC) para los componentes del PC:',
      '• 80 Plus Gold: Garantiza al menos un 90% de eficiencia al 50% de carga, reduciendo el calor residual y el consumo en la factura eléctrica.',
      '• Estándar ATX 3.0 / 3.1: Diseñado para absorber picos transitorios de potencia (hasta el 200% de la capacidad nominal) y equipado con cables nativos de 16 pines (12V-2x6 / 12VHPWR) para GPU de alto consumo.',
    ],
    tips: [
      'Una fuente de alimentación (PSU) de calidad suministra energía limpia a todos los componentes y suele sobrevivir a varias generaciones de PC: es la inversión más duradera de cualquier montaje.',
    ],
    keywords: ['fuente de alimentación', 'psu', '80 plus', 'gold', 'platinum', 'atx 3.0', '12vhpwr', '12v-2x6', 'eficiencia', 'picos', 'glosario'],
    actionLinks: [
      { label: 'Abrir Mi PC', targetSection: 'current-rig', iconName: 'Cpu' },
    ],
  },
];
