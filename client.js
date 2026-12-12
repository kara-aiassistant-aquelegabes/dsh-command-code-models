/**
 * Command Code models panel.
 *
 * One sidebar entry, one page, and the configuration form the Plugins page opens
 * for this bundle. The page reads one same-origin JSON route and never touches
 * the run log or the profile patch directly, so the decisions about what may be
 * applied stay on the host.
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
    const h = React.createElement;

    const NS = 'command-code-models';
    const PANEL_ID = 'command-code-models';
    const BASE = '/command-code-models';
    /** The Plugins page keys the row form by bundle name and row id. */
    const ROW_KEY = '@kara/dsh-command-code-models#command-code-models';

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
      viewLog: 'View log',
      hideLog: 'Hide log',
      logTitle: 'Log of run',
      logFollowing: 'following the run',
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
      errorTitle: 'The host did not answer',
      retry: 'Try again',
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
      configSummary: 'When the catalog refresh runs, and what it may apply on its own',
      configIntro:
        'The refresh runs the same pipeline as the skill: drift check, collection, proofs only for models without one, catalog, dialects, then the generated block. In steady state a run costs no credit.',
      cfgEnabled: 'Run on a schedule',
      cfgWeekday: 'Day of the week',
      cfgTime: 'Time',
      cfgTimeZone: 'Time zone',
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
      cfgUnavailable: 'Configuration is not available yet. The settings service has no form for this row: open the Plugins page and check whether the entry shows a Problem badge, or edit the profile patch by hand.',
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

    const ptBR = {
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
      viewLog: 'Ver log',
      hideLog: 'Ocultar log',
      logTitle: 'Log da execução',
      logFollowing: 'acompanhando',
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
      colCacheRead: 'Cache read',
      colCacheWrite: 'Cache write',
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
      errorTitle: 'O host não respondeu',
      retry: 'Tentar de novo',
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
      configSummary: 'Quando a atualização do catálogo roda, e o que ela pode aplicar sozinha',
      configIntro:
        'A atualização roda o mesmo pipeline da skill: checagem de deriva, coleta, provas só dos modelos sem prova, catálogo, dialetos e então o bloco gerado. Em regime normal uma execução não gasta crédito.',
      cfgEnabled: 'Rodar no horário',
      cfgWeekday: 'Dia da semana',
      cfgTime: 'Horário',
      cfgTimeZone: 'Fuso',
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
      cfgUnavailable: 'A configuração ainda não está disponível. O serviço de configurações não tem formulário para esta row: veja na página de Plugins se a entrada mostra o selo Problem, ou edite o patch do perfil à mão.',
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
      head: { display: 'flex', flexDirection: 'column', gap: '4px' },
      h1: { margin: 0, fontSize: '18px', fontWeight: 600 },
      sub: { margin: 0, opacity: 0.7, fontSize: '12.5px' },
      row: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' },
      grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' },
      card: {
        border: '1px solid color-mix(in srgb, currentColor 16%, transparent)',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '3px',
        background: 'color-mix(in srgb, currentColor 3%, transparent)',
      },
      cardLabel: { fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', opacity: 0.6 },
      cardValue: { fontSize: '14px', fontWeight: 500 },
      cardNote: { fontSize: '11.5px', opacity: 0.65 },
      button: {
        padding: '5px 11px',
        font: 'inherit',
        fontSize: '12.5px',
        color: 'inherit',
        background: 'transparent',
        border: '1px solid color-mix(in srgb, currentColor 40%, transparent)',
        borderRadius: '7px',
        cursor: 'pointer',
      },
      buttonPrimary: {
        padding: '5px 11px',
        font: 'inherit',
        fontSize: '12.5px',
        color: 'var(--dsw-alias-label-inverted, #fff)',
        background: 'var(--dsw-alias-brand, #2f6fed)',
        border: '1px solid transparent',
        borderRadius: '7px',
        cursor: 'pointer',
      },
      pill: {
        fontSize: '11.5px',
        padding: '1px 7px',
        borderRadius: '999px',
        border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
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
        borderBottom: '1px solid color-mix(in srgb, currentColor 18%, transparent)',
        whiteSpace: 'nowrap',
      },
      thButton: {
        appearance: 'none',
        font: 'inherit',
        fontWeight: 500,
        fontSize: '12.5px',
        color: 'inherit',
        background: 'transparent',
        border: 0,
        padding: 0,
        cursor: 'pointer',
        textAlign: 'left',
        whiteSpace: 'nowrap',
      },
      td: { padding: '4px 8px', borderBottom: '1px solid color-mix(in srgb, currentColor 8%, transparent)' },
      mono: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' },
      input: {
        padding: '4px 8px',
        font: 'inherit',
        fontSize: '12.5px',
        color: 'inherit',
        background: 'transparent',
        border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
        borderRadius: '7px',
        minWidth: '200px',
      },
      banner: {
        border: '1px solid color-mix(in srgb, #e0a800 55%, transparent)',
        background: 'color-mix(in srgb, #e0a800 12%, transparent)',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '7px',
      },
      // A `pre` inside a column flex container shrinks to nothing, so the log
      // keeps a fixed height and refuses to flex: a 40-pixel strip of a 170-line
      // run is not a log view.
      logWrap: { display: 'flex', flexDirection: 'column', gap: '6px', flexShrink: 0 },
      logBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' },
      logBox: {
        margin: 0,
        padding: '10px 12px',
        height: '360px',
        minHeight: '160px',
        flexShrink: 0,
        overflow: 'auto',
        background: 'color-mix(in srgb, currentColor 6%, transparent)',
        border: '1px solid color-mix(in srgb, currentColor 12%, transparent)',
        borderRadius: '8px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: '11.5px',
        lineHeight: 1.45,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overscrollBehavior: 'contain',
      },
      note: { margin: 0, fontSize: '11.5px', opacity: 0.65 },
      warn: { margin: 0, fontSize: '12px', color: 'var(--dsw-alias-label-warning, inherit)' },
      dot: {
        position: 'absolute',
        top: '-1px',
        right: '-1px',
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        background: 'var(--dsw-alias-brand, #2f6fed)',
      },
      form: { display: 'grid', gap: '10px', marginTop: '14px' },
      formRow: { display: 'grid', gridTemplateColumns: 'minmax(180px, 260px) 1fr', gap: '6px 16px', alignItems: 'center' },
      formLabel: { fontSize: '12.5px' },
      formHint: { gridColumn: '1 / -1', fontSize: '11.5px', opacity: 0.6, margin: 0 },
      select: {
        padding: '4px 8px',
        font: 'inherit',
        fontSize: '12.5px',
        color: 'inherit',
        background: 'transparent',
        border: '1px solid color-mix(in srgb, currentColor 30%, transparent)',
        borderRadius: '7px',
      },
    };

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
        'button',
        { type: 'button', style: { ...styles.thButton, opacity: active ? 1 : 0.65 }, onClick, title: t('sortHint') },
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

    function Panel({ t, refreshSeconds }) {
      const [data, setData] = React.useState(undefined);
      const [error, setError] = React.useState(undefined);
      const [busy, setBusy] = React.useState(undefined);
      const [note, setNote] = React.useState(undefined);
      const [query, setQuery] = React.useState('');
      const [sort, setSort] = React.useState({ key: 'model', direction: 1 });
      const [log, setLog] = React.useState(undefined);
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
            setLog({ runId: id, text: `${t('errorTitle')}: ${failure.message}` });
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
          setNote(failure?.code === 'run-in-progress' ? t('running') : `${t('errorTitle')}: ${failure.message}`);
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

      if (error !== undefined && data === undefined) {
        return h(
          'div',
          { style: styles.page, 'data-command-code-models-panel': true },
          h('div', { style: styles.head }, h('h1', { style: styles.h1 }, t('title'))),
          h('p', { style: styles.warn }, `${t('errorTitle')}: ${error.message}`),
          h('div', null, h('button', { type: 'button', style: styles.button, onClick: () => load() }, t('retry'))),
        );
      }

      if (data === undefined) {
        return h('div', { style: styles.page, 'data-command-code-models-panel': true }, h('p', { style: styles.note }, '...'));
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

      return h(
        'div',
        { style: styles.page, 'data-command-code-models-panel': true },

        h(
          'div',
          { style: styles.head },
          h('h1', { style: styles.h1 }, t('title')),
          h('p', { style: styles.sub }, t('subtitle')),
        ),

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

        h(
          'div',
          { style: styles.row },
          h(
            'button',
            {
              type: 'button',
              style: styles.button,
              disabled: busy !== undefined || running,
              onClick: () => act('/run', { mode: 'check' }, 'check'),
            },
            busy === 'check' ? t('checking') : t('checkNow'),
          ),
          h(
            'button',
            {
              type: 'button',
              style: styles.buttonPrimary,
              disabled: busy !== undefined || running,
              onClick: () => act('/run', { mode: 'refresh' }, 'refresh'),
            },
            busy === 'refresh' ? t('refreshing') : t('refreshNow'),
          ),
          last === undefined ? null : h('button', { type: 'button', style: styles.button, onClick: () => showLog(last.id) }, log === undefined ? t('viewLog') : t('hideLog')),
          running ? h('span', { style: styles.pill }, t('running')) : null,
          note === undefined ? null : h('span', { style: styles.warn }, note),
        ),

        log === undefined
          ? null
          : h(
              'div',
              { style: styles.logWrap },
              h(
                'div',
                { style: styles.logBar },
                h('span', { style: styles.cardLabel }, `${t('logTitle')} ${log.runId}`),
                h(
                  'div',
                  { style: styles.row },
                  running ? h('span', { style: styles.pill }, t('logFollowing')) : null,
                  h('button', { type: 'button', style: styles.button, onClick: () => setLog(undefined) }, t('hideLog')),
                ),
              ),
              h('pre', { style: styles.logBox, ref: logRef }, log.text),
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
                h('button', { type: 'button', style: styles.buttonPrimary, disabled: busy !== undefined || running, onClick: () => act('/pending', { action: 'apply' }, 'apply') }, t('applyAnyway')),
                h('button', { type: 'button', style: styles.button, disabled: busy !== undefined, onClick: () => act('/pending', { action: 'discard' }, 'discard') }, t('discard')),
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
                  'button',
                  {
                    type: 'button',
                    style: styles.buttonPrimary,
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
            h('input', {
              style: { ...styles.input, minWidth: '180px' },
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
                  h('td', { style: styles.td }, capabilities(model).join(' · ')),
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
                      h('td', { style: styles.td }, run.mode),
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
      const caps = capabilities(item).join(' · ');
      return `+ ${item.id} · ${item.route} · ctx ${fmtContext(item.contextWindow)} · ${caps}`;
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
        badge?.pending === true ? h('span', { ...styles.dot, background: 'var(--dsw-alias-label-warning, #e0a800)', right: '-5px' }, null) : null,
      );
    }

    // ---- configuration form -------------------------------------------------

    /** Field definitions, in render order: path into the config, kind, label. */
    const FIELDS = [
      { path: ['schedule', 'enabled'], kind: 'boolean', label: 'cfgEnabled' },
      { path: ['schedule', 'weekday'], kind: 'weekday', label: 'cfgWeekday' },
      { path: ['schedule', 'time'], kind: 'time', label: 'cfgTime' },
      { path: ['schedule', 'timeZone'], kind: 'zone', label: 'cfgTimeZone' },
      { path: ['schedule', 'policy'], kind: 'policy', label: 'cfgPolicy' },
      { path: ['schedule', 'catchUp'], kind: 'boolean', label: 'cfgCatchUp' },
      { path: ['schedule', 'retryMinutes'], kind: 'number', label: 'cfgRetryMinutes', min: 0, max: 1440 },
      { path: ['schedule', 'maxRetries'], kind: 'number', label: 'cfgMaxRetries', min: 1, max: 20 },
      { path: ['run', 'prove'], kind: 'boolean', label: 'cfgProve' },
      { path: ['run', 'verifyAfterApply'], kind: 'boolean', label: 'cfgVerify' },
      { path: ['panel', 'refreshSeconds'], kind: 'number', label: 'cfgRefresh', min: 5, max: 600 },
      { path: ['paths', 'profile'], kind: 'text', label: 'cfgProfiles', hint: 'hintProfiles' },
    ];

    const DEFAULTS = {
      schedule: { enabled: true, weekday: 0, time: '03:00', timeZone: 'America/Sao_Paulo', policy: 'additions-only', catchUp: true, retryMinutes: 60, maxRetries: 3 },
      run: { prove: true, verifyAfterApply: false },
      panel: { refreshSeconds: 30 },
      paths: { profile: 'web,headless' },
    };

    const ZONES = [
      'America/Sao_Paulo',
      'America/New_York',
      'America/Chicago',
      'America/Los_Angeles',
      'Europe/Lisbon',
      'Europe/London',
      'Europe/Berlin',
      'UTC',
    ];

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

    function ConfigForm({ view, form, t }) {
      const state = form?.state;
      const [draft, setDraft] = React.useState(() => readDraft(state));
      const [status, setStatus] = React.useState('idle');
      const revision = state?.revision;

      React.useEffect(() => {
        setDraft(readDraft(state));
        setStatus('idle');
      }, [revision]);

      if (view === 'summary') return h('span', null, t('configSummary'));
      if (form === undefined) return h('p', { style: styles.note }, t('cfgUnavailable'));

      const editable = state?.writable === true && status !== 'saving';
      const pending = toOps(state, draft);

      const update = (key) => (event) => {
        const target = event?.target;
        const value = target?.type === 'checkbox' ? target.checked : target?.value;
        setDraft((current) => ({ ...current, [key]: value }));
        setStatus('idle');
      };

      const save = () => {
        const ops = toOps(state, draft);
        if (ops.length === 0) return;
        setStatus('saving');
        Promise.resolve(form.mutate(ops, state.revision)).then(
          (accepted) => setStatus(accepted === false ? 'refused' : 'saved'),
          () => setStatus('failed'),
        );
      };

      const reset = () => {
        const ops = FIELDS.map((field) => ({ op: 'unset', path: field.path }));
        setStatus('saving');
        Promise.resolve(form.mutate(ops, state.revision)).then(
          (accepted) => {
            setStatus(accepted === false ? 'refused' : 'saved');
            setDraft(readDraft({ value: DEFAULTS }));
          },
          () => setStatus('failed'),
        );
      };

      const control = (field) => {
        const key = pathKey(field.path);
        const value = draft[key];
        const disabled = !editable;
        if (field.kind === 'boolean') {
          return h('input', { type: 'checkbox', checked: value === true, disabled, onChange: update(key) });
        }
        if (field.kind === 'weekday') {
          return h(
            'select',
            { style: styles.select, value: String(value ?? 0), disabled, onChange: update(key) },
            [0, 1, 2, 3, 4, 5, 6].map((index) => h('option', { key: index, value: String(index) }, weekday(t, index))),
          );
        }
        if (field.kind === 'policy') {
          return h(
            'select',
            { style: styles.select, value: String(value ?? 'additions-only'), disabled, onChange: update(key) },
            ['additions-only', 'all', 'never'].map((policy) => h('option', { key: policy, value: policy }, t(POLICY_LABEL[policy]))),
          );
        }
        if (field.kind === 'zone') {
          return h(
            'span',
            { style: { display: 'inline-flex', alignItems: 'center', gap: '8px' } },
            h('input', { style: { ...styles.input, minWidth: '220px' }, value: String(value ?? ''), disabled, list: 'command-code-model-zones', onChange: update(key) }),
            h('datalist', { id: 'command-code-model-zones' }, ZONES.map((zone) => h('option', { key: zone, value: zone }))),
          );
        }
        if (field.kind === 'time') {
          return h('input', { type: 'time', style: { ...styles.input, minWidth: '120px' }, value: String(value ?? ''), disabled, onChange: update(key) });
        }
        if (field.kind === 'text') {
          return h('input', { type: 'text', style: { ...styles.input, minWidth: '220px' }, value: String(value ?? ''), disabled, onChange: update(key) });
        }
        return h('input', {
          type: 'number',
          style: { ...styles.input, minWidth: '90px' },
          value: String(value ?? ''),
          min: field.min,
          max: field.max,
          disabled,
          onChange: update(key),
        });
      };

      const statusText =
        status === 'saved'
          ? t('cfgSaved')
          : status === 'saving'
            ? t('cfgSaving')
            : status === 'refused'
              ? t('cfgRefused')
              : status === 'failed'
                ? t('cfgFailed')
                : pending.length > 0
                  ? t('cfgDirty')
                  : '';

      return h(
        'div',
        { style: styles.form, 'data-command-code-models-config': true },
        h('p', { style: styles.note }, t('configIntro')),
        ...FIELDS.flatMap((field) => [
          h(
            'div',
            { key: pathKey(field.path), style: styles.formRow },
            h('label', { style: styles.formLabel }, t(field.label)),
            control(field),
          ),
          field.hint === undefined ? null : h('p', { key: `${pathKey(field.path)}:hint`, style: styles.formHint }, t(field.hint)),
        ]),
        h('p', { style: styles.formHint }, t('hintPolicy')),
        state?.writable === true ? null : h('p', { style: styles.note }, t('cfgReadOnly')),
        h(
          'div',
          { style: styles.row },
          h('button', { type: 'button', style: styles.buttonPrimary, disabled: !editable || pending.length === 0, onClick: save }, t('cfgSave')),
          h('button', { type: 'button', style: styles.button, disabled: !editable, onClick: reset }, t('cfgDefaults')),
          h('span', { style: styles.note, role: 'status' }, statusText),
        ),
      );
    }

    // ---- registration -------------------------------------------------------

    function apply(ctx, config) {
      const t = ctx.locale.bind(NS);
      ctx.effect(() => ctx.locale.register(NS, { en, 'pt-BR': ptBR }), 'command-code-models: dictionaries');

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
            }),
          },
          Panel,
        ),
      );

      ctx.slots.inject('plugins.row.config', () =>
        ctx.slots.register(
          {
            name: 'plugins.row.config',
            key: ROW_KEY,
            locale: NS,
          },
          ConfigForm,
        ),
      );
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
