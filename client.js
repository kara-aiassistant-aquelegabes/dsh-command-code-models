/**
 * Command Code models panel.
 *
 * One sidebar entry, one page, and the bundle configuration page the Plugins
 * page opens for this package. The page reads one same-origin JSON route and
 * never touches the run log or the profile patch directly, so the decisions
 * about what may be applied stay on the host.
 *
 * The schedule form is the same component in both places on purpose: a second
 * copy of the controls would be a second place to disagree with the profile
 * patch.
 *
 * @module @kara/dsh-command-code-models/client
 */

window.__ModuleLoader__.load({
  id: '@kara/dsh-command-code-models',
  factory(require) {
    const React = require('react');
    const {
      SegmentedTabs,
      Switch,
      Input,
      Button,
      Tooltip,
      Menu,
      IconSettingsOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives/client');
    const h = React.createElement;

    const NS = 'command-code-models';
    const PANEL_ID = 'command-code-models';
    const PACKAGE_NAME = '@kara/dsh-command-code-models';
    const BASE = '/command-code-models';

    const en = {
      panel: 'Models',
      title: 'Command Code models',
      subtitle: 'When the catalog was last refreshed, what entered, and when it runs next.',
      never: 'never refreshed by this plugin',
      lastRun: 'Last refresh',
      nextRun: 'Next run',
      scheduleOff: 'schedule is off',
      checkNow: 'Check now',
      refreshNow: 'Refresh now',
      checking: 'Checking...',
      refreshing: 'Refreshing...',
      running: 'a run is in progress',
      runningSince: 'started {value}',
      loading: 'Loading...',
      openSettings: 'Open plugin settings',
      settingsUnavailable: 'Settings are unavailable right now.',
      viewLog: 'View log',
      hideLog: 'Hide log',
      logTitle: 'Log of run',
      logFollowing: 'following the run',
      logGrow: 'Make the log taller',
      logShrink: 'Make the log shorter',
      logHint: 'Each step starts with "===". The drift step prints the machine-readable report first; the readable summary is at the end of the run.',
      noLog: 'No log yet.',
      added: 'Added',
      removed: 'Removed',
      changed: 'Changed',
      nothingChanged: 'Nothing entered or left the catalog in the last run.',
      noDiffRecorded: 'This run happened before the plugin existed; it has no diff to show.',
      checkOnly: 'A check reads the provider and the profile; it never writes. Run a refresh to compare catalogs.',
      appliedOnRequest: 'The staged block was applied on request; the models are on the profile now.',
      inSync: 'The plan and the configured routes agree; a check costs no credit.',
      held: 'Held for you',
      heldBody: 'The generated block is staged and the profile was not touched. Applying it changes what the model picker serves.',
      heldModels: 'Kept in the profile',
      heldModelsBody: 'These models left the plan and are still served, because the filtered write preserves whatever would have been removed. Choosing one returns the provider error until they are dropped.',
      heldDrop: 'Drop them from the profile',
      filtered: 'filtered',
      nothingToAdd: 'Nothing new to add: the generated block would only remove models, so the profile was left as it is.',
      applyAnyway: 'Apply anyway',
      discard: 'Discard',
      applied: 'applied',
      staged: 'staged',
      policy: 'Policy',
      policyAdditions: 'additions only (keeps the rest)',
      policyAll: 'everything',
      policyNever: 'never apply',
      models: 'Configured models',
      modelsCount: '{value} models on {routes} routes',
      search: 'Search',
      searchPlaceholder: 'id, name or route',
      colName: 'Model',
      colRoute: 'Route',
      colContext: 'Context',
      colInput: 'Input',
      colOutput: 'Output',
      colCacheRead: 'Cache read',
      colCacheWrite: 'Cache write',
      colCaps: 'Capabilities',
      colVision: 'Vision',
      colLevels: 'Levels',
      freePrice: 'Free',
      noPrice: '—',
      priceUnit: 'USD per 1M tokens',
      sortHint: 'click a header to sort',
      pricesMissing: '{value} model(s) have no price in the artifact.',
      peakOrDeal: 'peak pricing or a deal applies',
      yes: 'yes',
      no: 'no',
      none: 'none',
      history: 'Recent runs',
      noRuns: 'No run recorded yet.',
      triggerSchedule: 'scheduled',
      triggerManual: 'manual',
      triggerCatchup: 'catch-up',
      triggerPre: 'before the plugin',
      statusOk: 'ok',
      statusFailed: 'failed',
      statusInterrupted: 'interrupted',
      statusRunning: 'running',
      capText: 'text',
      capVision: 'vision',
      capReasoning: 'reasoning',
      contextLabel: 'ctx {value}',
      modeCheck: 'check',
      modeRefresh: 'refresh',
      modeApply: 'apply',
      errorTitle: 'The host did not answer',
      retry: 'Try again',
      errorHttp: 'HTTP {value}',
      errorUnknown: 'Unknown error.',
      routeErrorBadRequest: 'The host refused the request as invalid.',
      routeErrorNotFound: 'The host does not know that route.',
      routeErrorForbidden: 'The host refused the request from this origin.',
      routeErrorMethod: 'The host does not allow that method.',
      routeErrorInternal: 'The host could not build the answer.',
      routeErrorBadBody: 'The host could not read the request body.',
      routeErrorRunning: 'A run is already in progress.',
      routeErrorNothingPending: 'There is nothing pending to apply.',
      healthMissingToolkit: 'Pipeline scripts missing: {value}',
      healthMissingSkill: 'Skill scripts missing: {value}',
      healthNoCredential: 'COMMAND_CODE_GOAT_API_KEY is not in the credentials file.',
      healthNoProfile: 'The profile patch carries no readable model block.',
      healthStateNotWritable: 'The state directory is not writable: {value}',
      healthSettings: 'The settings service is not available; the Plugins form cannot save.',
      footer: 'The routine stays in the toolkit: this panel sequences the same scripts and records what each run did.',
      sources: 'State: {value}',
      removedPinned: 'still used by {value}',
      reasonContext: 'context window {value}',
      reasonMaxTokens: 'output ceiling {value}',
      reasonVision: 'image input lost',
      reasonLadder: 'effort ladder {value}',
      reasonRemoved: 'the provider no longer serves it',
      field: 'field',
      // configuration form
      settingsCategories: 'Settings categories',
      tabSchedule: 'Schedule',
      tabRun: 'Run',
      tabSystem: 'System',
      selectPlaceholder: 'Select an option',
      searchOptions: 'Search options',
      noMatches: 'No matching options',
      clearSearch: 'Clear search',
      configSummary: 'When the catalog refresh runs, and what it may apply on its own',
      configIntro:
        'The refresh runs the same pipeline as the skill: drift check, collection, proofs only for models without one, catalog, dialects, then the generated block. In steady state a run costs no credit.',
      cfgEnabled: 'Run on a schedule',
      cfgWeekday: 'Day of the week',
      cfgTime: 'Time',
      cfgTimeZone: 'Time zone',
      hintTimeZone: 'IANA time zone name, for example America/Sao_Paulo or Europe/Lisbon.',
      cfgPolicy: 'What an automatic run may apply',
      cfgCatchUp: 'Catch up a missed window',
      cfgRetryMinutes: 'Minutes between attempts on a failed window',
      cfgMaxRetries: 'Failed attempts before abandoning the window',
      cfgProfiles: 'Profiles that receive the catalog',
      hintProfiles: 'Comma separated. The first one is the profile the panel reads; every name listed is applied on each run.',
      retriesPending: '{value} failed attempt(s)',
      retriesGivenUp: 'window abandoned after {value} failed attempt(s)',
      retryAt: 'next attempt',
      retryIn: 'next attempt in {value} min',
      cfgProve: 'Prove new models against the endpoint',
      cfgVerify: 'Run one real session per route after applying',
      cfgRefresh: 'Panel refresh, in seconds',
      cfgSave: 'Save',
      cfgSaving: 'Saving...',
      cfgSaved: 'Saved.',
      cfgRefused: 'The host refused the change.',
      cfgFailed: 'Could not save.',
      cfgDirty: 'Unsaved changes.',
      cfgReadOnly: 'This entry cannot be edited from here.',
      cfgLoading: 'Loading the configuration...',
      cfgUnavailable:
        'Configuration is not available yet. The settings service has no form for this bundle: open the Plugins page and check whether the bundle shows a Problem badge, or edit the profile patch by hand.',
      cfgDefaults: 'Restore defaults',
      weekday0: 'Sunday',
      weekday1: 'Monday',
      weekday2: 'Tuesday',
      weekday3: 'Wednesday',
      weekday4: 'Thursday',
      weekday5: 'Friday',
      weekday6: 'Saturday',
      hintPolicy:
        'Additions only writes the merger of the generated and live blocks: a new model enters, and a removal, a smaller context window or a lost capability keeps the live value. What is kept stays listed in the panel with a button to drop it. Everything applies the generated block as it stands, except the removal of a model the default or the subagent allowlist names.',
    };

    const pt = {
      panel: 'Modelos',
      title: 'Modelos do Command Code',
      subtitle: 'Quando o catálogo foi atualizado, o que entrou e quando roda de novo.',
      never: 'nunca atualizado por este plugin',
      lastRun: 'Última atualização',
      nextRun: 'Próxima',
      scheduleOff: 'agendamento desligado',
      checkNow: 'Checar agora',
      refreshNow: 'Atualizar agora',
      checking: 'Checando...',
      refreshing: 'Atualizando...',
      running: 'uma execução está em andamento',
      runningSince: 'começou {value}',
      loading: 'Carregando...',
      openSettings: 'Abrir configurações do plugin',
      settingsUnavailable: 'As configurações estão indisponíveis no momento.',
      viewLog: 'Ver log',
      hideLog: 'Ocultar log',
      logTitle: 'Log da execução',
      logFollowing: 'acompanhando',
      logGrow: 'Aumentar o log',
      logShrink: 'Diminuir o log',
      logHint: 'Cada passo começa com "===". O passo de drift imprime antes o relatório para máquina; o resumo legível fica no fim da execução.',
      noLog: 'Nenhum log ainda.',
      added: 'Incluídos',
      removed: 'Removidos',
      changed: 'Alterados',
      nothingChanged: 'Nada entrou nem saiu do catálogo na última execução.',
      noDiffRecorded: 'Esta execução é anterior ao plugin; não há diff para mostrar.',
      checkOnly: 'Uma checagem lê o provedor e o perfil, sem escrever nada. Atualize para comparar os catálogos.',
      appliedOnRequest: 'O bloco estagiado foi aplicado a seu pedido; os modelos já estão no perfil.',
      inSync: 'O plano e as rotas configuradas estão de acordo; uma checagem não gasta crédito.',
      held: 'Retido para você',
      heldBody: 'O bloco gerado está estagiado e o perfil não foi tocado. Aplicar muda o que o seletor de modelos serve.',
      heldModels: 'Mantidos no perfil',
      heldModelsBody: 'Estes modelos saíram do plano e continuam sendo servidos, porque a escrita filtrada preserva o que seria removido. Escolher um deles devolve erro do provedor até que sejam descartados.',
      heldDrop: 'Descartar do perfil',
      filtered: 'filtrada',
      nothingToAdd: 'Nada novo a incluir: o bloco gerado só removeria modelos, então o perfil ficou como está.',
      applyAnyway: 'Aplicar mesmo assim',
      discard: 'Descartar',
      applied: 'aplicado',
      staged: 'estagiado',
      policy: 'Política',
      policyAdditions: 'só adições (preserva o resto)',
      policyAll: 'tudo',
      policyNever: 'nunca aplicar',
      models: 'Modelos configurados',
      modelsCount: '{value} modelos em {routes} rotas',
      search: 'Buscar',
      searchPlaceholder: 'id, nome ou rota',
      colName: 'Modelo',
      colRoute: 'Rota',
      colContext: 'Contexto',
      colInput: 'Entrada',
      colOutput: 'Saída',
      colCacheRead: 'Leitura de cache',
      colCacheWrite: 'Escrita de cache',
      colCaps: 'Capacidades',
      colVision: 'Visão',
      colLevels: 'Níveis',
      freePrice: 'Grátis',
      noPrice: '—',
      priceUnit: 'USD por 1M de tokens',
      sortHint: 'clique no cabeçalho para ordenar',
      pricesMissing: '{value} modelo(s) sem preço no artefato.',
      peakOrDeal: 'há tarifa de pico ou desconto',
      yes: 'sim',
      no: 'não',
      none: 'nenhum',
      history: 'Execuções recentes',
      noRuns: 'Nenhuma execução registrada ainda.',
      triggerSchedule: 'agendada',
      triggerManual: 'manual',
      triggerCatchup: 'recuperação',
      triggerPre: 'antes do plugin',
      statusOk: 'ok',
      statusFailed: 'falhou',
      statusInterrupted: 'interrompida',
      statusRunning: 'rodando',
      capText: 'texto',
      capVision: 'visão',
      capReasoning: 'raciocínio',
      contextLabel: 'ctx {value}',
      modeCheck: 'checagem',
      modeRefresh: 'atualização',
      modeApply: 'aplicação',
      errorTitle: 'O host não respondeu',
      retry: 'Tentar de novo',
      errorHttp: 'HTTP {value}',
      errorUnknown: 'Erro desconhecido.',
      routeErrorBadRequest: 'O host recusou a requisição por inválida.',
      routeErrorNotFound: 'O host não conhece essa rota.',
      routeErrorForbidden: 'O host recusou a requisição desta origem.',
      routeErrorMethod: 'O host não permite esse método.',
      routeErrorInternal: 'O host não conseguiu montar a resposta.',
      routeErrorBadBody: 'O host não conseguiu ler o corpo da requisição.',
      routeErrorRunning: 'Uma execução já está em andamento.',
      routeErrorNothingPending: 'Não há nada pendente para aplicar.',
      healthMissingToolkit: 'Scripts do pipeline ausentes: {value}',
      healthMissingSkill: 'Scripts da skill ausentes: {value}',
      healthNoCredential: 'COMMAND_CODE_GOAT_API_KEY não está no arquivo de credenciais.',
      healthNoProfile: 'O patch do perfil não tem bloco de modelos legível.',
      healthStateNotWritable: 'O diretório de estado não aceita escrita: {value}',
      healthSettings: 'O serviço de configurações não está disponível; o formulário de Plugins não consegue salvar.',
      footer: 'A rotina continua no toolkit: este painel sequencia os mesmos scripts e registra o que cada execução fez.',
      sources: 'Estado: {value}',
      removedPinned: 'ainda usado por {value}',
      reasonContext: 'janela de contexto {value}',
      reasonMaxTokens: 'teto de saída {value}',
      reasonVision: 'entrada de imagem perdida',
      reasonLadder: 'escada de esforço {value}',
      reasonRemoved: 'o provedor não serve mais',
      field: 'campo',
      settingsCategories: 'Categorias de configuração',
      tabSchedule: 'Agendamento',
      tabRun: 'Execução',
      tabSystem: 'Sistema',
      selectPlaceholder: 'Escolha uma opção',
      searchOptions: 'Buscar opções',
      noMatches: 'Nenhuma opção correspondente',
      clearSearch: 'Limpar busca',
      configSummary: 'Quando a atualização do catálogo roda, e o que ela pode aplicar sozinha',
      configIntro:
        'A atualização roda o mesmo pipeline da skill: checagem de deriva, coleta, provas só dos modelos sem prova, catálogo, dialetos e então o bloco gerado. Em regime normal uma execução não gasta crédito.',
      cfgEnabled: 'Rodar no horário',
      cfgWeekday: 'Dia da semana',
      cfgTime: 'Horário',
      cfgTimeZone: 'Fuso',
      hintTimeZone: 'Nome de fuso horário da IANA, por exemplo America/Sao_Paulo ou Europe/Lisbon.',
      cfgPolicy: 'O que a execução automática pode aplicar',
      cfgCatchUp: 'Recuperar janela perdida',
      cfgRetryMinutes: 'Minutos entre tentativas de uma janela falha',
      cfgMaxRetries: 'Tentativas falhas antes de abandonar a janela',
      cfgProfiles: 'Perfis que recebem o catálogo',
      hintProfiles: 'Separados por vírgula. O primeiro é o perfil que o painel lê; todos os nomes listados são aplicados em cada execução.',
      retriesPending: '{value} tentativa(s) falha(s)',
      retriesGivenUp: 'janela abandonada após {value} tentativa(s) falha(s)',
      retryAt: 'próxima tentativa',
      retryIn: 'próxima tentativa em {value} min',
      cfgProve: 'Provar modelos novos contra o endpoint',
      cfgVerify: 'Rodar uma sessão real por rota depois de aplicar',
      cfgRefresh: 'Atualização do painel, em segundos',
      cfgSave: 'Salvar',
      cfgSaving: 'Salvando...',
      cfgSaved: 'Salvo.',
      cfgRefused: 'O host recusou a mudança.',
      cfgFailed: 'Não foi possível salvar.',
      cfgDirty: 'Alterações não salvas.',
      cfgReadOnly: 'Esta entrada não pode ser editada por aqui.',
      cfgLoading: 'Carregando a configuração...',
      cfgUnavailable:
        'A configuração ainda não está disponível. O serviço de configurações não tem formulário para este bundle: veja na página de Plugins se o bundle mostra o selo Problem, ou edite o patch do perfil à mão.',
      cfgDefaults: 'Restaurar padrões',
      weekday0: 'domingo',
      weekday1: 'segunda',
      weekday2: 'terça',
      weekday3: 'quarta',
      weekday4: 'quinta',
      weekday5: 'sexta',
      weekday6: 'sábado',
      hintPolicy:
        'Só adições grava a fusão entre o bloco gerado e o vivo: modelo novo entra, e remoção, contexto menor ou capacidade perdida mantêm o valor vivo. O que foi mantido fica listado no painel com um botão para descartar. Tudo grava o bloco gerado como está, exceto a remoção de um modelo usado pelo default ou pela allowlist do subagente.',
    };

    const es = {
      panel: 'Modelos',
      title: 'Modelos de Command Code',
      subtitle: 'Cuándo se actualizó el catálogo por última vez, qué entró y cuándo se ejecuta de nuevo.',
      never: 'nunca actualizado por este plugin',
      lastRun: 'Última actualización',
      nextRun: 'Próxima ejecución',
      scheduleOff: 'programación desactivada',
      checkNow: 'Comprobar ahora',
      refreshNow: 'Actualizar ahora',
      checking: 'Comprobando...',
      refreshing: 'Actualizando...',
      running: 'hay una ejecución en curso',
      runningSince: 'empezó {value}',
      loading: 'Cargando...',
      openSettings: 'Abrir configuración del plugin',
      settingsUnavailable: 'La configuración no está disponible en este momento.',
      viewLog: 'Ver registro',
      hideLog: 'Ocultar registro',
      logTitle: 'Registro de la ejecución',
      logFollowing: 'siguiendo la ejecución',
      logGrow: 'Agrandar el registro',
      logShrink: 'Reducir el registro',
      logHint: 'Cada paso empieza con "===". El paso de drift imprime primero el informe legible por máquina; el resumen legible está al final de la ejecución.',
      noLog: 'Aún no hay registro.',
      added: 'Añadidos',
      removed: 'Eliminados',
      changed: 'Cambiados',
      nothingChanged: 'Nada entró ni salió del catálogo en la última ejecución.',
      noDiffRecorded: 'Esta ejecución es anterior al plugin; no hay diff que mostrar.',
      checkOnly: 'Una comprobación lee el proveedor y el perfil; no escribe. Actualiza para comparar catálogos.',
      appliedOnRequest: 'El bloque preparado se aplicó a tu pedido; los modelos ya están en el perfil.',
      inSync: 'El plan y las rutas configuradas coinciden; una comprobación no gasta crédito.',
      held: 'Retenido para ti',
      heldBody: 'El bloque generado está preparado y el perfil no se tocó. Aplicarlo cambia lo que sirve el selector de modelos.',
      heldModels: 'Mantenidos en el perfil',
      heldModelsBody: 'Estos modelos salieron del plan y siguen sirviéndose, porque la escritura filtrada conserva lo que se habría eliminado. Elegir uno devuelve el error del proveedor hasta que se descarten.',
      heldDrop: 'Descartarlos del perfil',
      filtered: 'filtrada',
      nothingToAdd: 'Nada nuevo que añadir: el bloque generado solo eliminaría modelos, así que el perfil se dejó como está.',
      applyAnyway: 'Aplicar de todos modos',
      discard: 'Descartar',
      applied: 'aplicado',
      staged: 'preparado',
      policy: 'Política',
      policyAdditions: 'solo adiciones (conserva el resto)',
      policyAll: 'todo',
      policyNever: 'nunca aplicar',
      models: 'Modelos configurados',
      modelsCount: '{value} modelos en {routes} rutas',
      search: 'Buscar',
      searchPlaceholder: 'id, nombre o ruta',
      colName: 'Modelo',
      colRoute: 'Ruta',
      colContext: 'Contexto',
      colInput: 'Entrada',
      colOutput: 'Salida',
      colCacheRead: 'Lectura de caché',
      colCacheWrite: 'Escritura de caché',
      colCaps: 'Capacidades',
      colVision: 'Visión',
      colLevels: 'Niveles',
      freePrice: 'Gratis',
      noPrice: '—',
      priceUnit: 'USD por 1M de tokens',
      sortHint: 'haz clic en un encabezado para ordenar',
      pricesMissing: '{value} modelo(s) sin precio en el artefacto.',
      peakOrDeal: 'se aplica tarifa pico o descuento',
      yes: 'sí',
      no: 'no',
      none: 'ninguno',
      history: 'Ejecuciones recientes',
      noRuns: 'Aún no hay ejecuciones registradas.',
      triggerSchedule: 'programada',
      triggerManual: 'manual',
      triggerCatchup: 'recuperación',
      triggerPre: 'antes del plugin',
      statusOk: 'ok',
      statusFailed: 'falló',
      statusInterrupted: 'interrumpida',
      statusRunning: 'en curso',
      capText: 'texto',
      capVision: 'visión',
      capReasoning: 'razonamiento',
      contextLabel: 'ctx {value}',
      modeCheck: 'comprobación',
      modeRefresh: 'actualización',
      modeApply: 'aplicación',
      errorTitle: 'El host no respondió',
      retry: 'Intentar de nuevo',
      errorHttp: 'HTTP {value}',
      errorUnknown: 'Error desconocido.',
      routeErrorBadRequest: 'El host rechazó la solicitud por inválida.',
      routeErrorNotFound: 'El host no conoce esa ruta.',
      routeErrorForbidden: 'El host rechazó la solicitud de este origen.',
      routeErrorMethod: 'El host no permite ese método.',
      routeErrorInternal: 'El host no pudo construir la respuesta.',
      routeErrorBadBody: 'El host no pudo leer el cuerpo de la solicitud.',
      routeErrorRunning: 'Ya hay una ejecución en curso.',
      routeErrorNothingPending: 'No hay nada pendiente para aplicar.',
      healthMissingToolkit: 'Faltan scripts del pipeline: {value}',
      healthMissingSkill: 'Faltan scripts de la skill: {value}',
      healthNoCredential: 'COMMAND_CODE_GOAT_API_KEY no está en el archivo de credenciales.',
      healthNoProfile: 'El patch del perfil no tiene un bloque de modelos legible.',
      healthStateNotWritable: 'El directorio de estado no admite escritura: {value}',
      healthSettings: 'El servicio de configuración no está disponible; el formulario de Plugins no puede guardar.',
      footer: 'La rutina sigue en el toolkit: este panel secuencia los mismos scripts y registra lo que hizo cada ejecución.',
      sources: 'Estado: {value}',
      removedPinned: 'aún usado por {value}',
      reasonContext: 'ventana de contexto {value}',
      reasonMaxTokens: 'techo de salida {value}',
      reasonVision: 'entrada de imagen perdida',
      reasonLadder: 'escala de esfuerzo {value}',
      reasonRemoved: 'el proveedor ya no lo sirve',
      field: 'campo',
      settingsCategories: 'Categorías de configuración',
      tabSchedule: 'Programación',
      tabRun: 'Ejecución',
      tabSystem: 'Sistema',
      selectPlaceholder: 'Elige una opción',
      searchOptions: 'Buscar opciones',
      noMatches: 'Sin opciones coincidentes',
      clearSearch: 'Limpiar búsqueda',
      configSummary: 'Cuándo se ejecuta la actualización del catálogo y qué puede aplicar sola',
      configIntro:
        'La actualización ejecuta el mismo pipeline que la skill: comprobación de deriva, recolección, pruebas solo para modelos sin una, catálogo, dialectos y luego el bloque generado. En régimen normal una ejecución no gasta crédito.',
      cfgEnabled: 'Ejecutar según horario',
      cfgWeekday: 'Día de la semana',
      cfgTime: 'Hora',
      cfgTimeZone: 'Zona horaria',
      hintTimeZone: 'Nombre de zona horaria IANA, por ejemplo America/Sao_Paulo o Europe/Lisbon.',
      cfgPolicy: 'Qué puede aplicar una ejecución automática',
      cfgCatchUp: 'Recuperar una ventana perdida',
      cfgRetryMinutes: 'Minutos entre intentos de una ventana fallida',
      cfgMaxRetries: 'Intentos fallidos antes de abandonar la ventana',
      cfgProfiles: 'Perfiles que reciben el catálogo',
      hintProfiles: 'Separados por comas. El primero es el perfil que lee el panel; todos los nombres listados se aplican en cada ejecución.',
      retriesPending: '{value} intento(s) fallido(s)',
      retriesGivenUp: 'ventana abandonada tras {value} intento(s) fallido(s)',
      retryAt: 'próximo intento',
      retryIn: 'próximo intento en {value} min',
      cfgProve: 'Probar modelos nuevos contra el endpoint',
      cfgVerify: 'Ejecutar una sesión real por ruta después de aplicar',
      cfgRefresh: 'Actualización del panel, en segundos',
      cfgSave: 'Guardar',
      cfgSaving: 'Guardando...',
      cfgSaved: 'Guardado.',
      cfgRefused: 'El host rechazó el cambio.',
      cfgFailed: 'No se pudo guardar.',
      cfgDirty: 'Cambios sin guardar.',
      cfgReadOnly: 'Esta entrada no se puede editar desde aquí.',
      cfgLoading: 'Cargando la configuración...',
      cfgUnavailable:
        'La configuración aún no está disponible. El servicio de configuración no tiene formulario para este bundle: abre la página de Plugins y revisa si el bundle muestra una insignia Problem, o edita el patch del perfil a mano.',
      cfgDefaults: 'Restaurar valores predeterminados',
      weekday0: 'domingo',
      weekday1: 'lunes',
      weekday2: 'martes',
      weekday3: 'miércoles',
      weekday4: 'jueves',
      weekday5: 'viernes',
      weekday6: 'sábado',
      hintPolicy:
        'Solo adiciones escribe la fusión entre el bloque generado y el vivo: un modelo nuevo entra, y una eliminación, una ventana de contexto menor o una capacidad perdida conservan el valor vivo. Lo que se conserva sigue listado en el panel con un botón para descartarlo. Todo aplica el bloque generado tal cual, salvo la eliminación de un modelo que nombra el default o la allowlist del subagente.',
    };

    const zh = {
      panel: '模型',
      title: 'Command Code 模型',
      subtitle: '目录上次刷新的时间、有哪些变化，以及下次运行的时间。',
      never: '此插件尚未刷新过',
      lastRun: '上次刷新',
      nextRun: '下次运行',
      scheduleOff: '计划任务已关闭',
      checkNow: '立即检查',
      refreshNow: '立即刷新',
      checking: '检查中...',
      refreshing: '刷新中...',
      running: '正在运行',
      runningSince: '开始于 {value}',
      loading: '加载中...',
      openSettings: '打开插件设置',
      settingsUnavailable: '当前无法打开设置。',
      viewLog: '查看日志',
      hideLog: '隐藏日志',
      logTitle: '运行日志',
      logFollowing: '正在跟踪运行',
      logGrow: '加高日志区域',
      logShrink: '降低日志区域',
      logHint: '每一步以 "===" 开头。drift 步骤先输出机器可读报告；可读摘要位于运行末尾。',
      noLog: '暂无日志。',
      added: '新增',
      removed: '移除',
      changed: '变更',
      nothingChanged: '上次运行中目录没有增减。',
      noDiffRecorded: '此运行早于插件存在；没有可显示的差异。',
      checkOnly: '检查只读取提供商和配置，不会写入。运行刷新以比较目录。',
      appliedOnRequest: '已按请求应用暂存的配置块；模型现在已在配置文件中。',
      inSync: '计划与已配置的路由一致；检查不消耗额度。',
      held: '已为你保留',
      heldBody: '生成的配置块已暂存，配置文件未被修改。应用它会改变模型选择器提供的内容。',
      heldModels: '配置文件中保留的模型',
      heldModelsBody: '这些模型已离开计划但仍会提供，因为过滤写入会保留本应移除的内容。在被丢弃前选择它们会返回提供商错误。',
      heldDrop: '从配置文件中丢弃',
      filtered: '已过滤',
      nothingToAdd: '没有可新增的内容：生成的配置块只会移除模型，因此配置文件保持不变。',
      applyAnyway: '仍然应用',
      discard: '丢弃',
      applied: '已应用',
      staged: '已暂存',
      policy: '策略',
      policyAdditions: '仅新增（保留其余）',
      policyAll: '全部',
      policyNever: '从不应用',
      models: '已配置模型',
      modelsCount: '{routes} 条路由共 {value} 个模型',
      search: '搜索',
      searchPlaceholder: 'id、名称或路由',
      colName: '模型',
      colRoute: '路由',
      colContext: '上下文',
      colInput: '输入',
      colOutput: '输出',
      colCacheRead: '缓存读取',
      colCacheWrite: '缓存写入',
      colCaps: '能力',
      colVision: '视觉',
      colLevels: '档位',
      freePrice: '免费',
      noPrice: '—',
      priceUnit: '每 100 万 token 的美元价格',
      sortHint: '点击表头排序',
      pricesMissing: '{value} 个模型在产物中没有价格。',
      peakOrDeal: '适用高峰价格或优惠',
      yes: '是',
      no: '否',
      none: '无',
      history: '最近运行',
      noRuns: '尚无运行记录。',
      triggerSchedule: '计划',
      triggerManual: '手动',
      triggerCatchup: '补跑',
      triggerPre: '插件之前',
      statusOk: '正常',
      statusFailed: '失败',
      statusInterrupted: '已中断',
      statusRunning: '运行中',
      capText: '文本',
      capVision: '视觉',
      capReasoning: '推理',
      contextLabel: 'ctx {value}',
      modeCheck: '检查',
      modeRefresh: '刷新',
      modeApply: '应用',
      errorTitle: '主机未响应',
      retry: '重试',
      errorHttp: 'HTTP {value}',
      errorUnknown: '未知错误。',
      routeErrorBadRequest: '主机认为请求无效并拒绝了它。',
      routeErrorNotFound: '主机不认识该路由。',
      routeErrorForbidden: '主机拒绝了来自此来源的请求。',
      routeErrorMethod: '主机不允许该请求方法。',
      routeErrorInternal: '主机无法生成响应。',
      routeErrorBadBody: '主机无法读取请求正文。',
      routeErrorRunning: '已有运行正在进行。',
      routeErrorNothingPending: '没有待应用的内容。',
      healthMissingToolkit: '缺少流水线脚本：{value}',
      healthMissingSkill: '缺少技能脚本：{value}',
      healthNoCredential: '凭据文件中没有 COMMAND_CODE_GOAT_API_KEY。',
      healthNoProfile: '配置文件补丁中没有可读的模型块。',
      healthStateNotWritable: '状态目录不可写：{value}',
      healthSettings: '设置服务不可用；Plugins 表单无法保存。',
      footer: '例程仍位于工具包中：此面板驱动相同的脚本并记录每次运行的结果。',
      sources: '状态：{value}',
      removedPinned: '仍被 {value} 使用',
      reasonContext: '上下文窗口 {value}',
      reasonMaxTokens: '输出上限 {value}',
      reasonVision: '失去图像输入',
      reasonLadder: '推理档位 {value}',
      reasonRemoved: '提供商不再提供',
      field: '字段',
      settingsCategories: '设置类别',
      tabSchedule: '计划',
      tabRun: '运行',
      tabSystem: '系统',
      selectPlaceholder: '选择一个选项',
      searchOptions: '搜索选项',
      noMatches: '没有匹配的选项',
      clearSearch: '清除搜索',
      configSummary: '目录刷新何时运行，以及它可以自动应用什么',
      configIntro:
        '刷新运行与技能相同的流水线：漂移检查、收集、仅对缺少证明的模型进行验证、目录、方言，然后生成配置块。稳定状态下运行不消耗额度。',
      cfgEnabled: '按计划运行',
      cfgWeekday: '星期',
      cfgTime: '时间',
      cfgTimeZone: '时区',
      hintTimeZone: 'IANA 时区名称，例如 America/Sao_Paulo 或 Europe/Lisbon。',
      cfgPolicy: '自动运行可以应用什么',
      cfgCatchUp: '补跑错过的窗口',
      cfgRetryMinutes: '失败窗口的重试间隔（分钟）',
      cfgMaxRetries: '放弃窗口前的失败重试次数',
      cfgProfiles: '接收目录的配置文件',
      hintProfiles: '用逗号分隔。第一个是面板读取的配置文件；列出的每个名称都会在每次运行时应用。',
      retriesPending: '{value} 次失败尝试',
      retriesGivenUp: '经过 {value} 次失败尝试后放弃窗口',
      retryAt: '下次尝试',
      retryIn: '{value} 分钟后重试',
      cfgProve: '针对端点验证新模型',
      cfgVerify: '应用后为每条路由运行一次真实会话',
      cfgRefresh: '面板刷新间隔（秒）',
      cfgSave: '保存',
      cfgSaving: '保存中...',
      cfgSaved: '已保存。',
      cfgRefused: '主机拒绝了此更改。',
      cfgFailed: '无法保存。',
      cfgDirty: '有未保存的更改。',
      cfgReadOnly: '无法在此编辑此条目。',
      cfgLoading: '正在加载配置...',
      cfgUnavailable:
        '配置尚不可用。设置服务没有此 bundle 的表单：请打开 Plugins 页面检查该 bundle 是否显示 Problem 标记，或手动编辑配置文件补丁。',
      cfgDefaults: '恢复默认值',
      weekday0: '星期日',
      weekday1: '星期一',
      weekday2: '星期二',
      weekday3: '星期三',
      weekday4: '星期四',
      weekday5: '星期五',
      weekday6: '星期六',
      hintPolicy:
        '“仅新增”写入生成块与当前块的合并结果：新模型会进入，而移除、更小的上下文窗口或失去的能力保留当前值。保留的内容会继续列在面板中，并带有丢弃按钮。“全部”按原样应用生成块，但不会移除默认模型或子代理允许列表引用的模型。',
    };

    const styles = {
      // The main panel sits in a track that clips its overflow, so the page owns
      // its own scroll container. Without it anything below the viewport is
      // unreachable, which is the same defect the learning panel had.
      page: {
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        height: '100%',
        overflow: 'auto',
        padding: '20px 24px 40px',
        background: 'var(--dsw-alias-bg-base)',
        color: 'var(--dsw-alias-label-primary)',
        fontSize: '13px',
        lineHeight: 1.5,
      },
      head: {
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
      },
      headText: { display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 220px', minWidth: 0 },
      headerActions: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' },
      h1: { margin: 0, fontSize: '18px', fontWeight: 600 },
      sub: { margin: 0, opacity: 0.7, fontSize: '12.5px' },
      row: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' },
      grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' },
      card: {
        border: '1px solid var(--dsw-alias-border-l2)',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '3px',
        background: 'var(--dsw-alias-bg-layer-1)',
      },
      cardLabel: { fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', opacity: 0.6 },
      cardValue: { fontSize: '14px', fontWeight: 500 },
      cardNote: { fontSize: '11.5px', opacity: 0.65 },
      pill: {
        fontSize: '11.5px',
        padding: '1px 7px',
        borderRadius: '999px',
        border: '1px solid var(--dsw-alias-border-l2)',
        color: 'var(--dsw-alias-label-secondary)',
        opacity: 0.85,
      },
      section: { display: 'flex', flexDirection: 'column', gap: '8px' },
      h2: { margin: 0, fontSize: '13px', fontWeight: 600, opacity: 0.9 },
      table: { width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' },
      th: {
        textAlign: 'left',
        fontWeight: 500,
        opacity: 0.6,
        padding: '4px 8px',
        borderBottom: '1px solid var(--dsw-alias-border-l2)',
        whiteSpace: 'nowrap',
      },
      thButton: {
        appearance: 'none',
        font: 'inherit',
        fontWeight: 500,
        fontSize: '12.5px',
        color: 'var(--dsw-alias-label-primary)',
        background: 'transparent',
        border: 0,
        padding: 0,
        cursor: 'pointer',
        textAlign: 'left',
        whiteSpace: 'nowrap',
      },
      td: { padding: '4px 8px', borderBottom: '1px solid var(--dsw-alias-border-l1)' },
      mono: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' },
      banner: {
        border: '1px solid var(--dsw-alias-state-warn-primary)',
        background: 'color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent)',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
      },
      // The log textarea carries its own vertical resize; this wrapper only
      // keeps it from being squeezed by the page's flex column.
      logWrap: { display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 },
      logBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' },
      note: { margin: 0, fontSize: '11.5px', opacity: 0.65 },
      warn: { margin: 0, fontSize: '12px', color: 'var(--dsw-alias-state-warn-label)' },
      dot: {
        position: 'absolute',
        top: '-1px',
        right: '-1px',
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: 'var(--dsw-alias-brand-primary)',
      },
      dotWarning: {
        position: 'absolute',
        top: '-1px',
        right: '-5px',
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: 'var(--dsw-alias-state-warn-primary)',
      },
      settingsRoot: { display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '8px' },
      form: { display: 'flex', flexDirection: 'column', gap: '12px', paddingTop: '8px' },
      formPanel: { display: 'flex', flexDirection: 'column', gap: '12px' },
      field: { display: 'flex', flexDirection: 'column', gap: '4px' },
      fieldLabel: { fontSize: '12.5px', color: 'var(--dsw-alias-label-secondary)' },
      fieldHint: { margin: 0, fontSize: '11.5px', color: 'var(--dsw-alias-label-tertiary)' },
      formActions: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' },
    };

    // ---- adapted local components and helpers ------------------------------

    /**
     * Adapted from assets/searchable-select.js for the lazy-CJS client. The
     * asset stays a plain ES module; this copy receives the native Menu atom
     * from the shared stage-one tier instead of importing the asset at runtime.
     */
    function normalizeOptionText(value) {
      return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase();
    }

    function filterOptions(options, query) {
      const needle = normalizeOptionText(query);
      if (needle === '') return options;
      return options.filter((option) => normalizeOptionText(option.label).includes(needle));
    }

    function createSearchableSelect({ React: runtimeReact, Menu: MenuAtom }) {
      const create = runtimeReact.createElement;

      function SearchableSelect({
        label,
        value,
        options,
        onChange,
        placeholder,
        searchLabel,
        emptyMessage,
        clearLabel,
        disabled = false,
        portal = false,
      }) {
        const [open, setOpen] = runtimeReact.useState(false);
        const [query, setQuery] = runtimeReact.useState('');
        const rootRef = runtimeReact.useRef(null);
        const inputRef = runtimeReact.useRef(null);
        const selected = options.find((option) => option.value === value);
        const visible = filterOptions(options, query);
        const items = visible.map((option) => ({
          id: String(option.value),
          label: option.label,
          disabled: option.disabled === true,
        }));

        function close() {
          setOpen(false);
          setQuery('');
        }

        runtimeReact.useEffect(() => {
          if (!open) return undefined;
          function onPointerDown(event) {
            if (rootRef.current !== null && event.target instanceof Node && !rootRef.current.contains(event.target)) {
              close();
            }
          }
          function onKeyDown(event) {
            if (event.key === 'Escape') close();
          }
          document.addEventListener('pointerdown', onPointerDown);
          document.addEventListener('keydown', onKeyDown);
          inputRef.current?.focus();
          return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
          };
        }, [open]);

        const anchor = create(
          'button',
          {
            type: 'button',
            'aria-label': label,
            'aria-haspopup': 'menu',
            'aria-expanded': open,
            disabled,
            onClick: () => {
              if (open) close();
              else {
                setQuery('');
                setOpen(true);
              }
            },
            style: searchableSelectTriggerStyle,
          },
          selected === undefined ? placeholder : selected.label,
        );

        return create(
          'div',
          { ref: rootRef, style: searchableSelectFieldStyle, 'data-searchable-select': true },
          create('span', { style: searchableSelectLabelStyle }, label),
          create(MenuAtom, {
            open,
            anchor,
            items,
            selectedId: selected === undefined ? undefined : String(selected.value),
            onSelect: (id) => {
              const next = options.find((option) => String(option.value) === id);
              if (next !== undefined) onChange(next.value);
              close();
            },
            onClose: close,
            search: {
              label: searchLabel,
              value: query,
              onChange: setQuery,
              clearLabel,
              emptyMessage,
            },
            maxVisibleRows: 10,
            portal,
            align: 'start',
            side: 'bottom',
          }),
        );
      }

      return SearchableSelect;
    }

    const searchableSelectFieldStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
    const searchableSelectLabelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
    const searchableSelectTriggerStyle = {
      minWidth: 160,
      width: '100%',
      minHeight: 32,
      padding: '6px 10px',
      textAlign: 'left',
      color: 'var(--dsw-alias-label-primary)',
      background: 'var(--dsw-alias-bg-layer-1)',
      border: '1px solid var(--dsw-alias-border-l4)',
      borderRadius: 'var(--dsw-radius-md)',
      cursor: 'pointer',
    };

    const SearchableSelect = createSearchableSelect({ React, Menu });

    /**
     * Adapted from assets/resizable-log.js. The extra `textRef` prop forwards
     * the textarea ref so the panel can keep following a running log at its
     * newest line after the textarea value updates.
     */
    function createResizableLog({ React: runtimeReact }) {
      const create = runtimeReact.createElement;

      function ResizableLog({
        text,
        label,
        growLabel,
        shrinkLabel,
        initialHeight = 240,
        minHeight = 120,
        maxHeight = 600,
        textRef,
      }) {
        const [height, setHeight] = runtimeReact.useState(initialHeight);
        const clamp = (next) => Math.min(maxHeight, Math.max(minHeight, next));

        return create(
          'div',
          { style: resizableLogRootStyle, 'data-resizable-log': true },
          create(
            'div',
            { style: resizableLogHeaderStyle },
            create('span', { style: resizableLogLabelStyle }, label),
            create(
              'span',
              { style: resizableLogActionsStyle },
              create(
                'button',
                {
                  type: 'button',
                  'aria-label': shrinkLabel,
                  title: shrinkLabel,
                  disabled: height <= minHeight,
                  onClick: () => setHeight((current) => clamp(current - 40)),
                  style: resizableLogButtonStyle,
                },
                '−',
              ),
              create(
                'button',
                {
                  type: 'button',
                  'aria-label': growLabel,
                  title: growLabel,
                  disabled: height >= maxHeight,
                  onClick: () => setHeight((current) => clamp(current + 40)),
                  style: resizableLogButtonStyle,
                },
                '+',
              ),
            ),
          ),
          create('textarea', {
            ref: textRef,
            readOnly: true,
            value: text ?? '',
            'aria-label': label,
            spellCheck: false,
            wrap: 'off',
            style: {
              width: '100%',
              height,
              minHeight,
              maxHeight,
              resize: 'vertical',
              overflow: 'auto',
              boxSizing: 'border-box',
              padding: 10,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              fontSize: 12.5,
              lineHeight: 1.5,
              whiteSpace: 'pre',
              color: 'var(--dsw-alias-label-primary)',
              background: 'var(--dsw-alias-bg-layer-1)',
              border: '1px solid var(--dsw-alias-border-l4)',
              borderRadius: 'var(--dsw-radius-md)',
            },
          }),
        );
      }

      return ResizableLog;
    }

    const resizableLogRootStyle = { display: 'flex', flexDirection: 'column', gap: 4 };
    const resizableLogHeaderStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 };
    const resizableLogLabelStyle = { fontSize: 12.5, color: 'var(--dsw-alias-label-secondary)' };
    const resizableLogActionsStyle = { display: 'inline-flex', gap: 4 };
    const resizableLogButtonStyle = {
      minWidth: 24,
      minHeight: 24,
      padding: 0,
      color: 'var(--dsw-alias-label-secondary)',
      background: 'transparent',
      border: '1px solid var(--dsw-alias-border-l4)',
      borderRadius: 'var(--dsw-radius-sm, 4px)',
      cursor: 'pointer',
      lineHeight: 1,
    };

    const ResizableLog = createResizableLog({ React });

    /**
     * Adapted from assets/open-plugin-settings.js for the lazy-CJS client.
     * Opens the bundle settings page and scrolls its marked root into view;
     * returns false when navigation is missing, throws or refuses the package.
     */
    function openPluginSettings(ctx, packageName, options = {}) {
      try {
        const navigation = ctx && typeof ctx.get === 'function' ? ctx.get('pluginNavigation') : undefined;
        if (navigation === undefined || navigation === null || typeof navigation.openBundle !== 'function') return false;
        const result = navigation.openBundle(packageName);
        if (result === false) return false;
        const documentRef = options.document ?? (typeof document === 'undefined' ? undefined : document);
        const timeoutMs = Number.isFinite(options.timeoutMs) ? options.timeoutMs : 3000;
        scrollToPluginSettings(documentRef, timeoutMs);
        return true;
      } catch {
        return false;
      }
    }

    function scrollToPluginSettings(documentRef, timeoutMs) {
      if (documentRef === undefined || documentRef === null) return;
      const started = Date.now();
      const step = () => {
        const element = documentRef.querySelector('[data-plugin-settings]');
        if (element !== null && element !== undefined) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        if (Date.now() - started < timeoutMs) {
          const timer = setTimeout(step, 150);
          if (typeof timer === 'object' && timer !== null && typeof timer.unref === 'function') timer.unref();
        }
      };
      const timer = setTimeout(step, 200);
      if (typeof timer === 'object' && timer !== null && typeof timer.unref === 'function') timer.unref();
    }

    // ---- formatting ---------------------------------------------------------

    const dateFormat = new Intl.DateTimeFormat(undefined, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

    /** @param {string | null | undefined} iso */
    function fmtDate(iso) {
      if (typeof iso !== 'string' || iso.length === 0) return '';
      const date = new Date(iso);
      return Number.isNaN(date.getTime()) ? iso : dateFormat.format(date);
    }

    /** @param {string | null | undefined} iso */
    function fmtRelative(iso) {
      if (typeof iso !== 'string' || iso.length === 0) return '';
      const date = new Date(iso);
      if (Number.isNaN(date.getTime())) return '';
      const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
      const abs = Math.abs(minutes);
      if (abs < 60) return relative.format(minutes, 'minute');
      if (abs < 60 * 36) return relative.format(Math.round(minutes / 60), 'hour');
      return relative.format(Math.round(minutes / (60 * 24)), 'day');
    }

    /** @param {number} value */
    function fmtTokens(value) {
      const number = Number(value ?? 0);
      if (!Number.isFinite(number) || number <= 0) return '';
      if (number >= 1000) return `${Math.round(number / 1000)}k`;
      return String(number);
    }

    /** Context window in the shape the plan page uses: 1M, 262K. */
    function fmtContext(value) {
      const number = Number(value ?? 0);
      if (!Number.isFinite(number) || number <= 0) return '—';
      if (number >= 1_000_000) return `${(number / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
      if (number >= 1000) return `${Math.round(number / 1000)}K`;
      return String(number);
    }

    /**
     * USD per million tokens, the way the page writes it.
     *
     * Zero is a fact, not a missing value: the model costs nothing. A null or an
     * absent field stays a dash, because that is the artifact saying it does not
     * know.
     *
     * @param {object} t @param {number | null | undefined} value
     */
    function priceText(t, value) {
      if (value === null || value === undefined) return t('noPrice');
      const number = Number(value);
      if (!Number.isFinite(number)) return t('noPrice');
      if (number === 0) return t('freePrice');
      const fixed = number.toFixed(3);
      return `$${fixed.endsWith('0') ? fixed.slice(0, -1) : fixed}`;
    }

    /**
     * One price cell. The input cell carries a mark when a peak window or a deal
     * changes the bill, so the column stays narrow without hiding the fact.
     *
     * @param {object} t @param {object | undefined} price @param {string} field
     */
    function priceCell(t, price, field) {
      if (price === undefined) return h('span', { style: { opacity: 0.5 } }, t('noPrice'));
      const flagged = field === 'input' && (price.peak === true || price.deal !== null);
      const title = flagged ? [price.deal, price.peak === true ? t('peakOrDeal') : null].filter(Boolean).join(' · ') : undefined;
      return h('span', { title }, `${priceText(t, price[field])}${flagged ? ' *' : ''}`);
    }

    /** What the model can do, as the panel proves it: text always, the rest by test. */
    function capabilities(model) {
      const list = ['text'];
      if (model.vision === true) list.push('vision');
      if (model.ladder !== false) list.push('reasoning');
      return list;
    }

    const CAPABILITY_LABEL = {
      text: 'capText',
      vision: 'capVision',
      reasoning: 'capReasoning',
    };

    /** @param {object} t @param {object} model */
    function capabilitiesText(t, model) {
      return capabilities(model)
        .map((capacity) => t(CAPABILITY_LABEL[capacity] ?? 'capText'))
        .join(' · ');
    }

    /** Columns of the model table, in display order. */
    const TABLE_COLUMNS = [
      { key: 'model', label: 'colName' },
      { key: 'route', label: 'colRoute' },
      { key: 'context', label: 'colContext' },
      { key: 'input', label: 'colInput' },
      { key: 'output', label: 'colOutput' },
      { key: 'cacheRead', label: 'colCacheRead' },
      { key: 'cacheWrite', label: 'colCacheWrite' },
      { key: 'caps', label: 'colCaps' },
      { key: 'levels', label: 'colLevels' },
    ];

    /** How each column sorts. A null sorts last in either direction. */
    const SORT_VALUE = {
      model: (row) => row.id,
      route: (row) => row.route,
      context: (row) => row.contextWindow,
      input: (row) => row.price?.input ?? null,
      output: (row) => row.price?.output ?? null,
      cacheRead: (row) => row.price?.cacheRead ?? null,
      cacheWrite: (row) => row.price?.cacheWrite ?? null,
      caps: (row) => capabilities(row).length,
      levels: (row) => (Array.isArray(row.ladder) ? row.ladder.length : null),
    };

    /**
     * @param {object[]} rows @param {{key: string, direction: number}} sort
     */
    function sortRows(rows, sort) {
      const value = SORT_VALUE[sort.key] ?? SORT_VALUE.model;
      const direction = sort.direction === -1 ? -1 : 1;
      return [...rows].sort((a, b) => {
        const left = value(a);
        const right = value(b);
        const missingLeft = left === null || left === undefined;
        const missingRight = right === null || right === undefined;
        if (missingLeft && missingRight) return a.id.localeCompare(b.id);
        if (missingLeft) return 1;
        if (missingRight) return -1;
        const order = typeof left === 'string' ? left.localeCompare(right) : left - right;
        return order * direction;
      });
    }

    /** A clickable header that shows which column is sorting and in which direction. */
    function sortHeader(t, column, sort, onClick) {
      const active = sort.key === column.key;
      const arrow = active ? (sort.direction === -1 ? ' ↓' : ' ↑') : '';
      return h(
        Button,
        { variant: 'ghost', size: 'sm', style: { ...styles.thButton, opacity: active ? 1 : 0.65 }, onClick, title: t('sortHint') },
        `${t(column.label)}${arrow}`,
      );
    }

    /** @param {number} seconds */
    function fmtSeconds(seconds) {
      const value = Math.round(Number(seconds ?? 0));
      if (value < 60) return `${value}s`;
      return `${Math.floor(value / 60)}m${String(value % 60).padStart(2, '0')}`;
    }

    /** @param {string} template @param {object} values */
    function fill(template, values) {
      return String(template).replace(/\{(\w+)\}/g, (_, key) => (values[key] === undefined ? '' : String(values[key])));
    }

    /** @param {object} t @param {string} key */
    function weekday(t, index) {
      return t(`weekday${index}`);
    }

    const POLICY_LABEL = {
      'additions-only': 'policyAdditions',
      all: 'policyAll',
      never: 'policyNever',
    };

    const TRIGGER_LABEL = {
      schedule: 'triggerSchedule',
      manual: 'triggerManual',
      catchup: 'triggerCatchup',
      'pre-existing': 'triggerPre',
    };

    const STATUS_LABEL = {
      ok: 'statusOk',
      failed: 'statusFailed',
      interrupted: 'statusInterrupted',
      running: 'statusRunning',
    };

    const MODE_LABEL = {
      check: 'modeCheck',
      refresh: 'modeRefresh',
      apply: 'modeApply',
    };

    const ROUTE_ERROR = {
      'bad-request': 'routeErrorBadRequest',
      'not-found': 'routeErrorNotFound',
      forbidden: 'routeErrorForbidden',
      'method-not-allowed': 'routeErrorMethod',
      internal: 'routeErrorInternal',
      'bad-body': 'routeErrorBadBody',
      'run-in-progress': 'routeErrorRunning',
      'nothing-pending': 'routeErrorNothingPending',
    };

    /** @param {object} t @param {unknown} failure */
    function errorDetail(t, failure) {
      const code = failure?.code;
      if (typeof code === 'string' && ROUTE_ERROR[code] !== undefined) return t(ROUTE_ERROR[code]);
      const message = failure?.message;
      if (typeof message === 'string' && message.length > 0) {
        const http = /^HTTP (\d+)$/.exec(message);
        if (http !== null) return fill(String(t('errorHttp')), { value: failure?.status ?? http[1] });
        return message;
      }
      return t('errorUnknown');
    }

    // ---- data ---------------------------------------------------------------

    /** @param {string} path @param {object} [body] */
    async function call(path, body) {
      const response = await fetch(`${BASE}${path}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(payload?.error?.message ?? `HTTP ${response.status}`);
        error.status = response.status;
        error.code = payload?.error?.code;
        throw error;
      }
      return payload;
    }

    // ---- panel --------------------------------------------------------------

    function Panel({ t, refreshSeconds, openSettings }) {
      const [data, setData] = React.useState(undefined);
      const [error, setError] = React.useState(undefined);
      const [busy, setBusy] = React.useState(undefined);
      const [note, setNote] = React.useState(undefined);
      const [query, setQuery] = React.useState('');
      const [sort, setSort] = React.useState({ key: 'model', direction: 1 });
      const [log, setLog] = React.useState(undefined);
      const [settingsError, setSettingsError] = React.useState(false);
      const seen = React.useRef(undefined);
      const logRef = React.useRef(undefined);

      const load = React.useCallback(async () => {
        try {
          const next = await call('/summary');
          setData(next);
          setError(undefined);
          if (seen.current === undefined && next?.lastRun?.id !== undefined) {
            seen.current = next.lastRun.id;
            call('/seen', {}).catch(() => {});
          }
        } catch (failure) {
          setError(failure);
        }
      }, []);

      /** The run log as `{ runId, text }`, so the view can follow one run. */
      const fetchLog = React.useCallback(
        async (id) => {
          try {
            const payload = await call(`/log?run=${encodeURIComponent(id)}&tail=1200`);
            setLog({ runId: id, text: payload.text === '' ? t('noLog') : payload.text });
          } catch (failure) {
            setLog({ runId: id, text: `${t('errorTitle')}: ${errorDetail(t, failure)}` });
          }
        },
        [],
      );

      React.useEffect(() => {
        let alive = true;
        const tick = () => {
          if (alive) load();
        };
        tick();
        const timer = setInterval(tick, Math.max(5, Number(refreshSeconds) || 30) * 1000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, [load, refreshSeconds]);

      // Opening the log shows the newest lines: the useful end of a run is the
      // last step, not the header.
      React.useEffect(() => {
        const element = logRef.current;
        if (element !== undefined && element !== null) element.scrollTop = element.scrollHeight;
      }, [log]);

      // While a run is in flight, the open log follows it instead of freezing on
      // the frame that happened to be on screen when the button was pressed.
      const runningRun = data?.running === null || data?.running === undefined ? undefined : data.running.runId;
      const logRun = log === undefined ? undefined : log.runId;
      React.useEffect(() => {
        if (logRun === undefined || runningRun === undefined) return undefined;
        const timer = setInterval(() => fetchLog(logRun), 2500);
        return () => clearInterval(timer);
      }, [logRun, runningRun, fetchLog]);

      const act = async (path, body, label) => {
        setBusy(label);
        setNote(undefined);
        try {
          await call(path, body);
          await load();
        } catch (failure) {
          setNote(failure?.code === 'run-in-progress' ? t('running') : `${t('errorTitle')}: ${errorDetail(t, failure)}`);
        } finally {
          setBusy(undefined);
        }
      };

      const showLog = async (id) => {
        if (log !== undefined) {
          setLog(undefined);
          return;
        }
        await fetchLog(id);
      };

      const openSettingsClick = () => {
        const opened = typeof openSettings === 'function' ? openSettings() : false;
        setSettingsError(!opened);
      };

      const settingsButton = h(
        Tooltip,
        { label: t('openSettings'), side: 'bottom' },
        h(Button, {
          'aria-label': t('openSettings'),
          'data-plugin-settings-shortcut': true,
          icon: h(IconSettingsOutlineRegular, { size: 18 }),
          onClick: openSettingsClick,
        }),
      );

      const renderHeader = (actions = []) =>
        h(
          'header',
          { style: styles.head },
          h(
            'div',
            { style: styles.headText },
            h('h1', { style: styles.h1 }, t('title')),
            h('p', { style: styles.sub }, t('subtitle')),
          ),
          h('div', { style: styles.headerActions }, ...actions, settingsButton),
        );

      const settingsNotice =
        settingsError === false
          ? null
          : h('p', { style: styles.warn, role: 'alert' }, t('settingsUnavailable'));

      if (error !== undefined && data === undefined) {
        return h(
          'div',
          { style: styles.page, 'data-command-code-models-panel': true },
          renderHeader(),
          settingsNotice,
          h('p', { style: styles.warn }, `${t('errorTitle')}: ${errorDetail(t, error)}`),
          h('div', null, h(Button, { variant: 'outline', size: 'sm', onClick: () => load() }, t('retry'))),
        );
      }

      if (data === undefined) {
        return h(
          'div',
          { style: styles.page, 'data-command-code-models-panel': true },
          renderHeader(),
          settingsNotice,
          h('p', { style: styles.note }, t('loading')),
        );
      }

      const schedule = data.schedule ?? {};
      const last = data.lastRun;
      const running = data.running !== null && data.running !== undefined;
      const models = Array.isArray(data.models) ? data.models : [];
      const pending = data.pending;
      const held = Array.isArray(data.held) ? data.held : [];

      const filtered = models.filter((model) => {
        if (query.trim().length === 0) return true;
        const needle = query.trim().toLowerCase();
        return `${model.id} ${model.name} ${model.route}`.toLowerCase().includes(needle);
      });
      const sorted = sortRows(filtered, sort);
      const toggleSort = (key) =>
        setSort((current) =>
          current.key === key ? { key, direction: current.direction === -1 ? 1 : -1 } : { key, direction: 1 },
        );
      const routes = [...new Set(models.map((model) => model.route))];
      const changes = last?.diff ?? null;

      const headerActions = [
        h(
          Button,
          {
            key: 'check',
            variant: 'outline',
            size: 'sm',
            disabled: busy !== undefined || running,
            onClick: () => act('/run', { mode: 'check' }, 'check'),
          },
          busy === 'check' ? t('checking') : t('checkNow'),
        ),
        h(
          Button,
          {
            key: 'refresh',
            variant: 'primary',
            size: 'sm',
            disabled: busy !== undefined || running,
            onClick: () => act('/run', { mode: 'refresh' }, 'refresh'),
          },
          busy === 'refresh' ? t('refreshing') : t('refreshNow'),
        ),
        last === undefined
          ? null
          : h(
              Button,
              {
                key: 'log',
                variant: 'ghost',
                size: 'sm',
                onClick: () => showLog(last.id),
              },
              log === undefined ? t('viewLog') : t('hideLog'),
            ),
        running ? h('span', { key: 'running', style: styles.pill }, t('running')) : null,
      ];

      return h(
        'div',
        { style: styles.page, 'data-command-code-models-panel': true },

        renderHeader(headerActions),
        settingsNotice,
        note === undefined ? null : h('p', { style: styles.warn, role: 'status' }, note),

        h(
          'div',
          { style: styles.grid },
          card(
            t('lastRun'),
            last === undefined
              ? t('never')
              : `${fmtDate(last.startedAt)}${last.trigger === 'pre-existing' ? '' : ` (${fmtRelative(last.startedAt)})`}`,
            last === undefined ? '' : lastRunNote(t, last),
          ),
          card(
            t('nextRun'),
            schedule.enabled === false
              ? t('scheduleOff')
              : `${fmtDate(schedule.nextRunAt)}${schedule.nextRunAt === null ? '' : ` (${fmtRelative(schedule.nextRunAt)})`}`,
            scheduleNote(t, schedule),
          ),
          card(
            t('models'),
            fill(String(t('modelsCount')), { value: models.length, routes: routes.length }),
            routes.map((route) => `${route} ${models.filter((model) => model.route === route).length}`).join(' · '),
          ),
        ),

        log === undefined
          ? null
          : h(
              'div',
              { style: styles.logWrap },
              h(
                'div',
                { style: styles.logBar },
                running ? h('span', { style: styles.pill }, t('logFollowing')) : h('span'),
                h(Button, { variant: 'outline', size: 'sm', onClick: () => setLog(undefined) }, t('hideLog')),
              ),
              h(ResizableLog, {
                text: log.text,
                label: `${t('logTitle')} ${log.runId}`,
                growLabel: t('logGrow'),
                shrinkLabel: t('logShrink'),
                textRef: logRef,
                initialHeight: 360,
                minHeight: 160,
                maxHeight: 720,
              }),
              h('p', { style: styles.note }, t('logHint')),
            ),

        pending === null || pending === undefined
          ? null
          : h(
              'div',
              { style: styles.banner },
              h('strong', null, `${t('held')} (${pending.reason ?? ''})`),
              h('span', { style: styles.note }, t('heldBody')),
              destructiveList(t, pending.diff),
              h(
                'div',
                { style: styles.row },
                h(
                  Button,
                  {
                    variant: 'primary',
                    size: 'sm',
                    disabled: busy !== undefined || running,
                    onClick: () => act('/pending', { action: 'apply' }, 'apply'),
                  },
                  t('applyAnyway'),
                ),
                h(
                  Button,
                  {
                    variant: 'outline',
                    size: 'sm',
                    disabled: busy !== undefined,
                    onClick: () => act('/pending', { action: 'discard' }, 'discard'),
                  },
                  t('discard'),
                ),
              ),
            ),

        held.length === 0
          ? null
          : h(
              'div',
              { style: styles.banner, 'data-command-code-models-held': true },
              h('strong', null, `${t('heldModels')} (${held.length})`),
              h('span', { style: styles.note }, t('heldModelsBody')),
              ...held
                .slice(0, 20)
                .map((item, index) =>
                  h('div', { key: `kept-${index}`, style: styles.mono }, `- ${item.id} · ${item.route}${item.why === undefined ? '' : ` · ${item.why}`}`),
                ),
              h(
                'div',
                { style: styles.row },
                h(
                  Button,
                  {
                    variant: 'primary',
                    size: 'sm',
                    disabled: busy !== undefined || running,
                    onClick: () => act('/run', { mode: 'refresh', policy: 'all' }, 'drop'),
                  },
                  t('heldDrop'),
                ),
              ),
            ),

        h(
          'div',
          { style: styles.section },
          h('h2', { style: styles.h2 }, `${t('changed')} · ${t('lastRun')}`),
          changes === null
            ? h('p', { style: styles.note }, changedNote(t, last))
            : h(
                'div',
                { style: styles.table ? { ...styles.section } : undefined },
                changes.added.length > 0 ? changeGroup(t, t('added'), changes.added.map((item) => addedLine(t, item))) : null,
                changes.changed.length > 0 ? changeGroup(t, t('changed'), changes.changed.map((item) => changedLine(t, item))) : null,
                changes.removed.length > 0 ? changeGroup(t, t('removed'), changes.removed.map((item) => removedLine(t, item))) : null,
                changes.added.length === 0 && changes.changed.length === 0 && changes.removed.length === 0
                  ? h('p', { style: styles.note }, t('nothingChanged'))
                  : null,
              ),
        ),

        h(
          'div',
          { style: styles.section },
          h(
            'div',
            { style: styles.row },
            h('h2', { style: styles.h2 }, t('models')),
            h(Input, {
              'aria-label': t('search'),
              placeholder: t('searchPlaceholder'),
              value: query,
              onChange: (event) => setQuery(event.target.value),
            }),
          ),
          h(
            'table',
            { style: styles.table },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                ...TABLE_COLUMNS.map((column) => h('th', { key: column.key, style: styles.th }, sortHeader(t, column, sort, () => toggleSort(column.key)))),
              ),
            ),
            h(
              'tbody',
              null,
              sorted.slice(0, 300).map((model) =>
                h(
                  'tr',
                  { key: `${model.route}|${model.id}` },
                  h('td', { style: styles.td }, h('span', { style: styles.mono }, model.id), h('div', { style: styles.note }, model.name)),
                  h('td', { style: styles.td }, model.route.replace('command-code-goat', 'goat')),
                  h('td', { style: styles.td }, fmtContext(model.contextWindow)),
                  h('td', { style: styles.td }, priceCell(t, model.price, 'input')),
                  h('td', { style: styles.td }, priceCell(t, model.price, 'output')),
                  h('td', { style: styles.td }, priceCell(t, model.price, 'cacheRead')),
                  h('td', { style: styles.td }, priceCell(t, model.price, 'cacheWrite')),
                  h('td', { style: styles.td }, capabilitiesText(t, model)),
                  h('td', { style: styles.td }, model.ladder === false ? t('no') : model.ladder.length === 0 ? t('none') : model.ladder.join('/')),
                ),
              ),
            ),
          ),
          filtered.length === 0 ? h('p', { style: styles.note }, t('none')) : null,
          h('p', { style: styles.note }, `${t('priceUnit')} · ${t('sortHint')}`),
          Array.isArray(data.prices?.missing) && data.prices.missing.length > 0
            ? h('p', { style: styles.note }, fill(String(t('pricesMissing')), { value: data.prices.missing.length }))
            : null,
        ),

        h(
          'div',
          { style: styles.section },
          h('h2', { style: styles.h2 }, t('history')),
          data.runs.length === 0
            ? h('p', { style: styles.note }, t('noRuns'))
            : h(
                'table',
                { style: styles.table },
                h(
                  'tbody',
                  null,
                  data.runs.map((run) =>
                    h(
                      'tr',
                      { key: run.id },
                      h('td', { style: styles.td }, fmtDate(run.startedAt)),
                      h('td', { style: styles.td }, t(TRIGGER_LABEL[run.trigger] ?? 'triggerManual')),
                      h('td', { style: styles.td }, MODE_LABEL[run.mode] === undefined ? run.mode : t(MODE_LABEL[run.mode])),
                      h('td', { style: styles.td }, t(STATUS_LABEL[run.status] ?? run.status)),
                      h(
                        'td',
                        { style: styles.td },
                        run.diff === null || run.diff === undefined
                          ? ''
                          : `+${run.diff.added?.length ?? 0} / -${run.diff.removed?.length ?? 0} / ~${run.diff.changed?.length ?? 0}`,
                      ),
                      h('td', { style: styles.td }, run.error === null || run.error === undefined ? '' : run.error),
                    ),
                  ),
                ),
              ),
        ),

        healthNotes(t, data.health),

        h('p', { style: styles.note }, t('footer')),
        h('p', { style: styles.note }, fill(String(t('sources')), { value: data.health?.stateDir?.path ?? '' })),
      );
    }

    /**
     * The one-line note under the last-refresh date: how it was triggered, how
     * it ended, and whether it wrote anything. A seeded run says it predates the
     * plugin once, not twice.
     *
     * @param {object} t @param {object} last
     */
    function lastRunNote(t, last) {
      const parts = [];
      if (last.seeded === true) parts.push(t('triggerPre'));
      else if (last.trigger !== undefined) parts.push(t(TRIGGER_LABEL[last.trigger] === undefined ? last.trigger : t(TRIGGER_LABEL[last.trigger])));
      parts.push(t(STATUS_LABEL[last.status] === undefined ? last.status : t(STATUS_LABEL[last.status])));
      if (last.applied === true) parts.push(t('applied'));
      else if (last.staged === true) parts.push(t('staged'));
      if (last.filtered === true) parts.push(t('filtered'));
      return parts.filter(Boolean).join(' · ');
    }

    /**
     * Subtitle of the "next run" card.
     *
     * A due window that failed stays due until it succeeds, so the card has to
     * say what the scheduler does in between: how many attempts failed and when
     * the next one is allowed. Without it a failed run looks like a stalled one.
     *
     * @param {object} t @param {object} schedule
     */
    function scheduleNote(t, schedule) {
      const base = `${weekday(t, schedule.weekday ?? 0)} ${schedule.time ?? ''} ${schedule.timeZone ?? ''} · ${t('policy')}: ${t(POLICY_LABEL[schedule.policy] ?? 'policyAdditions')}`;
      if (schedule.lastAttemptStatus !== 'failed') return base;
      const failures = Number(schedule.failures ?? 0);
      const retryAt = schedule.lastSkipped?.retryAt;
      const gaveUp = schedule.lastSkipped?.reason === 'gave-up';
      const when =
        typeof retryAt === 'string'
          ? `${t('retryAt')} ${fmtDate(retryAt)}`
          : fill(String(t('retryIn')), { value: Number(schedule.retryMinutes ?? 60) });
      const state = gaveUp
        ? fill(String(t('retriesGivenUp')), { value: failures })
        : fill(String(t('retriesPending')), { value: failures });
      return `${base} · ${state} · ${when}`;
    }

    /**
     * What to say under "Changed" when the run carries no diff: the reason the
     * page has nothing to compare, never a generic "nothing changed".
     *
     * @param {object} t @param {object | undefined} last
     */
    function changedNote(t, last) {
      if (last === undefined) return t('noRuns');
      if (last.seeded === true) return t('noDiffRecorded');
      const reason = last.decision?.reason;
      if (reason === 'in-sync') return t('inSync');
      if (reason === 'nothing-to-add') return t('nothingToAdd');
      if (last.mode === 'check') return t('checkOnly');
      if (last.mode === 'apply') return t('appliedOnRequest');
      if (last.status === 'failed') return last.error ?? t('statusFailed');
      return t('nothingChanged');
    }

    /** @param {string} label @param {string} value @param {string} note */
    function card(label, value, note) {
      return h(
        'div',
        { style: styles.card },
        h('div', { style: styles.cardLabel }, label),
        h('div', { style: styles.cardValue }, value),
        note === undefined || note === '' ? null : h('div', { style: styles.cardNote }, note),
      );
    }

    /** @param {object} t @param {string} title @param {string[]} lines */
    function changeGroup(t, title, lines) {
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
        h('div', { style: styles.cardLabel }, `${title} (${lines.length})`),
        ...lines.map((line, index) => h('div', { key: `${title}-${index}`, style: styles.mono }, line)),
      );
    }

    function addedLine(t, item) {
      const context = fill(String(t('contextLabel')), { value: fmtContext(item.contextWindow) });
      return `+ ${item.id} · ${item.route} · ${context} · ${capabilitiesText(t, item)}`;
    }

    function removedLine(t, item) {
      const suffix = Array.isArray(item.pinnedBy) && item.pinnedBy.length > 0 ? ` · ${fill(String(t('removedPinned')), { value: item.pinnedBy.join(', ') })}` : '';
      return `- ${item.id} · ${item.route}${suffix}`;
    }

    function changedLine(t, item) {
      const parts = (item.fields ?? []).map((field) => {
        if (field.field === 'contextWindow') return fill(String(t('reasonContext')), { value: `${fmtContext(field.before)} -> ${fmtContext(field.after)}` });
        if (field.field === 'maxTokens') return fill(String(t('reasonMaxTokens')), { value: `${fmtTokens(field.before)} -> ${fmtTokens(field.after)}` });
        if (field.field === 'reasoningEfforts') return fill(String(t('reasonLadder')), { value: `${field.before} -> ${field.after}` });
        if (field.field === 'input') return t('reasonVision');
        return `${field.field}: ${field.before} -> ${field.after}`;
      });
      return `~ ${item.id} · ${item.route} · ${parts.join('; ')}`;
    }

    /** @param {object} t @param {object | null} diff */
    function destructiveList(t, diff) {
      const items = Array.isArray(diff?.destructive) ? diff.destructive : [];
      if (items.length === 0) return null;
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '2px' } },
        ...items.slice(0, 20).map((item, index) =>
          h(
            'div',
            { key: `d-${index}`, style: styles.mono },
            `${item.id} · ${item.kind} · ${item.reason ?? ''}${Array.isArray(item.pinnedBy) && item.pinnedBy.length > 0 ? ` · ${fill(String(t('removedPinned')), { value: item.pinnedBy.join(', ') })}` : ''}`,
          ),
        ),
      );
    }

    /** @param {object} t @param {object | undefined} health */
    function healthNotes(t, health) {
      if (health === undefined) return null;
      const notes = [];
      if (Array.isArray(health.toolkit?.missing) && health.toolkit.missing.length > 0) notes.push(fill(String(t('healthMissingToolkit')), { value: health.toolkit.missing.join(', ') }));
      if (Array.isArray(health.skillScripts?.missing) && health.skillScripts.missing.length > 0) notes.push(fill(String(t('healthMissingSkill')), { value: health.skillScripts.missing.join(', ') }));
      if (health.credential?.configured === false) notes.push(t('healthNoCredential'));
      if (health.profile?.readable === false) notes.push(t('healthNoProfile'));
      if (health.stateDir?.writable === false) notes.push(fill(String(t('healthStateNotWritable')), { value: health.stateDir.path }));
      if (health.settings?.available === false) notes.push(t('healthSettings'));
      if (notes.length === 0) return null;
      return h('div', { style: styles.banner }, ...notes.map((note, index) => h('p', { key: `h-${index}`, style: styles.warn }, note)));
    }

    // ---- sidebar ------------------------------------------------------------

    function Sidebar() {
      const [badge, setBadge] = React.useState(undefined);
      React.useEffect(() => {
        let alive = true;
        const tick = async () => {
          try {
            const payload = await call('/summary?fields=badge');
            if (alive) setBadge(payload);
          } catch {
            if (alive) setBadge(undefined);
          }
        };
        tick();
        const timer = setInterval(tick, 60_000);
        return () => {
          alive = false;
          clearInterval(timer);
        };
      }, []);
      return h(
        'span',
        { style: { position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' } },
        h(
          'svg',
          {
            width: 18,
            height: 18,
            viewBox: '0 0 24 24',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 1.7,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          },
          h('path', { d: 'M20 11a8 8 0 1 0-2.3 5.7' }),
          h('path', { d: 'M20 4v7h-7' }),
          h('path', { d: 'M9 10h5M9 13.5h5M9 17h3' }),
        ),
        badge?.unread === true ? h('span', { style: styles.dot, 'data-command-code-models-unread': true }) : null,
        badge?.pending === true ? h('span', { style: styles.dotWarning, 'data-command-code-models-pending': true }, null) : null,
      );
    }

    // ---- configuration form -------------------------------------------------

    /** Settings categories: one tab per option family. */
    const TABS = [
      { value: 'schedule', label: 'tabSchedule', id: 'command-code-models-tab-schedule', panelId: 'command-code-models-panel-schedule' },
      { value: 'run', label: 'tabRun', id: 'command-code-models-tab-run', panelId: 'command-code-models-panel-run' },
      { value: 'system', label: 'tabSystem', id: 'command-code-models-tab-system', panelId: 'command-code-models-panel-system' },
    ];

    /** Field definitions, in render order: path into the config, kind, label, tab. */
    const FIELDS = [
      { path: ['schedule', 'enabled'], kind: 'boolean', label: 'cfgEnabled', tab: 'schedule' },
      { path: ['schedule', 'weekday'], kind: 'weekday', label: 'cfgWeekday', tab: 'schedule' },
      { path: ['schedule', 'time'], kind: 'time', label: 'cfgTime', tab: 'schedule' },
      { path: ['schedule', 'timeZone'], kind: 'zone', label: 'cfgTimeZone', hint: 'hintTimeZone', tab: 'schedule' },
      { path: ['schedule', 'policy'], kind: 'policy', label: 'cfgPolicy', hint: 'hintPolicy', tab: 'schedule' },
      { path: ['schedule', 'catchUp'], kind: 'boolean', label: 'cfgCatchUp', tab: 'schedule' },
      { path: ['schedule', 'retryMinutes'], kind: 'number', label: 'cfgRetryMinutes', min: 0, max: 1440, tab: 'schedule' },
      { path: ['schedule', 'maxRetries'], kind: 'number', label: 'cfgMaxRetries', min: 1, max: 20, tab: 'schedule' },
      { path: ['run', 'prove'], kind: 'boolean', label: 'cfgProve', tab: 'run' },
      { path: ['run', 'verifyAfterApply'], kind: 'boolean', label: 'cfgVerify', tab: 'run' },
      { path: ['panel', 'refreshSeconds'], kind: 'number', label: 'cfgRefresh', min: 5, max: 600, tab: 'system' },
      { path: ['paths', 'profile'], kind: 'text', label: 'cfgProfiles', hint: 'hintProfiles', tab: 'system' },
    ];

    const DEFAULTS = {
      schedule: { enabled: true, weekday: 0, time: '03:00', timeZone: 'America/Sao_Paulo', policy: 'additions-only', catchUp: true, retryMinutes: 60, maxRetries: 3 },
      run: { prove: true, verifyAfterApply: false },
      panel: { refreshSeconds: 30 },
      paths: { profile: 'web,headless' },
    };

    /**
     * Read a field from the settings snapshot.
     *
     * The service projects `value` as the effective configuration, nested. A
     * deployment that hands back flattened keys would otherwise render empty
     * inputs, so the dotted key is tried as well.
     *
     * @param {unknown} value @param {string[]} path
     */
    function at(value, path) {
      let cursor = value;
      for (const key of path) {
        if (cursor === null || typeof cursor !== 'object') {
          cursor = undefined;
          break;
        }
        cursor = cursor[key];
      }
      if (cursor !== undefined) return cursor;
      if (value !== null && typeof value === 'object') return value[path.join('.')];
      return undefined;
    }

    /** @param {object} state @param {object} draft */
    function toOps(state, draft) {
      const ops = [];
      for (const field of FIELDS) {
        const next = draft[pathKey(field.path)];
        if (next === undefined) continue;
        const value = coerce(field, next);
        if (value === undefined) continue;
        // A field the stored config does not carry resolves to its schema
        // default, and the draft starts from that same default. Comparing with
        // the stored raw value would make the first save after a schema upgrade
        // write every new field, which is not a change the operator made.
        const stored = at(state?.value, field.path);
        const effective = stored === undefined ? at(DEFAULTS, field.path) : stored;
        if (value === effective) continue;
        ops.push({ op: 'set', path: field.path, value });
      }
      return ops;
    }

    /** @param {object} field @param {unknown} raw */
    function coerce(field, raw) {
      if (field.kind === 'boolean') return raw === true || raw === 'true';
      if (field.kind === 'number' || field.kind === 'weekday') {
        const number = Number(raw);
        if (!Number.isFinite(number)) return undefined;
        return field.kind === 'weekday' ? Math.min(6, Math.max(0, Math.round(number))) : Math.min(field.max ?? 600, Math.max(field.min ?? 0, Math.round(number)));
      }
      if (field.kind === 'time') return /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(raw)) ? String(raw) : undefined;
      if (field.kind === 'text') {
        const names = String(raw ?? '')
          .split(',')
          .map((name) => name.trim())
          .filter((name) => name.length > 0);
        return names.length > 0 ? names.join(',') : undefined;
      }
      return String(raw);
    }

    /** @param {string[]} path */
    function pathKey(path) {
      return path.join('.');
    }

    /** @param {object} state @param {object} draft */
    function readDraft(state, draft) {
      const next = { ...(draft ?? {}) };
      for (const field of FIELDS) {
        if (next[pathKey(field.path)] !== undefined) continue;
        const value = at(state?.value, field.path) ?? at(DEFAULTS, field.path);
        if (value !== undefined) next[pathKey(field.path)] = value;
      }
      return next;
    }

    /** @param {object | undefined} form */
    function readConfigSnapshot(form) {
      if (form === undefined || form === null || typeof form.getSnapshot !== 'function') {
        return { status: 'unavailable', value: undefined, revision: undefined, writable: false };
      }
      try {
        const snapshot = form.getSnapshot();
        if (snapshot !== null && typeof snapshot === 'object') return snapshot;
      } catch {
        // A failing form read is shown as unavailable instead of crashing the page.
      }
      return { status: 'unavailable', value: undefined, revision: undefined, writable: false };
    }

    function ConfigForm({ view, form, t }) {
      const [snapshot, setSnapshot] = React.useState(() => readConfigSnapshot(form));
      const [draft, setDraft] = React.useState(() => readDraft(readConfigSnapshot(form)));
      const [saveStatus, setSaveStatus] = React.useState('idle');
      const [tab, setTab] = React.useState('schedule');

      React.useEffect(() => {
        setSnapshot(readConfigSnapshot(form));
        if (form === undefined || form === null || typeof form.subscribe !== 'function') return undefined;
        const unsubscribe = form.subscribe(() => setSnapshot(readConfigSnapshot(form)));
        return typeof unsubscribe === 'function' ? unsubscribe : undefined;
      }, [form]);

      const revision = snapshot?.revision;
      React.useEffect(() => {
        setDraft(readDraft(snapshot));
        setSaveStatus('idle');
      }, [revision]);

      if (view === 'summary') return h('span', null, t('configSummary'));

      const syncStatus = snapshot?.status;
      if (form === undefined || form === null || syncStatus === 'unavailable') {
        return h(
          'div',
          {
            style: styles.settingsRoot,
            'data-plugin-settings': true,
            'data-command-code-models-config': true,
            'data-config-status': 'unavailable',
          },
          h('p', { style: styles.note }, t('cfgUnavailable')),
        );
      }

      if (syncStatus !== 'ready') {
        return h(
          'div',
          {
            style: styles.settingsRoot,
            'data-plugin-settings': true,
            'data-command-code-models-config': true,
            'data-config-status': 'loading',
          },
          h('p', { style: styles.note }, t('cfgLoading')),
        );
      }

      const state = snapshot;
      const editable = state?.writable === true && saveStatus !== 'saving';
      const pending = toOps(state, draft);

      const setField = (key, value) => {
        setDraft((current) => ({ ...current, [key]: value }));
        setSaveStatus('idle');
      };

      const update = (key) => (event) => {
        setField(key, event?.target?.value);
      };

      const save = () => {
        const ops = toOps(state, draft);
        if (ops.length === 0) return;
        setSaveStatus('saving');
        Promise.resolve(form.mutate(ops, state.revision)).then(
          (accepted) => setSaveStatus(accepted === false ? 'refused' : 'saved'),
          () => setSaveStatus('failed'),
        );
      };

      const reset = () => {
        const ops = FIELDS.map((field) => ({ op: 'unset', path: field.path }));
        setSaveStatus('saving');
        Promise.resolve(form.mutate(ops, state.revision)).then(
          (accepted) => {
            setSaveStatus(accepted === false ? 'refused' : 'saved');
            setDraft(readDraft({ value: DEFAULTS }));
          },
          () => setSaveStatus('failed'),
        );
      };

      const fieldControl = (field) => {
        const key = pathKey(field.path);
        const value = draft[key];
        const disabled = !editable;
        const label = t(field.label);
        const id = `command-code-models-field-${key.replace(/\./g, '-')}`;
        if (field.kind === 'boolean') {
          return {
            control: h(Switch, {
              checked: value === true,
              onChange: (next) => setField(key, next),
              label,
              disabled,
              title: label,
            }),
          };
        }
        if (field.kind === 'weekday') {
          return {
            select: true,
            control: h(SearchableSelect, {
              label,
              value: Number(value ?? 0),
              options: [0, 1, 2, 3, 4, 5, 6].map((index) => ({ value: index, label: weekday(t, index) })),
              onChange: (next) => setField(key, next),
              placeholder: t('selectPlaceholder'),
              searchLabel: t('searchOptions'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSearch'),
              disabled,
            }),
          };
        }
        if (field.kind === 'policy') {
          return {
            select: true,
            control: h(SearchableSelect, {
              label,
              value: String(value ?? 'additions-only'),
              options: ['additions-only', 'all', 'never'].map((policy) => ({ value: policy, label: t(POLICY_LABEL[policy]) })),
              onChange: (next) => setField(key, next),
              placeholder: t('selectPlaceholder'),
              searchLabel: t('searchOptions'),
              emptyMessage: t('noMatches'),
              clearLabel: t('clearSearch'),
              disabled,
            }),
          };
        }
        if (field.kind === 'time') {
          return {
            id,
            control: h(Input, {
              id,
              'aria-label': label,
              type: 'time',
              value: String(value ?? ''),
              disabled,
              style: { minWidth: '120px' },
              onChange: update(key),
            }),
          };
        }
        if (field.kind === 'zone') {
          return {
            id,
            control: h(Input, {
              id,
              'aria-label': label,
              type: 'text',
              value: String(value ?? ''),
              disabled,
              style: { minWidth: '220px' },
              onChange: update(key),
            }),
          };
        }
        if (field.kind === 'text') {
          return {
            id,
            control: h(Input, {
              id,
              'aria-label': label,
              type: 'text',
              value: String(value ?? ''),
              disabled,
              style: { minWidth: '220px' },
              onChange: update(key),
            }),
          };
        }
        return {
          id,
          control: h(Input, {
            id,
            'aria-label': label,
            type: 'number',
            value: String(value ?? ''),
            min: field.min,
            max: field.max,
            disabled,
            style: { minWidth: '100px' },
            onChange: update(key),
          }),
        };
      };

      const renderField = (field) => {
        const key = pathKey(field.path);
        const spec = fieldControl(field);
        const label = t(field.label);
        return h(
          'div',
          { key, style: styles.field, 'data-field': key },
          spec.select === true
            ? null
            : h(
                spec.id === undefined ? 'span' : 'label',
                { ...(spec.id === undefined ? {} : { htmlFor: spec.id }), style: styles.fieldLabel },
                label,
              ),
          spec.control,
          field.hint === undefined ? null : h('p', { style: styles.fieldHint }, t(field.hint)),
        );
      };

      const statusText =
        saveStatus === 'saved'
          ? t('cfgSaved')
          : saveStatus === 'saving'
            ? t('cfgSaving')
            : saveStatus === 'refused'
              ? t('cfgRefused')
              : saveStatus === 'failed'
                ? t('cfgFailed')
                : pending.length > 0
                  ? t('cfgDirty')
                  : '';

      const tabItems = TABS.map((item) => ({
        value: item.value,
        label: t(item.label),
        id: item.id,
        panelId: item.panelId,
      }));
      const activeTab = TABS.find((item) => item.value === tab) ?? TABS[0];
      const visibleFields = FIELDS.filter((field) => field.tab === activeTab.value);

      return h(
        'div',
        {
          style: styles.form,
          'data-plugin-settings': true,
          'data-command-code-models-config': true,
          'data-config-status': 'ready',
        },
        h('p', { style: styles.note }, t('configIntro')),
        h(SegmentedTabs, {
          items: tabItems,
          value: activeTab.value,
          onChange: setTab,
          label: t('settingsCategories'),
          size: 'sm',
        }),
        h(
          'div',
          {
            role: 'tabpanel',
            id: activeTab.panelId,
            'aria-labelledby': activeTab.id,
            style: styles.formPanel,
          },
          ...visibleFields.map(renderField),
        ),
        state?.writable === true ? null : h('p', { style: styles.note }, t('cfgReadOnly')),
        h(
          'div',
          { style: styles.formActions },
          h(
            Button,
            {
              variant: 'primary',
              size: 'sm',
              disabled: !editable || pending.length === 0,
              onClick: save,
            },
            t('cfgSave'),
          ),
          h(
            Button,
            {
              variant: 'outline',
              size: 'sm',
              disabled: !editable,
              onClick: reset,
            },
            t('cfgDefaults'),
          ),
          h('span', { style: styles.note, role: 'status' }, statusText),
        ),
      );
    }

    // ---- registration -------------------------------------------------------

    function apply(ctx, config) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, pt, es, zh }), 'command-code-models: dictionaries');

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 27,
            locale: NS,
            label: () => t('panel'),
          },
          Sidebar,
        ),
      );

      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              t,
              refreshSeconds: Number(config?.panel?.refreshSeconds) || 30,
              openSettings: () => openPluginSettings(ctx, PACKAGE_NAME),
            }),
          },
          Panel,
        ),
      );

      const ConfigPage = (props) => {
        const form = typeof ctx?.get === 'function' ? ctx.get('configForms')?.get('command-code-models') : undefined;
        return h(ConfigForm, { ...props, form });
      };

      ctx.slots.inject('plugins.bundle.config', () =>
        ctx.slots.register(
          {
            name: 'plugins.bundle.config',
            key: PACKAGE_NAME,
            locale: NS,
          },
          ConfigPage,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
