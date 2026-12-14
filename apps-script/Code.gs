/**
 * Painel de Cursos AET/CPE — Web App (Google Apps Script)
 *
 * Fonte dos dados (planilha "Controle de Cursos 2026"):
 *  - "Cadastro de Turmas": turmas, área, matriz de decisão e situação.
 *  - Abas operacionais (IVD, Rodoviarios, Pilotagem, ...): resumo das
 *    turmas no topo (linha "Turma | Início | Término ...") e, abaixo,
 *    um bloco de etapas por turma (cabeçalho "Fase | ... | Etapa | Status").
 *    O N-ésimo bloco pertence à N-ésima turma do resumo, como nas
 *    fórmulas COUNTA do próprio resumo.
 *  - "Formandos 2026", "Regras e Prazos" e "Listas".
 *
 * Novas abas operacionais que sigam o mesmo modelo são detectadas
 * automaticamente — não é preciso alterar o código.
 */

const CONFIG = {
  TITULO: 'Controle de Cursos AET/CPE',
  ABA_CADASTRO: 'Cadastro de Turmas',
  ABA_FORMANDOS: 'Formandos 2026',
  ABA_REGRAS: 'Regras e Prazos',
  ABA_LISTAS: 'Listas',
  ABA_CALENDARIO: 'Calendario', // calendário oficial (Período | Treinamento | Qtd vagas | Local/Obs)
  ABA_HISTORICO: 'Histórico Painel',
  ABA_RESOLUCAO: 'Resolução', // cursos aprovados no SiGE por ano (criada pelo painel com os dados iniciais)
  ABA_PRAZOS: 'Prazos padrão', // prazo de cada etapa (dias antes do início), editável na planilha
  ABA_LOGISTICA: 'Logística', // material de cada curso (por aluno e por turma), editável na planilha
  ABA_LOG_TURMAS: 'Logística turmas', // situação da logística de cada turma (gravada pelo painel)
  ABA_FERIADOS: 'Feriados e eventos', // feriados, pontos facultativos, operações e eventos (editável na planilha)
  ABA_FORA: 'Cursos externos', ABA_FORA_MIL: 'Cursos externos - militares', ABA_FORA_ETAPAS: 'Cursos externos - etapas', // cursos em outros estados/instituições

  // Abas que nunca são tratadas como operacionais.
  ABAS_IGNORADAS: ['Painel Geral'],

  // Unidades executoras. Ficam na coluna "Unidade executora" do Cadastro de
  // Turmas (criada pelo painel na primeira gravação). Vazio = regra abaixo.
  UNIDADES: ['BPMRv', 'BPM MAmb', 'BPGd'],

  // Status aceitos nas etapas (iguais à aba "Listas").
  STATUS_ETAPA: ['Pendente', 'Em execução', 'Feito', 'Não se aplica'],

  // Ao alterar status pelo painel, grava uma linha na aba de histórico.
  REGISTRAR_HISTORICO: true,

  CACHE_SEGUNDOS: 300,

  // Planilha "AGENDAMENTO DE REUNIÕES" (uma linha por dia em cada aba).
  AGENDA_ID: '1j9HA6N9q1hExfqsxPJOi1EAauYNUU-Oc8MAmBdJGVUk',
  AGENDA_ESPACOS: { aud: 'auditório', sr: 'sala de reunião' },

  // Planilha "AGENDA 2026 - ESTANDES CMB" (só leitura): uma aba por mês (NOV26, DEZ26...).
  ESTANDE_ID: '1iIBGQe5trP6etT9tAqywNA206ZeP5zX2Q9Y6hxMbB9k'
};

/* ================================================================== */
/* Entradas                                                            */
/* ================================================================== */

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(CONFIG.TITULO)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📊 Painel')
    .addItem('Abrir painel', 'abrirPainel')
    .addItem('Diagnóstico da leitura', 'diagnosticarUi')
    .addItem('Corrigir datas das etapas', 'corrigirReferenciasUi')
    .addItem('Preencher curso (SiGE) e cidade das turmas', 'preencherCursosUi')
    .addItem('Padronizar responsáveis das etapas', 'padronizarResponsaveisUi')
    .addItem('Aplicar prazos padrão (aba Prazos padrão)', 'aplicarPrazosPadraoUi')
    .addSeparator()
    .addItem('Criar planilha nova (por unidade, já corrigida)', 'reorganizarPorUnidadeUi')
    .addSeparator()
    .addItem('Limpar cache', 'limparCache')
    .addToUi();
}

/** Qualquer edição manual invalida o cache para o painel refletir a planilha. */
function onEdit() {
  limparCache();
}

function abrirPainel() {
  const html = HtmlService.createHtmlOutputFromFile('Index')
    .setWidth(1500).setHeight(920);
  SpreadsheetApp.getUi().showModelessDialog(html, CONFIG.TITULO);
}

/* ================================================================== */
/* API chamada pelo front-end (google.script.run)                      */
/* ================================================================== */

/**
 * Retorna todos os dados do painel como string JSON
 * (google.script.run não transporta objetos Date).
 */
function getDadosPainel(forcar, ano) {
  // Sem ano escolhido, o painel abre no ano mais recente (ex.: 2027 quando a planilha de 2027 já existe).
  const ss = planilha_(ano || anoPadrao_());
  const anoPlan = anoDaPlanilha_(ss);
  if (!forcar) {
    const emCache = lerCache_(anoPlan);
    if (emCache) return emCache;
  }
  const json = JSON.stringify(montarDados_(ss));
  gravarCache_(json, anoPlan);
  return json;
}

/**
 * Altera o status de uma etapa direto na aba operacional.
 * Confere se a linha ainda contém a mesma etapa antes de gravar,
 * para não escrever no lugar errado caso a planilha tenha mudado.
 */
function atualizarStatusEtapa(req) {
  if (CONFIG.STATUS_ETAPA.indexOf(req.status) < 0) {
    throw new Error('Status inválido: ' + req.status);
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = planilha_(req.ano);
    const aba = ss.getSheetByName(req.aba);
    if (!aba) throw new Error('Aba não encontrada: ' + req.aba);

    const etapaAtual = String(aba.getRange(req.linha, req.colEtapa).getValue()).trim();
    if (etapaAtual !== String(req.etapa).trim()) {
      throw new Error('A planilha mudou desde o último carregamento. Atualize o painel e tente de novo.');
    }

    const celStatus = aba.getRange(req.linha, req.colStatus);
    const anterior = String(celStatus.getValue());
    celStatus.setValue(req.status);

    let conclusao = null;
    if (req.colConclusao) {
      const celData = aba.getRange(req.linha, req.colConclusao);
      if (req.status === 'Feito' && !celData.getValue()) {
        const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
        celData.setValue(hoje);
      }
      conclusao = iso_(data_(celData.getValue()));
    }

    if (CONFIG.REGISTRAR_HISTORICO) {
      registrarHistorico_(ss, [new Date(), usuario_(), req.aba, req.linha, req.turma || '', req.etapa, anterior, req.status]);
    }
    SpreadsheetApp.flush();
    limparCache();
    return JSON.stringify({ ok: true, status: req.status, conclusao: conclusao, anterior: anterior });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Edita campos livres de uma etapa: responsável, observações,
 * documento/comprovação e data de conclusão. Nunca grava sobre fórmula.
 */
function atualizarEtapa(req) {
  return comTrava_(ss => {
    const aba = abaOuErro_(ss, req.aba);
    const cab = cabecalhoDoBloco_(aba, req.linha);
    const col = cab.col;
    conferir_(aba.getRange(req.linha, col['etapa'] + 1).getValue(), req.etapa);

    const mapa = { responsavel: 'responsavel', observacoes: 'observacoes', documento: 'documento/comprovacao', conclusao: 'data conclusao', nome: 'etapa', fase: 'fase' };
    const mudou = [];
    if (req.campos.nome !== undefined && !String(req.campos.nome).trim()) throw new Error('O nome da etapa não pode ficar vazio.');
    if (req.campos.fase !== undefined) req.campos.fase = String(req.campos.fase).toUpperCase();
    Object.keys(mapa).forEach(campo => {
      if (!(campo in req.campos) || col[mapa[campo]] === undefined) return;
      const cel = aba.getRange(req.linha, col[mapa[campo]] + 1);
      const novo = campo === 'conclusao' ? (req.campos[campo] ? dataIso_(req.campos[campo]) : '') : String(req.campos[campo] || '').trim();
      const antigo = cel.getValue();
      if (texto_(antigo) === texto_(novo)) return;
      gravar_(cel, novo);
      mudou.push(campo + ': "' + texto_(antigo) + '" → "' + texto_(novo) + '"');
    });
    if (req.campos.prazo && col['prazo sugerido'] !== undefined) {
      const cel = aba.getRange(req.linha, col['prazo sugerido'] + 1);
      const nova = formulaPrazo_(ss, aba, req.linhaResumo, req.campos.prazo);
      if (cel.getFormula() !== nova) {
        mudou.push('prazo: ' + (cel.getFormula() || texto_(cel.getValue())) + ' → ' + nova);
        cel.setFormula(nova);
      }
    } else if (req.campos.prazo === null && col['prazo sugerido'] !== undefined) {
      // Etapa de durante/depois: sem prazo.
      const cel = aba.getRange(req.linha, col['prazo sugerido'] + 1);
      if (cel.getFormula() || texto_(cel.getValue())) {
        mudou.push('prazo: ' + (cel.getFormula() || texto_(cel.getValue())) + ' → (sem prazo)');
        cel.setValue('');
      }
      ajustarAlerta_(aba, req.linha, col);
    }
    if (mudou.length) historico_(ss, req.aba, req.linha, req.turma, req.etapa, 'Edição da etapa', mudou.join('; '));
    return { ok: true, alteracoes: mudou.length };
  }, req.ano);
}

/**
 * Edita a turma: datas e local vão para a linha da turma no resumo da aba
 * do curso (o Cadastro e os prazos das etapas acompanham pelas fórmulas);
 * observações vão para o Cadastro de Turmas.
 */
function atualizarTurma(req) {
  return comTrava_(ss => {
    const mudou = [];
    const ini = req.inicio ? dataIso_(req.inicio) : null;
    const fim = req.fim ? dataIso_(req.fim) : null;
    if (ini && fim && fim < ini) throw new Error('O término não pode ser antes do início.');

    if (req.aba && req.linhaResumo) {
      const aba = abaOuErro_(ss, req.aba);
      const v = aba.getRange(1, 1, Math.min(aba.getLastRow(), 8), aba.getLastColumn()).getValues();
      const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
      if (h < 0) throw new Error('Resumo de turmas não encontrado na aba ' + req.aba + '.');
      const c = indice_(v[h]);
      conferir_(aba.getRange(req.linhaResumo, c['turma'] + 1).getValue(), req.turma);

      [['inicio', ini, 'início'], ['termino', fim, 'término']].forEach(([k, val, nome]) => {
        if (!val || c[k] === undefined) return;
        const cel = aba.getRange(req.linhaResumo, c[k] + 1);
        if (texto_(cel.getValue()) === texto_(val)) return;
        mudou.push(nome + ': ' + texto_(cel.getValue()) + ' → ' + texto_(val));
        gravar_(cel, val);
      });
      if ('local' in req && c['local/unidade'] !== undefined) {
        const cel = aba.getRange(req.linhaResumo, c['local/unidade'] + 1);
        const novo = String(req.local || '').trim();
        if (texto_(cel.getValue()) !== novo) {
          mudou.push('local: ' + texto_(cel.getValue()) + ' → ' + novo);
          gravar_(cel, novo);
        }
      }
      // Mantém o título do bloco ("... | Período: dd/mm/aaaa a dd/mm/aaaa") coerente.
      if (req.tituloLinha && (ini || fim)) {
        const celT = aba.getRange(req.tituloLinha, 1);
        const t = String(celT.getValue());
        const re = /Per[ií]odo:\s*\d{2}\/\d{2}\/\d{4}(\s*a\s*\d{2}\/\d{2}\/\d{4})?/;
        if (!celT.getFormula() && re.test(t)) {
          const i2 = ini || aba.getRange(req.linhaResumo, c['inicio'] + 1).getValue();
          const f2 = fim || aba.getRange(req.linhaResumo, c['termino'] + 1).getValue();
          celT.setValue(t.replace(re, 'Período: ' + texto_(i2) + ' a ' + texto_(f2)));
        }
      }
    }

    if ('unidade' in req && req.linhaCadastro && req.unidade) {
      const cad = cadastro_(ss);
      conferir_(cad.aba.getRange(req.linhaCadastro, cad.col['turma'] + 1).getValue(), req.turma);
      const cel = cad.aba.getRange(req.linhaCadastro, colunaUnidade_(cad) + 1);
      if (texto_(cel.getValue()) !== req.unidade) {
        mudou.push('unidade executora: ' + (texto_(cel.getValue()) || '(padrão)') + ' → ' + req.unidade);
        gravar_(cel, req.unidade);
      }
    }

    [['cursoOficial', 'curso (sige)', 'Curso (SiGE)', 'curso'], ['cidade', 'cidade', 'Cidade', 'cidade']].forEach(([k, chave, rotulo, nome]) => {
      if (!(k in req) || !req.linhaCadastro) return;
      const cad = cadastro_(ss);
      conferir_(cad.aba.getRange(req.linhaCadastro, cad.col['turma'] + 1).getValue(), req.turma);
      const cel = cad.aba.getRange(req.linhaCadastro, colunaCadastro_(cad, chave, rotulo) + 1);
      const novo = String(req[k] || '').trim();
      if (texto_(cel.getValue()) !== novo) {
        mudou.push(nome + ': ' + (texto_(cel.getValue()) || '(vazio)') + ' → ' + (novo || '(vazio)'));
        gravar_(cel, novo);
      }
    });

    if ('observacoes' in req && req.linhaCadastro) {
      const cad = cadastro_(ss);
      conferir_(cad.aba.getRange(req.linhaCadastro, cad.col['turma'] + 1).getValue(), req.turma);
      const cel = cad.aba.getRange(req.linhaCadastro, cad.col['observacoes'] + 1);
      const novo = String(req.observacoes || '').trim();
      if (texto_(cel.getValue()) !== novo) {
        mudou.push('observações atualizadas');
        gravar_(cel, novo);
      }
    }
    if (mudou.length) historico_(ss, req.aba || CONFIG.ABA_CADASTRO, req.linhaResumo || req.linhaCadastro, req.turma, '', 'Edição da turma', mudou.join('; '));
    return { ok: true, alteracoes: mudou.length };
  }, req.ano);
}

/**
 * Cancela a turma: grava "Cancelado" na Situação temporal do Cadastro
 * (a fórmula original fica guardada na nota da célula para poder reativar)
 * e acrescenta o motivo às Observações.
 */
function cancelarTurma(req) {
  return comTrava_(ss => {
    const cad = cadastro_(ss);
    conferir_(cad.aba.getRange(req.linhaCadastro, cad.col['turma'] + 1).getValue(), req.turma);
    const cel = cad.aba.getRange(req.linhaCadastro, cad.col['situacao temporal'] + 1);
    const formula = cel.getFormula();
    if (formula) cel.setNote(NOTA_FORMULA + formula);
    cel.setValue('Cancelado');

    const hoje = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy');
    const motivo = String(req.motivo || '').trim();
    const obs = cad.aba.getRange(req.linhaCadastro, cad.col['observacoes'] + 1);
    if (!obs.getFormula()) {
      const atual = String(obs.getValue() || '').trim();
      obs.setValue((atual ? atual + '\n' : '') + 'Cancelado em ' + hoje + (motivo ? ': ' + motivo : '') + '.');
    }
    historico_(ss, CONFIG.ABA_CADASTRO, req.linhaCadastro, req.turma, '', 'Turma cancelada', motivo);
    return { ok: true };
  }, req.ano);
}

/** Desfaz o cancelamento: devolve a fórmula da Situação temporal. */
function reativarTurma(req) {
  return comTrava_(ss => {
    const cad = cadastro_(ss);
    conferir_(cad.aba.getRange(req.linhaCadastro, cad.col['turma'] + 1).getValue(), req.turma);
    const cel = cad.aba.getRange(req.linhaCadastro, cad.col['situacao temporal'] + 1);
    const nota = cel.getNote();
    let formula = nota.indexOf(NOTA_FORMULA) === 0 ? nota.substring(NOTA_FORMULA.length).trim() : '';
    if (!formula) {
      const l = req.linhaCadastro;
      const fI = letra_(cad.col['inicio'] + 1) + l, fT = letra_(cad.col['termino'] + 1) + l;
      formula = '=IF(TODAY()<' + fI + ',"Planejamento",IF(TODAY()<=' + fT + ',"Em execução","Encerrado"))';
    }
    cel.setFormula(formula);
    if (nota.indexOf(NOTA_FORMULA) === 0) cel.clearNote();
    historico_(ss, CONFIG.ABA_CADASTRO, req.linhaCadastro, req.turma, '', 'Turma reativada', '');
    return { ok: true };
  }, req.ano);
}

/**
 * Grava a equipe da seção (coluna "Responsáveis AET" da aba Listas).
 * A lista de seleção da coluna Responsável das etapas usa esse intervalo.
 */
function salvarResponsaveis(req) {
  return comTrava_(ss => {
    const lista = (req.lista || []).map(x => String(x || '').trim()).filter(Boolean);
    if (!lista.length) throw new Error('Informe ao menos um nome.');
    const col = colunaResponsaveisListas_(ss);
    const aba = ss.getSheetByName(CONFIG.ABA_LISTAS);
    const antes = lerResponsaveis_(ss);
    const n = Math.max(antes.length, lista.length, 1);
    aba.getRange(2, col + 1, n, 1).setValues(Array.from({ length: n }, (_, i) => [lista[i] || '']));
    validacaoResponsaveis_(ss);
    historico_(ss, CONFIG.ABA_LISTAS, '', '', '', 'Equipe atualizada', antes.join(', ') + ' → ' + lista.join(', '));
    return { ok: true, lista: lista };
  }, req.ano);
}

/** Atualiza a quantidade de formados de uma linha da aba "Formandos 2026". */
function atualizarFormados(req) {
  return comTrava_(ss => {
    const aba = abaFormandos_(ss);
    if (!aba) throw new Error('Aba de formandos não encontrada.');
    if (req.novo) {
      // Turma cadastrada que ainda não tinha linha na aba de formandos: cria a linha.
      const campoN = req.campo === 'matriculados' ? 'matriculados' : 'formados';
      const valor = Number(req[campoN]);
      if (!(valor >= 0) || Math.floor(valor) !== valor) throw new Error('Informe um número inteiro (0 ou mais).');
      const antes = lerFormandos_(ss).find(x => semAcento_(x.curso) === semAcento_(req.curso) && semAcento_(x.turma) === semAcento_(req.turma));
      if (antes) { req.linha = antes.linha; }
      else {
        incluirEmFormandos_(ss, req.curso, req.turma, req.local || '', campoN === 'matriculados' ? valor : '');
        const nova = lerFormandos_(ss).find(x => semAcento_(x.curso) === semAcento_(req.curso) && semAcento_(x.turma) === semAcento_(req.turma));
        if (!nova) throw new Error('Não foi possível incluir a turma na aba de formandos.');
        if (campoN === 'formados') { const vv = aba.getDataRange().getValues(); const hh = acharCabecalho_(vv, ['curso', 'turma', 'formados'], 5); gravar_(aba.getRange(nova.linha, indice_(vv[hh])['formados'] + 1), valor); }
        historico_(ss, aba.getName(), nova.linha, req.curso + ' / ' + req.turma, '', 'Formandos', 'linha incluída pelo painel (' + campoN + ': ' + valor + ')');
        return { ok: true, linha: nova.linha };
      }
    }
    const v = aba.getRange(1, 1, Math.min(aba.getLastRow(), 5), aba.getLastColumn()).getValues();
    const h = acharCabecalho_(v, ['curso', 'turma', 'formados'], 5);
    const c = indice_(v[h]);
    conferir_(aba.getRange(req.linha, c['curso'] + 1).getValue(), req.curso);
    conferir_(aba.getRange(req.linha, c['turma'] + 1).getValue(), req.turma);
    const campo = req.campo === 'matriculados' ? 'matriculados' : 'formados';
    const n = Number(campo === 'matriculados' ? req.matriculados : req.formados);
    if (!(n >= 0) || Math.floor(n) !== n) throw new Error('Informe um número inteiro (0 ou mais).');
    const coluna = campo === 'matriculados' ? colunaMatriculados_(aba, h, v[h]) : c['formados'];
    const cel = aba.getRange(req.linha, coluna + 1);
    const antigo = cel.getValue();
    gravar_(cel, n);
    historico_(ss, aba.getName(), req.linha, req.curso + ' / ' + req.turma, '', campo === 'matriculados' ? 'Matriculados' : 'Formados', texto_(antigo) + ' → ' + n);
    return { ok: true };
  }, req.ano);
}

/* ---------- apoio às edições ---------- */

const NOTA_FORMULA = 'Fórmula original (painel): ';

/** Unidade executora quando a coluna está vazia: Meio Ambiente → BPM MAmb; guardas → BPGd; demais → BPMRv. */
function unidadePadrao_(area, curso, turma) {
  const t = semAcento_([area, curso, turma].join(' '));
  if (/meio ambiente|ambiental|gepam|progea|mamb/.test(t)) return 'BPM MAmb';
  if (/guarda|bpgd/.test(t)) return 'BPGd';
  return 'BPMRv';
}

/** Índice (0-based) da coluna "Unidade executora" no Cadastro; cria o cabeçalho se não existir. */
function colunaUnidade_(cad) {
  return colunaCadastro_(cad, 'unidade executora', 'Unidade executora');
}

/** Índice (0-based) de uma coluna do Cadastro pelo cabeçalho; cria a coluna no fim se não existir. */
function colunaCadastro_(cad, chave, rotulo) {
  if (cad.col[chave] !== undefined) return cad.col[chave];
  const v = cad.aba.getRange(1, 1, Math.min(cad.aba.getLastRow(), 6), cad.aba.getLastColumn()).getValues();
  const h = acharCabecalho_(v, ['id', 'curso', 'turma'], 6);
  const largura = larguraCabecalho_(v[h]);
  if (cad.aba.getMaxColumns() <= largura) cad.aba.insertColumnAfter(cad.aba.getMaxColumns());
  const cel = cad.aba.getRange(h + 1, largura + 1);
  cad.aba.getRange(h + 1, largura).copyTo(cel, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  cel.setValue(rotulo);
  cad.col[chave] = largura;
  return largura;
}

/** Coluna "Matriculados" da aba de formandos (logo depois de Formados; criada se faltar). */
function colunaMatriculados_(aba, h, cabecalho) {
  const c = indice_(cabecalho);
  if (c['matriculados'] !== undefined) return c['matriculados'];
  let col = c['formados'] + 1;
  if (texto_(cabecalho[col])) col = larguraCabecalho_(cabecalho);
  const cel = aba.getRange(h + 1, col + 1);
  aba.getRange(h + 1, c['formados'] + 1).copyTo(cel, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  cel.setValue('Matriculados');
  return col;
}

/** Executa a gravação com trava, limpa o cache e devolve JSON. */
function comTrava_(fn, ano) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const r = fn(planilha_(ano));
    SpreadsheetApp.flush();
    limparCache();
    return JSON.stringify(r);
  } finally {
    lock.releaseLock();
  }
}

/** Grava um valor, recusando células com fórmula (para não apagar cálculos). */
function gravar_(cel, valor) {
  if (cel.getFormula()) {
    throw new Error('A célula ' + cel.getSheet().getName() + '!' + cel.getA1Notation() +
      ' é calculada por fórmula. Altere na planilha ou na célula de origem.');
  }
  cel.setValue(valor);
}

/** Confere se a linha ainda é a mesma (evita gravar no lugar errado). */
function conferir_(atual, esperado) {
  if (chave_(texto_(atual)) !== chave_(texto_(esperado))) {
    throw new Error('A planilha mudou desde o último carregamento ("' + texto_(atual) + '"). Atualize o painel e tente de novo.');
  }
}

function abaOuErro_(ss, nome) {
  const aba = ss.getSheetByName(nome);
  if (!aba) throw new Error('Aba não encontrada: ' + nome);
  return aba;
}

function cadastro_(ss) {
  const aba = abaOuErro_(ss, CONFIG.ABA_CADASTRO);
  const v = aba.getRange(1, 1, Math.min(aba.getLastRow(), 6), aba.getLastColumn()).getValues();
  const h = acharCabecalho_(v, ['id', 'curso', 'turma'], 6);
  if (h < 0) throw new Error('Cabeçalho do Cadastro de Turmas não encontrado.');
  return { aba: aba, col: indice_(v[h]) };
}

/** Acha, acima da linha da etapa, o cabeçalho "Fase | ... | Etapa | Status" do bloco. */
function cabecalhoDoBloco_(aba, linha) {
  const colA = aba.getRange(1, 1, linha, 1).getValues();
  for (let i = linha - 1; i >= 0; i--) {
    if (semAcento_(colA[i][0]) === 'fase') {
      const cab = aba.getRange(i + 1, 1, 1, aba.getLastColumn()).getValues()[0];
      return { linha: i + 1, col: indice_(cab) };
    }
  }
  throw new Error('Bloco de etapas não encontrado acima da linha ' + linha + '.');
}

/** "2026-10-05" → Date (meia-noite no fuso do script). */
function dataIso_(s) {
  const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) throw new Error('Data inválida: ' + s);
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function letra_(n) {
  let s = '';
  while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

function historico_(ss, aba, linha, turma, etapa, acao, detalhe) {
  if (!CONFIG.REGISTRAR_HISTORICO) return;
  registrarHistorico_(ss, [new Date(), usuario_(), aba, linha, turma || '', etapa || '', acao, detalhe || '']);
}

/* ================================================================== */
/* Montagem dos dados                                                  */
/* ================================================================== */

function montarDados_(ss) {
  ss = ss || planilha_();
  const avisos = [];

  const resolucao = lerResolucao_(ss);
  const cadastro = lerCadastro_(ss, avisos);
  const operacionais = lerAbasOperacionais_(ss, avisos);

  // Junta cadastro + resumo operacional pelo nome da turma.
  const porNome = {};
  cadastro.forEach(t => { porNome[chave_(t.turma)] = t; });

  const turmas = [];
  const etapas = [];
  operacionais.forEach(op => {
    op.turmas.forEach(resumo => {
      let t = porNome[chave_(resumo.turma)];
      if (!t) {
        avisos.push('Turma "' + resumo.turma + '" (aba ' + op.aba + ') não está no Cadastro de Turmas.');
        t = { id: 'x' + turmas.length, area: '', curso: op.aba, turma: resumo.turma, situacao: '' };
      }
      t.aba = op.aba;
      t.gid = op.gid;
      t.linhaResumo = resumo.linha;
      t.tituloLinha = resumo.tituloLinha || null;
      t.local = t.local || resumo.local;
      t.inicio = t.inicio || resumo.inicio;
      t.fim = t.fim || resumo.fim;
      t.prazoPlanejamento = resumo.prazoPlanejamento;
      t.prazoFinalizacao = resumo.prazoFinalizacao;
      if (t.formados == null) t.formados = resumo.formados;
      t.etapas = resumo.etapas.length;
      t._vinculada = true;
      turmas.push(t);

      resumo.etapas.forEach(e => {
        e.id = t.id + '-' + e.linha;
        e.turmaId = t.id;
        e.turma = t.turma;
        e.curso = t.curso;
        e.area = t.area;
        etapas.push(e);
      });
    });
  });

  // Turmas cadastradas sem aba operacional continuam no painel (sem etapas).
  cadastro.filter(t => !t._vinculada).forEach(t => {
    t.etapas = 0;
    turmas.push(t);
  });
  turmas.forEach(t => { delete t._vinculada; });
  turmas.sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));

  return {
    titulo: CONFIG.TITULO,
    planilha: ss.getName(),
    ano: anoDaPlanilha_(ss),
    anos: anosDisponiveis_(),
    url: ss.getUrl(),
    geradoEm: new Date().toISOString(),
    hoje: iso_(new Date()),
    statusEtapa: CONFIG.STATUS_ETAPA,
    podeEditar: true,
    turmas: turmas,
    etapas: etapas,
    formandos: lerFormandos_(ss),
    regras: lerRegras_(ss),
    calendario: lerCalendario_(ss, avisos),
    responsaveis: lerResponsaveis_(ss),
    unidades: CONFIG.UNIDADES,
    resolucao: resolucao,
    logistica: lerLogistica_(ss),
    fora: lerForaEstado_(ss),
    feriados: lerFeriados_(ss),
    avisos: avisos
  };
}

/** "Cadastro de Turmas": cabeçalho localizado pela linha que tem ID + Curso + Turma. */
function lerCadastro_(ss, avisos) {
  const aba = ss.getSheetByName(CONFIG.ABA_CADASTRO);
  if (!aba) { avisos.push('Aba "' + CONFIG.ABA_CADASTRO + '" não encontrada.'); return []; }
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['id', 'curso', 'turma'], 6);
  if (h < 0) { avisos.push('Cabeçalho do Cadastro de Turmas não encontrado.'); return []; }
  const c = indice_(v[h]);

  const turmas = [];
  for (let i = h + 1; i < v.length; i++) {
    const r = v[i];
    const turma = texto_(r[c['turma']]);
    if (!turma) continue;
    turmas.push({
      id: 't' + (texto_(r[c['id']]) || i).replace(/\.0$/, ''),
      linhaCadastro: i + 1,
      area: texto_(r[c['area']]),
      unidade: texto_(r[c['unidade executora']]) || unidadePadrao_(r[c['area']], r[c['curso']], r[c['turma']]),
      curso: texto_(r[c['curso']]),
      cursoOficial: texto_(r[c['curso (sige)']]) || grupoPadrao_([r[c['curso']], r[c['turma']]].join(' ')),
      cursoOficialSugerido: !texto_(r[c['curso (sige)']]),
      cidade: texto_(r[c['cidade']]) || cidadePadrao_(texto_(r[c['turma']]), texto_(r[c['local/unidade']])),
      turma: turma,
      local: texto_(r[c['local/unidade']]),
      inicio: iso_(data_(r[c['inicio']])),
      fim: iso_(data_(r[c['termino']])),
      duracao: numero_(r[c['duracao (dias)']]),
      licitacao: texto_(r[c['licitacao?']]),
      docenteExterno: texto_(r[c['docente externo?']]),
      avaliacao: texto_(r[c['avaliacao?']]),
      diaria: texto_(r[c['diaria?']]),
      mais8dias: texto_(r[c['curso > 8 dias?']]),
      autorizacaoDiaria: texto_(r[c['autorizacao previa de diaria?']]),
      situacao: texto_(r[c['situacao temporal']]),
      observacoes: texto_(r[c['observacoes']]),
      formados: numero_(r[c['formados']])
    });
  }
  return turmas;
}

/**
 * Detecta abas operacionais: precisam ter um resumo com cabeçalho
 * "Turma | Início | Término" e ao menos um bloco "Fase ... Etapa ... Status".
 */
function lerAbasOperacionais_(ss, avisos) {
  const af = abaFormandos_(ss);
  const fixas = [CONFIG.ABA_CADASTRO, af ? af.getName() : CONFIG.ABA_FORMANDOS, CONFIG.ABA_REGRAS, CONFIG.ABA_LISTAS, CONFIG.ABA_HISTORICO, CONFIG.ABA_CALENDARIO, CONFIG.ABA_RESOLUCAO, CONFIG.ABA_PRAZOS, CONFIG.ABA_LOGISTICA, CONFIG.ABA_LOG_TURMAS, CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FERIADOS]
    .concat(CONFIG.ABAS_IGNORADAS);
  const saida = [];

  ss.getSheets().forEach(aba => {
    const nome = aba.getName();
    if (fixas.indexOf(nome) >= 0) return;
    const v = aba.getDataRange().getValues();

    const hResumo = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
    if (hResumo < 0) return;
    const cr = indice_(v[hResumo]);
    const fx = aba.getDataRange().getFormulas();
    const letras = { ini: letra_(cr['inicio'] + 1), fim: letra_(cr['termino'] + 1) };

    const resumo = [];
    for (let i = hResumo + 1; i < v.length; i++) {
      const t = texto_(v[i][0]);
      if (!t) break;
      resumo.push({
        linha: i + 1,
        turma: t,
        inicio: iso_(data_(v[i][cr['inicio']])),
        fim: iso_(data_(v[i][cr['termino']])),
        prazoPlanejamento: iso_(data_(v[i][cr['prazo planejamento']])),
        prazoFinalizacao: iso_(data_(v[i][cr['prazo finalizacao']])),
        local: texto_(v[i][cr['local/unidade']]),
        formados: numero_(v[i][cr['formados']]),
        etapas: []
      });
    }

    const blocos = [];
    for (let i = hResumo + 1; i < v.length; i++) {
      const linha = v[i].map(x => semAcento_(x));
      if (linha[0] === 'fase' && linha.indexOf('etapa') >= 0 && linha.indexOf('status') >= 0) {
        blocos.push({ linhaCab: i, titulo: i > 0 ? texto_(v[i - 1][0]) : '', col: indice_(v[i]) });
      }
    }
    if (!blocos.length) return;
    if (blocos.length !== resumo.length) {
      avisos.push('Aba "' + nome + '": ' + resumo.length + ' turma(s) no resumo, mas ' + blocos.length + ' bloco(s) de etapas.');
    }

    blocos.forEach((b, k) => {
      const dono = resumo[k];
      if (!dono) return;
      dono.tituloLinha = b.linhaCab; // linha (1-based) do título "Turma | Período: ..."
      const col = b.col;
      const fim = k + 1 < blocos.length ? blocos[k + 1].linhaCab - 1 : v.length;
      for (let i = b.linhaCab + 1; i < fim; i++) {
        const r = v[i];
        const etapa = texto_(r[col['etapa']]);
        if (!etapa) continue;
        let prazo = data_(r[col['prazo sugerido']]);
        if (prazo && prazo.getFullYear() < 1950) {
          avisos.push('Aba "' + nome + '", linha ' + (i + 1) + ' ("' + etapa + '"): prazo inválido (' +
            texto_(prazo) + ') — a fórmula provavelmente aponta para uma célula vazia.');
          prazo = null;
        }
        dono.etapas.push({
          aba: nome,
          linha: i + 1,
          colEtapa: col['etapa'] + 1,
          colStatus: col['status'] + 1,
          colConclusao: col['data conclusao'] !== undefined ? col['data conclusao'] + 1 : null,
          regra: regraPrazo_(col['prazo sugerido'] !== undefined ? fx[i][col['prazo sugerido']] : '', letras),
          fase: texto_(r[col['fase']]).toUpperCase(),
          prazo: iso_(prazo),
          etapa: etapa,
          status: texto_(r[col['status']]) || 'Pendente',
          responsavel: texto_(r[col['responsavel']]),
          observacoes: texto_(r[col['observacoes']]),
          documento: texto_(r[col['documento/comprovacao']]),
          conclusao: iso_(data_(r[col['data conclusao']]))
        });
      }
    });

    saida.push({ aba: nome, gid: aba.getSheetId(), turmas: resumo });
  });
  return saida;
}

/** "Formandos 2026": primeira tabela (Curso | Turma | Local | Formados). */
function lerFormandos_(ss) {
  const aba = abaFormandos_(ss);
  if (!aba) return [];
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['curso', 'turma', 'formados'], 5);
  if (h < 0) return [];
  const c = indice_(v[h]);
  const out = [];
  for (let i = h + 1; i < v.length; i++) {
    const curso = texto_(v[i][c['curso']]);
    if (!curso) continue;
    out.push({
      linha: i + 1,
      curso: curso,
      turma: texto_(v[i][c['turma']]),
      local: texto_(v[i][c['local']]),
      formados: numero_(v[i][c['formados']]) || 0,
      matriculados: c['matriculados'] === undefined ? null : numero_(v[i][c['matriculados']])
    });
  }
  return out;
}

/**
 * Aba "Calendario" (modelo oficial): uma linha com o nome do mês, o cabeçalho
 * "Período | Treinamento | Qtd vagas | Local/Obs" e as linhas de treinamento.
 * O período pode vir como "17 a 18/09", "31/08 a 25/09" ou "15/10".
 */
function lerCalendario_(ss, avisos) {
  let aba = ss.getSheetByName(CONFIG.ABA_CALENDARIO);
  if (!aba) aba = ss.getSheets().find(s => semAcento_(s.getName()).indexOf('calendario') >= 0) || null;
  if (!aba) return [];
  const v = aba.getDataRange().getDisplayValues();
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  let ano = new Date().getFullYear();
  for (let i = 0; i < Math.min(10, v.length); i++) {
    const m = v[i].join(' ').match(/\b(20\d{2})\b/);
    if (m) { ano = Number(m[1]); break; }
  }

  const out = [];
  let mes = -1, col = null;
  for (let i = 0; i < v.length; i++) {
    const r = v[i].map(x => String(x).trim());
    const cheias = r.filter(Boolean);
    if (!cheias.length) continue;
    const primeira = semAcento_(cheias[0]);
    if (cheias.length <= 2 && MESES.indexOf(primeira) >= 0) { mes = MESES.indexOf(primeira); continue; }
    const norm = r.map(x => semAcento_(x));
    if (norm.indexOf('periodo') >= 0 && norm.some(x => x.indexOf('treinamento') >= 0)) {
      col = {
        periodo: norm.indexOf('periodo'),
        treinamento: norm.findIndex(x => x.indexOf('treinamento') >= 0),
        vagas: norm.findIndex(x => x.indexOf('vagas') >= 0),
        local: norm.findIndex(x => x.indexOf('local') >= 0 || x.indexOf('obs') >= 0)
      };
      continue;
    }
    if (mes < 0 || !col) continue;
    const periodo = r[col.periodo], treinamento = r[col.treinamento];
    if (!periodo || !treinamento) continue;
    const datas = periodoParaDatas_(periodo, mes, ano);
    if (!datas) { avisos.push('Aba "' + aba.getName() + '", linha ' + (i + 1) + ': período "' + periodo + '" não reconhecido.'); }
    out.push({
      linha: i + 1,
      ano: ano,
      mes: mes,
      periodo: periodo,
      treinamento: treinamento,
      vagas: col.vagas >= 0 ? r[col.vagas] : '',
      local: col.local >= 0 ? r[col.local] : '',
      inicio: datas ? iso_(datas[0]) : null,
      fim: datas ? iso_(datas[1]) : null
    });
  }
  return out;
}

/** "17 a 18/09" | "31/08 a 25/09" | "15/10" | "05 a 28/10/2026" → [Date, Date] */
function periodoParaDatas_(txt, mes, ano) {
  const m = String(txt).replace(/\s+/g, ' ').match(/^(\d{1,2})(?:\/(\d{1,2}))?(?:\/(\d{2,4}))?(?:\s*(?:a|à|ate|até|-|–)\s*(\d{1,2})(?:\/(\d{1,2}))?(?:\/(\d{2,4}))?)?/i);
  if (!m) return null;
  const anoDe = x => x ? (x.length === 2 ? 2000 + Number(x) : Number(x)) : ano;
  const mesFim = m[5] ? Number(m[5]) - 1 : m[2] ? Number(m[2]) - 1 : mes;
  const mesIni = m[2] ? Number(m[2]) - 1 : mesFim;
  const fimAno = anoDe(m[6] || m[3]);
  const ini = new Date(anoDe(m[3] || m[6]), mesIni, Number(m[1]));
  const fim = m[4] ? new Date(fimAno, mesFim, Number(m[4])) : new Date(ini);
  return [ini, fim];
}

function lerRegras_(ss) {
  const aba = ss.getSheetByName(CONFIG.ABA_REGRAS);
  if (!aba) return [];
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['codigo', 'prazo'], 5);
  if (h < 0) return [];
  const c = indice_(v[h]);
  const out = [];
  for (let i = h + 1; i < v.length; i++) {
    const cod = texto_(v[i][c['codigo']]);
    if (!/^R\d+/i.test(cod)) continue; // ignora as "notas de utilização"
    out.push({
      codigo: cod,
      etapa: texto_(v[i][c['etapa / regra']]),
      natureza: texto_(v[i][c['natureza']]),
      prazo: texto_(v[i][c['prazo']]),
      contagem: texto_(v[i][c['tipo de contagem']]),
      marco: texto_(v[i][c['marco de referencia']]),
      aplicabilidade: texto_(v[i][c['aplicabilidade']]),
      observacoes: texto_(v[i][c['observacoes']])
    });
  }
  return out;
}

function lerResponsaveis_(ss) {
  const aba = ss.getSheetByName(CONFIG.ABA_LISTAS);
  if (!aba) return [];
  const v = aba.getDataRange().getValues();
  const c = indice_(v[0])['responsaveis aet'];
  if (c === undefined) return [];
  return v.slice(1).map(r => texto_(r[c])).filter(Boolean);
}

function registrarHistorico_(ss, linha) {
  let aba = ss.getSheetByName(CONFIG.ABA_HISTORICO);
  if (!aba) {
    aba = ss.insertSheet(CONFIG.ABA_HISTORICO);
    aba.appendRow(['Data/hora', 'Usuário', 'Aba', 'Linha', 'Turma', 'Etapa', 'Antes / ação', 'Depois / detalhe']);
    aba.setFrozenRows(1);
    aba.getRange(1, 1, 1, 8).setFontWeight('bold');
  }
  aba.appendRow(linha);
}

/* ================================================================== */
/* Auditório e sala de reuniões (planilha AGENDAMENTO DE REUNIÕES)     */
/* ================================================================== */

const AGENDA_CACHE = 'agenda_v2';

/** Período de uma reserva: 'dia' (o dia todo), 'manha' ou 'tarde' — pela duração e, se preciso, pela hora. */
function periodoAgenda_(hora, duracao) {
  const d = semAcento_(duracao);
  if (/dia todo|dia inteiro|integral/.test(d)) return 'dia';
  if (/manha/.test(d)) return 'manha';
  if (/tarde/.test(d)) return 'tarde';
  const m = String(hora || '').match(/(\d{1,2})(?::(\d{2}))?/);
  if (!m) return 'dia';
  const h = Number(m[1]) + Number(m[2] || 0) / 60;
  const n = parseFloat((d.match(/(\d+(?:[.,]\d+)?)\s*h/) || [])[1]);
  if (n && h < 12 && h + n > 12.5) return 'dia';
  return h < 12 ? 'manha' : 'tarde';
}

/** Aba de um espaço na planilha de agendamento (o nome é comparado sem acento). */
function abaAgenda_(ss, espaco) {
  const alvo = semAcento_(CONFIG.AGENDA_ESPACOS[espaco] || '');
  if (!alvo) throw new Error('Espaço inválido: ' + espaco);
  const aba = ss.getSheets().find(s => semAcento_(s.getName()) === alvo);
  if (!aba) throw new Error('Aba "' + CONFIG.AGENDA_ESPACOS[espaco] + '" não encontrada na planilha de agendamento.');
  return aba;
}

/**
 * Lê as abas do auditório e da sala de reuniões. Cada data tem UMA linha:
 * B = responsável (ou SÁBADO/DOMINGO), C = status, D = hora, E = data de início, F = duração, G = assunto.
 * Dia com reserva de manhã e de tarde: as duas ficam na mesma linha, separadas por " | "
 * (ex.: F "manhã | tarde", G "Reunião DER | Planejamento"). O status (C) vale para as duas.
 */
const SEP_AGENDA = ' | ';

/** Reservas de uma linha da agenda: 0, 1 ou 2 (manhã e tarde na mesma linha). */
function reservasDaLinha_(r) {
  const b = String(r[1] || '').trim();
  if (/^(sabado|domingo)$/.test(semAcento_(b))) return { fds: true, res: [] };
  if (!b && !String(r[6] || '').trim()) return { fds: false, res: [] };
  const hora = x => String(x || '').trim().replace(/^(\d{1,2}:\d{2}):\d{2}$/, '$1');
  const status = String(r[2] || '').trim();
  const partes = c => String(r[c] || '').split('|').map(x => x.trim());
  if (String(r[5] || '').indexOf('|') >= 0) {
    const R = partes(1), H = partes(3), F = partes(5), G = partes(6);
    return { fds: false, res: F.map((f, k) => ({ parte: k, resp: R[k] || R[0] || '', status: status, hora: hora(H[k] || ''), duracao: f, assunto: G[k] || '' }))
      .filter(x => x.resp || x.assunto).map(x => Object.assign(x, { periodo: periodoAgenda_(x.hora, x.duracao) })) };
  }
  const x = { parte: 0, resp: b, status: status, hora: hora(r[3]), duracao: String(r[5] || '').trim(), assunto: String(r[6] || '').trim() };
  x.periodo = periodoAgenda_(x.hora, x.duracao);
  return { fds: false, res: [x] };
}

function lerAgenda_() {
  const ss = SpreadsheetApp.openById(CONFIG.AGENDA_ID);
  const out = { url: ss.getUrl(), espacos: {} };
  Object.keys(CONFIG.AGENDA_ESPACOS).forEach(k => {
    const aba = abaAgenda_(ss, k);
    const v = aba.getDataRange().getDisplayValues();
    const dias = [];
    for (let i = 0; i < v.length; i++) {
      const m = String(v[i][0] || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (!m) continue;
      const data = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
      const lr = reservasDaLinha_(v[i]);
      if (lr.fds || !lr.res.length) { dias.push({ data: data, linha: i + 1, parte: 0, fds: lr.fds, resp: '', status: '', hora: '', duracao: '', assunto: '', periodo: '' }); continue; }
      lr.res.forEach(x => dias.push(Object.assign({ data: data, linha: i + 1, fds: false }, x)));
    }
    out.espacos[k] = { nome: aba.getName(), dias: dias };
  });
  out.geradoEm = new Date().toISOString();
  return out;
}

/** Agenda do auditório e da sala de reuniões (JSON), com cache de 5 minutos. */
function getAgenda(forcar) {
  const cache = CacheService.getScriptCache();
  if (!forcar) { const c = cache.get(AGENDA_CACHE); if (c) return c; }
  const json = JSON.stringify(lerAgenda_());
  if (json.length < 95000) cache.put(AGENDA_CACHE, json, CONFIG.CACHE_SEGUNDOS);
  return json;
}

const NOME_PERIODO_ = { manha: 'manhã', tarde: 'tarde', dia: 'o dia todo' };

/** Confere se as reservas de um dia não se sobrepõem (dia todo ocupa manhã e tarde). */
function conferirPeriodos_(res, alvo, nomeAba) {
  for (let a = 0; a < res.length; a++) for (let b = a + 1; b < res.length; b++) {
    const p = res[a].periodo, q = res[b].periodo;
    if (p === 'dia' || q === 'dia' || p === q) {
      throw new Error(nomeAba + ' já reservado em ' + alvo + ' (' + NOME_PERIODO_[p] + '): ' + res[a].assunto + ' — ' + res[a].resp + '.');
    }
  }
  if (res.length > 2) throw new Error('No máximo duas reservas por dia (manhã e tarde).');
}

/**
 * Grava as reservas de um dia na linha (sempre uma linha por data). Duas reservas → manhã | tarde.
 * Linhas repetidas da mesma data (de versões antigas) são juntadas nesta e apagadas.
 */
function gravarDia_(aba, linhas, data, res) {
  const r = linhas[0] + 1;
  res.sort((p, q) => ['manha', 'dia', 'tarde'].indexOf(p.periodo) - ['manha', 'dia', 'tarde'].indexOf(q.periodo));
  if (!res.length) aba.getRange(r, 2, 1, 6).clearContent();
  else {
    const j = f => res.map(f).join(SEP_AGENDA);
    const dur = res.length > 1 ? j(x => NOME_PERIODO_[x.periodo]) : res[0].duracao || NOME_PERIODO_[res[0].periodo];
    const st = res.some(x => /andamento/i.test(x.status)) ? 'Em andamento' : res.every(x => /conclu/i.test(x.status)) ? 'Concluída' : (res[0].status || 'Não iniciada');
    aba.getRange(r, 2, 1, 3).setValues([[j(x => x.resp), st, res.length > 1 ? j(x => x.hora) : res[0].hora]]);
    aba.getRange(r, 5, 1, 3).setValues([[data, dur, j(x => x.assunto)]]);
  }
  linhas.slice(1).sort((p, q) => q - p).forEach(i => aba.deleteRow(i + 1));
}

/** Linhas da planilha com a data (normalmente uma) e as reservas que elas têm. */
function diaAgenda_(v, alvo) {
  const linhas = [], res = [];
  let fds = false;
  v.forEach((x, i) => {
    if (String(x[0] || '').trim() !== alvo) return;
    linhas.push(i);
    const lr = reservasDaLinha_(x);
    fds = fds || lr.fds;
    lr.res.forEach(y => res.push(Object.assign({ linha: i + 1 }, y)));
  });
  return { linhas: linhas, res: res, fds: fds };
}

/** Reserva o auditório ou a sala num período (manhã, tarde ou o dia todo), na própria linha da data. */
function agendarEspaco(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const resp = String(req.resp || '').trim(), assunto = String(req.assunto || '').trim();
    const periodo = ['manha', 'tarde', 'dia'].indexOf(req.periodo) >= 0 ? req.periodo : 'dia';
    if (!resp || !assunto) throw new Error('Informe o responsável e o assunto.');
    const d = dataIso_(req.data);
    const ss = SpreadsheetApp.openById(CONFIG.AGENDA_ID);
    const aba = abaAgenda_(ss, req.espaco);
    const v = aba.getDataRange().getDisplayValues();
    const alvo = Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy');
    const dia = diaAgenda_(v, alvo);
    if (!dia.linhas.length) throw new Error('O dia ' + alvo + ' ainda não existe na aba "' + aba.getName() + '". Inclua o mês na planilha de agendamento.');
    if (dia.fds) throw new Error(alvo + ' é fim de semana.');
    const hora = String(req.hora || '').trim() || (periodo === 'tarde' ? '13:00' : '08:00');
    const res = dia.res.concat([{ resp: resp, status: 'Não iniciada', hora: hora, duracao: NOME_PERIODO_[periodo], assunto: assunto, periodo: periodo }]);
    conferirPeriodos_(res, alvo, aba.getName());
    gravarDia_(aba, dia.linhas, d, res);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove(AGENDA_CACHE);
    return JSON.stringify({ ok: true, linha: dia.linhas[0] + 1 });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Edita ou cancela uma reserva (identificada pela linha e pela parte: 0 = primeira, 1 = segunda da linha).
 * Confere responsável e assunto antes de gravar. O dia continua numa linha só.
 * req: { espaco, linha, parte, data, antes: { resp, assunto }, excluir, resp, assunto, hora, periodo, status }
 */
function editarAgenda(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.openById(CONFIG.AGENDA_ID);
    const aba = abaAgenda_(ss, req.espaco);
    const v = aba.getDataRange().getDisplayValues();
    const d = dataIso_(req.data);
    const alvo = Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy');
    const dia = diaAgenda_(v, alvo);
    const k = dia.res.findIndex(x => x.linha === Number(req.linha) && x.parte === Number(req.parte || 0) &&
      semAcento_(x.resp) === semAcento_(req.antes && req.antes.resp) && semAcento_(x.assunto) === semAcento_(req.antes && req.antes.assunto));
    if (k < 0) throw new Error('A planilha de agendamento mudou desde o último carregamento. Atualize o painel e tente de novo.');
    const res = dia.res.slice();
    if (req.excluir) res.splice(k, 1);
    else {
      const resp = String(req.resp || '').trim(), assunto = String(req.assunto || '').trim();
      if (!resp || !assunto) throw new Error('Informe o responsável e o assunto.');
      const periodo = ['manha', 'tarde', 'dia'].indexOf(req.periodo) >= 0 ? req.periodo : 'dia';
      const status = ['Não iniciada', 'Em andamento', 'Concluída'].indexOf(req.status) >= 0 ? req.status : 'Não iniciada';
      const velho = res[k];
      res[k] = { resp: resp, assunto: assunto, hora: String(req.hora || '').trim(), status: status, periodo: periodo,
        duracao: velho.periodo === periodo && res.length === 1 ? velho.duracao : NOME_PERIODO_[periodo] };
      res.forEach(x => { x.status = status; }); // o status é um só por linha
      conferirPeriodos_(res, alvo, aba.getName());
    }
    gravarDia_(aba, dia.linhas, d, res);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove(AGENDA_CACHE);
    return JSON.stringify({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Estande de tiro (planilha da CMB, somente leitura) ---------- */

const ESTANDE_CACHE = 'estande_v1';
const MESES_ABA_ = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

/**
 * Lê uma aba mensal do estande. Cada bloco (Gameleira, CIPM) começa numa coluna "data", seguida de "dia" e
 * "horário"; as linhas de tiro são as colunas "OPM" (a de baixo do nome da linha) até o próximo bloco.
 * Cada dia tem três linhas: manhã, tarde e noite. Célula: '' = livre, 'X' = interditado, 'OPM|turma' = reservado.
 */
function lerMesEstande_(aba, ano, mes) {
  const v = aba.getRange(1, 1, aba.getLastRow(), aba.getLastColumn()).getDisplayValues();
  const cab = v[1] || [], opm = v[3] || [], nomes = v[2] || [], tit = v[0] || [];
  const ini = [];
  cab.forEach((x, j) => { if (semAcento_(x) === 'data') ini.push(j); });
  const blocos = ini.map((c, k) => {
    const fim = k + 1 < ini.length ? ini[k + 1] : cab.length;
    let hor = -1;
    for (let j = c; j < fim; j++) if (semAcento_(cab[j]) === 'horario') { hor = j; break; }
    let titulo = '';
    for (let j = c; j < fim && !titulo; j++) { const t = String(tit[j] || ''); if (/\s-\s/.test(t)) titulo = t; }
    const nome = titulo.split(' - ')[0].replace(/\s+/g, '');
    const horario = (titulo.match(/\(([^)]*)\)/) || [])[1] || '';
    const linhas = [];
    for (let j = hor + 1; j < fim; j++) {
      if (semAcento_(opm[j]) !== 'opm') continue;
      const n = String(nomes[j] || '').split('\n')[0].replace(/\s+/g, ' ').trim();
      if (/sala de aula|outras/i.test(semAcento_(nomes[j]))) continue;
      linhas.push({ col: j, nome: (n.match(/^[^)]*\)?/) || [n])[0].trim() });
    }
    return { nome: nome.charAt(0) + nome.slice(1).toLowerCase().replace(/^ipm$/, 'IPM'), sigla: nome, horario: horario, data: c, hor: hor, linhas: linhas };
  }).filter(b => b.hor >= 0 && b.linhas.length);
  blocos.forEach(b => { if (b.sigla === 'CIPM') b.nome = 'CIPM'; });

  const dias = {};
  const b0 = blocos[0];
  let dia = null;
  for (let i = 4; i < v.length && b0; i++) {
    const n = Number(String(v[i][b0.data] || '').trim());
    if (n >= 1 && n <= 31) dia = n;
    const per = semAcento_(v[i][b0.hor]);
    if (!dia || ['manha', 'tarde', 'noite'].indexOf(per) < 0) continue;
    const iso = ano + '-' + ('0' + (mes + 1)).slice(-2) + '-' + ('0' + dia).slice(-2);
    const d = dias[iso] = dias[iso] || { nota: '', p: {} };
    const nota = String(v[i][b0.data + 1] || '').trim();
    if (nota && !/feira|sabado|domingo/.test(semAcento_(nota))) d.nota = nota;
    d.p[per] = blocos.map(b => b.linhas.map(l => {
      const o = String(v[i][l.col] || '').trim(), t = String(v[i][l.col + 1] || '').trim();
      if (/^interditad/i.test(o)) return 'X';
      return o || t ? o + '|' + t : '';
    }));
  }
  return { aba: aba.getName(), gid: aba.getSheetId(), blocos: blocos.map(b => ({ nome: b.nome, horario: b.horario, linhas: b.linhas.map(l => l.nome) })), dias: dias };
}

/** Estande: mês anterior, atual e os três seguintes (as abas que existirem), com cache de 10 minutos. */
function getEstande(forcar) {
  const cache = CacheService.getScriptCache();
  if (!forcar) { const c = cache.get(ESTANDE_CACHE); if (c) return c; }
  const ss = SpreadsheetApp.openById(CONFIG.ESTANDE_ID);
  const hoje = new Date();
  const out = { url: ss.getUrl(), meses: {}, geradoEm: new Date().toISOString() };
  for (let k = -1; k <= 3; k++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() + k, 1);
    const nome = MESES_ABA_[d.getMonth()] + String(d.getFullYear()).slice(-2);
    const aba = ss.getSheets().find(s => s.getName().replace(/\s+/g, '').toUpperCase() === nome);
    if (aba) out.meses[d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2)] = lerMesEstande_(aba, d.getFullYear(), d.getMonth());
  }
  const json = JSON.stringify(out);
  if (json.length < 95000) cache.put(ESTANDE_CACHE, json, 600);
  return json;
}

/* ================================================================== */
/* Cache em blocos (CacheService aceita até 100 KB por chave)          */
/* ================================================================== */

const CACHE_PREFIXO_BASE = 'painel_v3_';

function gravarCache_(json, ano) {
  const CACHE_PREFIXO = prefixoCache_(ano);
  const cache = CacheService.getScriptCache();
  const tamanho = 90000;
  const partes = {};
  let n = 0;
  for (let i = 0; i < json.length; i += tamanho) {
    partes[CACHE_PREFIXO + n] = json.substring(i, i + tamanho);
    n++;
  }
  if (n > 50) return; // grande demais para valer a pena
  partes[CACHE_PREFIXO + 'n'] = String(n);
  cache.putAll(partes, CONFIG.CACHE_SEGUNDOS);
}

function lerCache_(ano) {
  const CACHE_PREFIXO = prefixoCache_(ano);
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get(CACHE_PREFIXO + 'n'));
  if (!n) return null;
  const chaves = [];
  for (let i = 0; i < n; i++) chaves.push(CACHE_PREFIXO + i);
  const partes = cache.getAll(chaves);
  if (Object.keys(partes).length !== n) return null;
  return chaves.map(k => partes[k]).join('');
}

/** Limpa o cache de todos os anos (chamado após qualquer gravação). */
function limparCache() {
  const cache = CacheService.getScriptCache();
  const chaves = [];
  anosDisponiveis_().forEach(a => {
    const p = prefixoCache_(a);
    chaves.push(p + 'n');
    for (let i = 0; i < 50; i++) chaves.push(p + i);
  });
  cache.removeAll(chaves);
}

function prefixoCache_(ano) {
  return CACHE_PREFIXO_BASE + (ano || '') + '_';
}

/* ================================================================== */
/* Vários anos: uma planilha por ano, todas no mesmo painel            */
/* ================================================================== */

/** { "2027": "idDaPlanilha", ... } guardado nas propriedades do script. */
function anosRegistrados_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('ANOS') || '{}'); }
  catch (e) { return {}; }
}

function registrarAno_(ano, id) {
  const m = anosRegistrados_();
  m[ano] = id;
  PropertiesService.getScriptProperties().setProperty('ANOS', JSON.stringify(m));
}

/** O ano de uma planilha vem do nome do arquivo ("Controle de Cursos 2026"). */
function anoDaPlanilha_(ss) {
  const m = String(ss.getName()).match(/\b(20\d{2})\b/);
  return m ? Number(m[1]) : new Date().getFullYear();
}

/** Planilha do ano pedido (sem ano: a planilha onde o script está). */
function planilha_(ano) {
  const base = SpreadsheetApp.getActiveSpreadsheet();
  const alvo = Number(ano) || (base ? anoDaPlanilha_(base) : null);
  // Um ano cadastrado (ex.: a cópia reorganizada por unidade) tem prioridade sobre a planilha do script.
  const id = alvo ? anosRegistrados_()[alvo] : null;
  if (id && !(base && base.getId() === id)) return SpreadsheetApp.openById(id);
  if (base && (!ano || anoDaPlanilha_(base) === Number(ano))) return base;
  if (!base) throw new Error('Script sem planilha vinculada.');
  const achada = alvo ? descobrirAno_(alvo) : null;
  if (achada) return achada;
  throw new Error('Não há planilha cadastrada para ' + ano + '.');
}

/**
 * Procura no Drive a planilha "Controle de Cursos <ano>" (a mais recente, se houver cópias) e a cadastra no painel.
 * Usada quando o ano ainda não está registrado (ex.: planilha criada fora do painel).
 */
function descobrirAno_(ano) {
  try {
    const it = DriveApp.searchFiles('title contains "Controle de Cursos ' + ano + '" and mimeType = "application/vnd.google-apps.spreadsheet" and trashed = false');
    let melhor = null;
    while (it.hasNext()) {
      const f = it.next();
      if (!/\(por unidade\)/i.test(f.getName()) && (!melhor || f.getLastUpdated() > melhor.getLastUpdated())) melhor = f;
    }
    if (!melhor) return null;
    registrarAno_(Number(ano), melhor.getId());
    return SpreadsheetApp.openById(melhor.getId());
  } catch (e) {
    return null;
  }
}

/** Ano em que o painel abre: o mais recente com planilha, até o ano que vem. */
function anoPadrao_() {
  const prox = new Date().getFullYear() + 1;
  if (!anosRegistrados_()[prox]) {
    const cache = CacheService.getScriptCache(), k = 'sem_planilha_' + prox;
    if (!cache.get(k) && !descobrirAno_(prox)) cache.put(k, '1', 21600); // não procura de novo por 6 h
  }
  const anos = anosDisponiveis_().filter(a => a <= prox);
  return anos.length ? Math.max.apply(null, anos) : null;
}

function anosDisponiveis_() {
  const anos = Object.keys(anosRegistrados_()).map(Number);
  const base = SpreadsheetApp.getActiveSpreadsheet();
  if (base) anos.push(anoDaPlanilha_(base));
  return Array.from(new Set(anos)).sort();
}

/** Aba de formandos: "Formandos 2026", "Formandos 2027"... */
function abaFormandos_(ss) {
  return ss.getSheetByName(CONFIG.ABA_FORMANDOS) ||
    ss.getSheets().find(s => /^formandos\b/.test(semAcento_(s.getName()))) || null;
}

/* ================================================================== */
/* Incluir turma nova (copia o checklist de uma turma modelo)          */
/* ================================================================== */

/**
 * Cria uma turma nova numa aba de curso, copiando o checklist da turma modelo:
 *  - linha no resumo da aba (as fórmulas de contagem apontam para o novo bloco);
 *  - bloco de etapas com prazos recalculados pelas datas novas;
 *  - linha no Cadastro de Turmas, no Painel Geral, em Formandos e no Calendario.
 */
function criarTurma(req) {
  return comTrava_(ss => {
    const nome = String(req.nome || '').trim();
    const local = String(req.local || '').trim();
    if (!nome) throw new Error('Informe o nome da turma.');
    if (!req.inicio || !req.fim) throw new Error('Informe início e término.');
    const ini = dataIso_(req.inicio), fim = dataIso_(req.fim);
    if (fim < ini) throw new Error('O término não pode ser antes do início.');

    const aba = abaOuErro_(ss, req.aba);
    const nomeAba = aba.getName();
    let v = aba.getDataRange().getValues();
    const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
    if (h < 0) throw new Error('Resumo de turmas não encontrado na aba ' + nomeAba + '.');
    const cr = indice_(v[h]);
    const larguraResumo = larguraCabecalho_(v[h]);
    const resumo = [];
    for (let i = h + 1; i < v.length && texto_(v[i][0]); i++) resumo.push(i + 1);
    if (resumo.some(l => chave_(texto_(v[l - 1][0])) === chave_(nome))) throw new Error('Já existe uma turma "' + nome + '" nesta aba.');
    const k = resumo.findIndex(l => chave_(texto_(v[l - 1][0])) === chave_(req.modelo));
    if (k < 0) throw new Error('Turma modelo "' + req.modelo + '" não encontrada na aba ' + nomeAba + '.');
    const tplRow = resumo[k];
    const ultimoResumo = resumo[resumo.length - 1];

    // 1) Linha nova no resumo (as fórmulas da planilha se ajustam sozinhas à inserção).
    aba.insertRowAfter(ultimoResumo);
    const R = ultimoResumo + 1;

    // 2) Bloco de etapas da turma modelo (posições relidas após a inserção).
    v = aba.getDataRange().getValues();
    const blocos = [];
    for (let i = R; i < v.length; i++) {
      const l = v[i].map(x => semAcento_(x));
      if (l[0] === 'fase' && l.indexOf('etapa') >= 0 && l.indexOf('status') >= 0) blocos.push(i + 1);
    }
    const cab = blocos[k];
    if (!cab) throw new Error('Bloco de etapas da turma modelo não encontrado.');
    const srcIni = cab - 1;
    const limite = k + 1 < blocos.length ? blocos[k + 1] - 2 : v.length;
    let srcFim = cab;
    for (let i = cab + 1; i <= limite; i++) if (v[i - 1].some(x => x !== '' && x !== null)) srcFim = i;
    const nLin = srcFim - srcIni + 1;
    const nCol = larguraCabecalho_(v[cab - 1]);
    const col = indice_(v[cab - 1]);

    const destIni = ultimaLinhaComDados_(v) + 3;
    const D = destIni - srcIni;
    if (aba.getMaxRows() < destIni + nLin) aba.insertRowsAfter(aba.getMaxRows(), destIni + nLin - aba.getMaxRows());
    const src = aba.getRange(srcIni, 1, nLin, nCol), dst = aba.getRange(destIni, 1, nLin, nCol);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);

    const regras = [{ aba: null, de: tplRow, ate: tplRow, para: R }, { aba: null, de: srcIni, ate: srcFim, desloc: D }];
    const sv = src.getValues(), sf = src.getFormulas();
    const bloco = sv.map((row, i) => row.map((x, j) => {
      if (sf[i][j]) return reescreverFormula_(sf[i][j], nomeAba, regras);
      if (i > 1 && texto_(row[col['etapa']])) {
        if (j === col['status']) return x === 'Não se aplica' ? x : 'Pendente';
        if (j === col['data conclusao'] || j === col['observacoes']) return '';
      }
      return x;
    }));
    if (!sf[0][0]) bloco[0][0] = ' ' + nome + '  |  Período: ' + texto_(ini) + ' a ' + texto_(fim) + (local ? '  |  Local/Unidade: ' + local : '');
    dst.setValues(bloco);

    // 3) Linha do resumo: mesmas fórmulas da modelo, apontando para o novo bloco.
    const tpl = aba.getRange(tplRow, 1, 1, larguraResumo);
    tpl.copyTo(aba.getRange(R, 1, 1, larguraResumo), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    const tv = tpl.getValues()[0], tf = tpl.getFormulas()[0];
    const linha = tv.map((x, j) => tf[j] ? reescreverFormula_(tf[j], nomeAba, regras) : x);
    linha[cr['turma']] = nome;
    if (!tf[cr['inicio']]) linha[cr['inicio']] = ini;
    if (!tf[cr['termino']]) linha[cr['termino']] = fim;
    if (cr['local/unidade'] !== undefined && !tf[cr['local/unidade']]) linha[cr['local/unidade']] = local;
    if (cr['formados'] !== undefined && !tf[cr['formados']]) linha[cr['formados']] = '';
    aba.getRange(R, 1, 1, larguraResumo).setValues([linha]);

    // 4) Cadastro de Turmas, Painel Geral, Formandos e Calendario.
    const cad = incluirNoCadastro_(ss, nomeAba, tplRow, R, req);
    incluirNoPainelGeral_(ss, nomeAba, tplRow, R, cad);
    incluirEmFormandos_(ss, req.curso || nomeAba, nome, req.cidade || local, req.matriculados);
    incluirNoCalendario_(ss, ini, fim, req.treinamento || nome, req.vagas, local);

    historico_(ss, nomeAba, R, nome, '', 'Turma incluída', texto_(ini) + ' a ' + texto_(fim) + ' · modelo: ' + req.modelo);
    return { ok: true, linha: R };
  }, req.ano);
}

function incluirNoCadastro_(ss, nomeAba, tplRow, R, req) {
  const c = cadastro_(ss);
  const v = c.aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['id', 'curso', 'turma'], 6);
  const largura = larguraCabecalho_(v[h]);
  let tpl = -1, ultimo = h + 1, maxId = 0;
  for (let i = h + 1; i < v.length; i++) {
    if (!texto_(v[i][c.col['turma']]) && !texto_(v[i][c.col['id']])) continue;
    ultimo = i + 1;
    maxId = Math.max(maxId, numero_(v[i][c.col['id']]) || 0);
    if (chave_(texto_(v[i][c.col['turma']])) === chave_(req.modelo)) tpl = i + 1;
  }
  if (tpl < 0) return null; // modelo fora do cadastro: segue sem esta linha
  c.aba.insertRowAfter(ultimo);
  const nova = ultimo + 1;
  const src = c.aba.getRange(tpl, 1, 1, largura);
  src.copyTo(c.aba.getRange(nova, 1, 1, largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  src.copyTo(c.aba.getRange(nova, 1, 1, largura), SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  const regras = [{ aba: null, de: tpl, ate: tpl, para: nova }, { aba: nomeAba, de: tplRow, ate: tplRow, para: R }];
  const sv = src.getValues()[0], sf = src.getFormulas()[0];
  const linha = sv.map((x, j) => sf[j] ? reescreverFormula_(sf[j], c.aba.getName(), regras) : x);
  const col = c.col;
  linha[col['id']] = maxId + 1;
  if (!sf[col['turma']]) linha[col['turma']] = req.nome;
  if (col['local/unidade'] !== undefined && !sf[col['local/unidade']]) linha[col['local/unidade']] = req.local || '';
  if (col['inicio'] !== undefined && !sf[col['inicio']]) linha[col['inicio']] = dataIso_(req.inicio);
  if (col['termino'] !== undefined && !sf[col['termino']]) linha[col['termino']] = dataIso_(req.fim);
  if (col['observacoes'] !== undefined) linha[col['observacoes']] = '';
  if (col['situacao temporal'] !== undefined && !sf[col['situacao temporal']]) {
    const fI = letra_(col['inicio'] + 1) + nova, fT = letra_(col['termino'] + 1) + nova;
    linha[col['situacao temporal']] = '=IF(TODAY()<' + fI + ',"Planejamento",IF(TODAY()<=' + fT + ',"Em execução","Encerrado"))';
  }
  c.aba.getRange(nova, 1, 1, largura).setValues([linha]);
  if (req.unidade) c.aba.getRange(nova, colunaUnidade_(c) + 1).setValue(req.unidade);
  if (req.cursoOficial) c.aba.getRange(nova, colunaCadastro_(c, 'curso (sige)', 'Curso (SiGE)') + 1).setValue(req.cursoOficial);
  if (req.cidade) c.aba.getRange(nova, colunaCadastro_(c, 'cidade', 'Cidade') + 1).setValue(req.cidade);
  return { tpl: tpl, nova: nova, aba: c.aba.getName() };
}

function incluirNoPainelGeral_(ss, nomeAba, tplRow, R, cad) {
  const aba = ss.getSheets().find(s => CONFIG.ABAS_IGNORADAS.indexOf(s.getName()) >= 0);
  if (!aba) return;
  const v = aba.getDataRange().getValues(), f = aba.getDataRange().getFormulas();
  const h = acharCabecalho_(v, ['curso', 'turma', 'inicio'], 6);
  if (h < 0) return;
  const largura = larguraCabecalho_(v[h]);
  const alvo = new RegExp("(^|[^A-Za-z0-9_])'?" + nomeAba.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "'?!\\$?[A-Z]{1,3}\\$?" + tplRow + '(?!\\d)');
  let tpl = -1, ultimo = h + 1;
  for (let i = h + 1; i < v.length; i++) {
    if (!v[i].some(x => x !== '' && x !== null) && !f[i].some(Boolean)) continue;
    ultimo = i + 1;
    if (f[i].some(x => alvo.test(x))) tpl = i + 1;
  }
  if (tpl < 0) return;
  aba.insertRowAfter(ultimo);
  const nova = ultimo + 1;
  const src = aba.getRange(tpl, 1, 1, largura);
  src.copyTo(aba.getRange(nova, 1, 1, largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  const regras = [{ aba: null, de: tpl, ate: tpl, para: nova }, { aba: nomeAba, de: tplRow, ate: tplRow, para: R }];
  if (cad) regras.push({ aba: cad.aba, de: cad.tpl, ate: cad.tpl, para: cad.nova });
  const sv = src.getValues()[0], sf = src.getFormulas()[0];
  aba.getRange(nova, 1, 1, largura).setValues([sv.map((x, j) => sf[j] ? reescreverFormula_(sf[j], aba.getName(), regras) : x)]);
}

function incluirEmFormandos_(ss, curso, turma, local, matriculados) {
  const aba = abaFormandos_(ss);
  if (!aba) return;
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['curso', 'turma', 'formados'], 5);
  if (h < 0) return;
  const c = indice_(v[h]);
  let ultimo = -1;
  for (let i = h + 1; i < v.length; i++) if (texto_(v[i][c['curso']])) ultimo = i + 1;
  if (ultimo < 0) return;
  // Insere ANTES da última linha para que os intervalos dos totais (SUMIF) se expandam.
  aba.insertRowBefore(ultimo);
  const largura = c['formados'] + 1;
  aba.getRange(ultimo + 1, 1, 1, largura).copyTo(aba.getRange(ultimo, 1, 1, largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  const linha = new Array(largura).fill('');
  linha[c['curso']] = curso; linha[c['turma']] = turma;
  if (c['local'] !== undefined) linha[c['local']] = local;
  linha[c['formados']] = 0;
  aba.getRange(ultimo, 1, 1, largura).setValues([linha]);
  const n = Number(matriculados);
  if (matriculados !== '' && matriculados != null && n >= 0) aba.getRange(ultimo, colunaMatriculados_(aba, h, v[h]) + 1).setValue(Math.round(n));
}

function incluirNoCalendario_(ss, ini, fim, treinamento, vagas, local) {
  const aba = ss.getSheetByName(CONFIG.ABA_CALENDARIO) || ss.getSheets().find(s => semAcento_(s.getName()).indexOf('calendario') >= 0);
  if (!aba) return;
  const v = aba.getDataRange().getDisplayValues();
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const mes = ini.getMonth();
  const mesmoMes = ini.getMonth() === fim.getMonth();
  const dd = d => ('0' + d.getDate()).slice(-2), mm = d => ('0' + (d.getMonth() + 1)).slice(-2);
  const periodo = ini.getTime() === fim.getTime() ? dd(ini) + '/' + mm(ini)
    : mesmoMes ? dd(ini) + ' a ' + dd(fim) + '/' + mm(fim) : dd(ini) + '/' + mm(ini) + ' a ' + dd(fim) + '/' + mm(fim);

  // Blocos do calendário: { mes, titulo, cab, ultimo, col }.
  const blocos = [];
  for (let i = 0; i < v.length; i++) {
    const r = v[i].map(x => String(x).trim()), cheias = r.filter(Boolean);
    if (!cheias.length) continue;
    const m = MESES.indexOf(semAcento_(cheias[0]));
    if (cheias.length <= 2 && m >= 0) { blocos.push({ mes: m, titulo: i + 1, cab: -1, ultimo: -1, col: null }); continue; }
    const b = blocos[blocos.length - 1];
    if (!b) continue;
    const n = r.map(x => semAcento_(x));
    if (b.cab < 0 && n.indexOf('periodo') >= 0) { b.cab = i + 1; b.col = n; continue; }
    if (b.cab > 0) b.ultimo = i + 1;
  }
  const colunas = n => ({ periodo: n.indexOf('periodo'), treinamento: n.findIndex(x => x.indexOf('treinamento') >= 0), vagas: n.findIndex(x => x.indexOf('vagas') >= 0), local: n.findIndex(x => x.indexOf('local') >= 0 || x.indexOf('obs') >= 0) });
  const largura = aba.getLastColumn();
  const montar = c => { const l = new Array(largura).fill(''); l[c.periodo] = periodo; l[c.treinamento] = treinamento; if (c.vagas >= 0) l[c.vagas] = vagas ? String(vagas) : '-'; if (c.local >= 0) l[c.local] = local; return l; };

  const doMes = blocos.find(b => b.mes === mes && b.cab > 0);
  if (doMes) {
    const depois = doMes.ultimo > 0 ? doMes.ultimo : doMes.cab;
    aba.insertRowAfter(depois);
    if (doMes.ultimo > 0) aba.getRange(doMes.ultimo, 1, 1, largura).copyTo(aba.getRange(depois + 1, 1, 1, largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    aba.getRange(depois + 1, 1, 1, largura).setValues([montar(colunas(doMes.col))]);
    return;
  }
  // Mês ainda sem bloco: cria no fim, copiando a formatação do primeiro mês.
  const modelo = blocos.find(b => b.cab > 0);
  if (!modelo) return;
  const base = ultimaLinhaComDados_(v) + 2;
  aba.getRange(modelo.titulo, 1, 3, largura).copyTo(aba.getRange(base, 1, 3, largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  const cabecalho = v[modelo.cab - 1].slice(0, largura);
  const titulo = new Array(largura).fill(''); titulo[0] = MESES_TITULO_[mes];
  aba.getRange(base, 1, 3, largura).setValues([titulo, cabecalho, montar(colunas(cabecalho.map(x => semAcento_(x))))]);
}

const MESES_TITULO_ = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

/* ================================================================== */
/* Criar o ano seguinte: cópia "espelho" da planilha                   */
/* ================================================================== */

/**
 * Copia a planilha do ano de origem para o ano seguinte, mantendo cursos,
 * turmas, locais, vagas e checklists. Avança as datas, zera status
 * (exceto "Não se aplica"), datas de conclusão, observações das etapas,
 * formados e histórico. A planilha de origem não é alterada.
 *  req.modoDatas: 'semana' (mesmo dia da semana, +364 dias) | 'data' (mesmo dia e mês)
 *  req.canceladas: 'manter' | 'reativar'
 */
function criarAnoSeguinte(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const origem = planilha_(req.ano);
    const anoOrigem = anoDaPlanilha_(origem), novoAno = anoOrigem + 1;
    if (anosRegistrados_()[novoAno]) throw new Error('A planilha de ' + novoAno + ' já existe.');
    const avancar = d => {
      const n = new Date(d.getTime());
      if (req.modoDatas === 'data') n.setFullYear(n.getFullYear() + 1);
      else n.setDate(n.getDate() + 364);
      return n;
    };

    const arquivo = DriveApp.getFileById(origem.getId());
    const pastas = arquivo.getParents();
    const nome = /\b20\d{2}\b/.test(origem.getName()) ? origem.getName().replace(/\b20\d{2}\b/, String(novoAno)) : origem.getName() + ' ' + novoAno;
    const copia = pastas.hasNext() ? arquivo.makeCopy(nome, pastas.next()) : arquivo.makeCopy(nome);
    const ss = SpreadsheetApp.openById(copia.getId());

    const af = abaFormandos_(ss);
    const fixas = [CONFIG.ABA_CADASTRO, af ? af.getName() : '', CONFIG.ABA_REGRAS, CONFIG.ABA_LISTAS, CONFIG.ABA_HISTORICO, CONFIG.ABA_CALENDARIO, CONFIG.ABA_RESOLUCAO, CONFIG.ABA_PRAZOS, CONFIG.ABA_LOGISTICA, CONFIG.ABA_LOG_TURMAS, CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FERIADOS].concat(CONFIG.ABAS_IGNORADAS);

    ss.getSheets().forEach(aba => {
      const nomeAba = aba.getName();
      // Títulos com o ano ("... AET/CPE 2026") nas primeiras linhas.
      trocarAnoNosTitulos_(aba, anoOrigem, novoAno);
      if (fixas.indexOf(nomeAba) >= 0) return;

      const v = aba.getDataRange().getValues();
      const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
      if (h < 0) return;

      // Etapas: status, conclusão e observações por coluna de cada bloco.
      const cabs = [];
      for (let i = h + 1; i < v.length; i++) {
        const l = v[i].map(x => semAcento_(x));
        if (l[0] === 'fase' && l.indexOf('etapa') >= 0 && l.indexOf('status') >= 0) cabs.push(i);
      }
      cabs.forEach((i, idx) => {
        const col = indice_(v[i]);
        const fim = idx + 1 < cabs.length ? cabs[idx + 1] - 1 : v.length; // exclusivo: para antes do título do próximo bloco
        const n = fim - (i + 1);
        if (n <= 0) return;
        const colStatus = v.slice(i + 1, fim).map(r => [texto_(r[col['etapa']]) ? (r[col['status']] === 'Não se aplica' ? 'Não se aplica' : 'Pendente') : r[col['status']]]);
        escreverColuna_(aba, i + 2, col['status'] + 1, colStatus);
        if (col['data conclusao'] !== undefined) escreverColuna_(aba, i + 2, col['data conclusao'] + 1, colStatus.map(() => ['']));
        if (col['observacoes'] !== undefined) escreverColuna_(aba, i + 2, col['observacoes'] + 1, colStatus.map(() => ['']));
      });

      // Datas digitadas (sem fórmula): resumo, linhas avulsas e quadros auxiliares.
      const v2 = aba.getDataRange().getValues(), f2 = aba.getDataRange().getFormulas();
      for (let i = 0; i < v2.length; i++) {
        for (let j = 0; j < v2[i].length; j++) {
          if (v2[i][j] instanceof Date && !f2[i][j] && v2[i][j].getFullYear() > 1950) aba.getRange(i + 1, j + 1).setValue(avancar(v2[i][j]));
        }
      }

      // Formados do resumo e títulos "Período: dd/mm/aaaa a dd/mm/aaaa" dos blocos.
      const v3 = aba.getDataRange().getValues();
      const cr = indice_(v3[h]);
      const resumo = [];
      for (let i = h + 1; i < v3.length && texto_(v3[i][0]); i++) resumo.push(i);
      if (cr['formados'] !== undefined) resumo.forEach(i => { const c = aba.getRange(i + 1, cr['formados'] + 1); if (!c.getFormula()) c.setValue(''); });
      let k = 0;
      for (let i = h + 1; i < v3.length; i++) {
        const l = v3[i].map(x => semAcento_(x));
        if (!(l[0] === 'fase' && l.indexOf('etapa') >= 0)) continue;
        const r = resumo[k++];
        if (r === undefined || i < 1) continue;
        const celT = aba.getRange(i, 1);
        const t = String(celT.getValue()), re = /Per[ií]odo:\s*\d{2}\/\d{2}\/\d{4}(\s*a\s*\d{2}\/\d{2}\/\d{4})?/;
        if (!celT.getFormula() && re.test(t)) celT.setValue(t.replace(re, 'Período: ' + texto_(v3[r][cr['inicio']]) + ' a ' + texto_(v3[r][cr['termino']])));
      }
    });

    // Cadastro: canceladas (manter ou reativar) e observações limpas.
    const cad = cadastro_(ss);
    const cv = cad.aba.getDataRange().getValues();
    const hc = acharCabecalho_(cv, ['id', 'curso', 'turma'], 6);
    for (let i = hc + 1; i < cv.length; i++) {
      if (!texto_(cv[i][cad.col['turma']])) continue;
      const cel = cad.aba.getRange(i + 1, cad.col['situacao temporal'] + 1);
      const cancelada = !cel.getFormula() && /cancel/i.test(String(cel.getValue()));
      if (cancelada && req.canceladas === 'reativar') {
        const nota = cel.getNote();
        const fI = letra_(cad.col['inicio'] + 1) + (i + 1), fT = letra_(cad.col['termino'] + 1) + (i + 1);
        cel.setFormula(nota.indexOf(NOTA_FORMULA) === 0 ? nota.substring(NOTA_FORMULA.length).trim()
          : '=IF(TODAY()<' + fI + ',"Planejamento",IF(TODAY()<=' + fT + ',"Em execução","Encerrado"))');
        cel.clearNote();
      }
      const obs = cad.aba.getRange(i + 1, cad.col['observacoes'] + 1);
      if (!obs.getFormula() && !(cancelada && req.canceladas !== 'reativar')) obs.setValue('');
      // Turmas desmarcadas no formulário (fora da Resolução do ano novo) já nascem canceladas.
      if ((req.cancelar || []).indexOf(i + 1) >= 0 && !(cancelada && req.canceladas !== 'reativar')) {
        const f = cel.getFormula();
        if (f) cel.setNote(NOTA_FORMULA + f);
        cel.setValue('Cancelado');
        if (!obs.getFormula()) obs.setValue('Não prevista na Resolução ' + novoAno + '.');
      }
    }

    // Formandos: nome da aba e quantidades zeradas.
    if (af) {
      if (/\b20\d{2}\b/.test(af.getName())) af.setName(af.getName().replace(/\b20\d{2}\b/, String(novoAno)));
      const fv = af.getDataRange().getValues();
      const hf = acharCabecalho_(fv, ['curso', 'turma', 'formados'], 5);
      if (hf >= 0) {
        const c = indice_(fv[hf]);
        for (let i = hf + 1; i < fv.length; i++) {
          if (!texto_(fv[i][c['curso']])) continue;
          const cel = af.getRange(i + 1, c['formados'] + 1);
          if (!cel.getFormula()) cel.setValue(0);
        }
        // Matriculados: estimativa da Resolução do ano novo (alunos ÷ turmas), editável depois.
        const est = req.matriculados || {};
        if (Object.keys(est).length) {
          const colM = colunaMatriculados_(af, hf, fv[hf]);
          for (let i = hf + 1; i < fv.length; i++) {
            if (!texto_(fv[i][c['curso']])) continue;
            const n = est[i + 1];
            af.getRange(i + 1, colM + 1).setValue(n == null ? '' : n);
          }
        }
      }
    }

    avancarCalendario_(ss, avancar, novoAno);

    // Cursos externos são do ano: começam vazios no ano novo.
    [CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS].forEach(n => { const a = ss.getSheetByName(n); if (a && a.getLastRow() > 1) a.deleteRows(2, a.getLastRow() - 1); });

    // Situação da logística começa vazia no ano novo.
    const lt = ss.getSheetByName(CONFIG.ABA_LOG_TURMAS);
    if (lt && lt.getLastRow() > 1) lt.deleteRows(2, lt.getLastRow() - 1);

    // Histórico do painel começa vazio no ano novo.
    const hist = ss.getSheetByName(CONFIG.ABA_HISTORICO);
    if (hist && hist.getLastRow() > 1) hist.deleteRows(2, hist.getLastRow() - 1);

    registrarAno_(novoAno, ss.getId());
    SpreadsheetApp.flush();
    limparCache();
    historico_(origem, CONFIG.ABA_CADASTRO, '', '', '', 'Ano ' + novoAno + ' criado', ss.getUrl());
    return JSON.stringify({ ok: true, ano: novoAno, url: ss.getUrl(), nome: ss.getName() });
  } finally {
    lock.releaseLock();
  }
}

/** Calendario: avança os períodos ("17 a 18/09") e o ano do título. */
function avancarCalendario_(ss, avancar, novoAno) {
  const aba = ss.getSheetByName(CONFIG.ABA_CALENDARIO) || ss.getSheets().find(s => semAcento_(s.getName()).indexOf('calendario') >= 0);
  if (!aba) return;
  const v = aba.getDataRange().getDisplayValues(), f = aba.getDataRange().getFormulas();
  const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const dd = d => ('0' + d.getDate()).slice(-2), mm = d => ('0' + (d.getMonth() + 1)).slice(-2);
  let mes = -1, cp = -1;
  for (let i = 0; i < v.length; i++) {
    const r = v[i].map(x => String(x).trim()), cheias = r.filter(Boolean);
    if (!cheias.length) continue;
    const m = MESES.indexOf(semAcento_(cheias[0]));
    if (cheias.length <= 2 && m >= 0) { mes = m; continue; }
    const n = r.map(x => semAcento_(x));
    if (n.indexOf('periodo') >= 0) { cp = n.indexOf('periodo'); continue; }
    if (mes < 0 || cp < 0 || !r[cp] || f[i][cp]) continue;
    const datas = periodoParaDatas_(r[cp], mes, novoAno - 1);
    if (!datas) continue;
    const a = avancar(datas[0]), b = avancar(datas[1]);
    const txt = a.getTime() === b.getTime() ? dd(a) + '/' + mm(a)
      : a.getMonth() === b.getMonth() ? dd(a) + ' a ' + dd(b) + '/' + mm(b) : dd(a) + '/' + mm(a) + ' a ' + dd(b) + '/' + mm(b);
    aba.getRange(i + 1, cp + 1).setValue(txt);
  }
}

function trocarAnoNosTitulos_(aba, de, para) {
  const n = Math.min(aba.getLastRow(), 10), c = aba.getLastColumn();
  if (n < 1 || c < 1) return;
  const r = aba.getRange(1, 1, n, c), v = r.getValues(), f = r.getFormulas();
  for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) {
    if (!f[i][j] && typeof v[i][j] === 'string' && v[i][j].indexOf(String(de)) >= 0 && /[A-Za-zÀ-ú]/.test(v[i][j])) {
      aba.getRange(i + 1, j + 1).setValue(v[i][j].split(String(de)).join(String(para)));
    }
  }
}

/* ---------- utilitários das inclusões ---------- */

/** Escreve uma coluna de valores, sem tocar nas células que têm fórmula. */
function escreverColuna_(aba, linha, coluna, valores) {
  const r = aba.getRange(linha, coluna, valores.length, 1);
  const f = r.getFormulas();
  if (f.every(x => !x[0])) { r.setValues(valores); return; }
  valores.forEach((x, i) => { if (!f[i][0]) aba.getRange(linha + i, coluna).setValue(x[0]); });
}

/** Quantas colunas tem um cabeçalho (até a primeira célula vazia depois da coluna A). */
function larguraCabecalho_(linha) {
  let n = 0;
  for (let j = 0; j < linha.length; j++) { if (texto_(linha[j])) n = j + 1; else if (j > 0) break; }
  return Math.max(n, 1);
}

function ultimaLinhaComDados_(v) {
  for (let i = v.length - 1; i >= 0; i--) if (v[i].some(x => x !== '' && x !== null)) return i + 1;
  return 0;
}

/**
 * Reescreve referências de linha (A1) numa fórmula.
 * Cada regra: { aba: null (a própria aba) | 'Nome', de, ate, para | desloc }.
 * Textos entre aspas não são alterados.
 */
function reescreverFormula_(formula, abaAtual, regras) {
  const partes = String(formula).split('"');
  const limpa = n => String(n || '').replace(/^'|'$/g, '');
  for (let p = 0; p < partes.length; p += 2) { // índices pares = fora de aspas
    partes[p] = partes[p].replace(/((?:'[^']+'|[A-Za-zÀ-ú0-9_]+)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(A-Za-z_])/g, (m, aba, d1, c, d2, lin, pos, str) => {
      const antes = pos > 0 ? str[pos - 1] : '';
      if (!aba && /[A-Za-z0-9_.$]/.test(antes)) return m;
      const nomeRef = aba ? limpa(aba.slice(0, -1)) : null;
      const mesma = !nomeRef || nomeRef === abaAtual;
      const n = Number(lin);
      for (const r of regras) {
        const casa = r.aba === null ? mesma : nomeRef === r.aba || (mesma && r.aba === abaAtual);
        if (casa && n >= r.de && n <= r.ate) {
          const novo = r.para !== undefined ? r.para : n + r.desloc;
          return (aba || '') + d1 + c + d2 + novo;
        }
      }
      return m;
    });
  }
  return partes.join('"');
}

/* ================================================================== */
/* Incluir / excluir etapas do checklist                               */
/* ================================================================== */

const ORDEM_FASES_ = ['ANTES', 'DURANTE', 'DEPOIS'];

/** "=B5-25" → { ref: 'inicio', dias: -25 }; "=C5+7" → { ref: 'termino', dias: 7 }; data digitada → null. */
function regraPrazo_(f, letras) {
  const m = String(f || '').match(/^=\$?([A-Z]{1,3})\$?\d+\s*(?:([+-])\s*(\d+))?\s*$/);
  if (!m) return null;
  const ref = m[1] === letras.ini ? 'inicio' : m[1] === letras.fim ? 'termino' : null;
  if (!ref) return null;
  return { ref: ref, dias: m[2] ? (m[2] === '-' ? -1 : 1) * Number(m[3]) : 0 };
}

/** Fórmula do prazo a partir da linha da turma no resumo: { ref: 'inicio'|'termino', dias: ±n }. */
function formulaPrazo_(ss, aba, linhaResumo, regra) {
  if (!linhaResumo) throw new Error('Linha da turma no resumo não informada.');
  const v = aba.getRange(1, 1, Math.min(aba.getLastRow(), 8), aba.getLastColumn()).getValues();
  const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
  if (h < 0) throw new Error('Resumo de turmas não encontrado na aba ' + aba.getName() + '.');
  const c = indice_(v[h]);
  const letra = letra_((regra.ref === 'termino' ? c['termino'] : c['inicio']) + 1);
  const n = Math.round(Number(regra.dias) || 0);
  return '=' + letra + linhaResumo + (n ? (n > 0 ? '+' : '-') + Math.abs(n) : '');
}

/** Bloco de etapas de uma turma: localiza pelo cabeçalho mais próximo acima de `linhaRef` (ou pelo índice da turma no resumo). */
function blocoDaTurma_(aba, linhaResumo) {
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
  const resumo = [];
  for (let i = h + 1; i < v.length && texto_(v[i][0]); i++) resumo.push(i + 1);
  const k = resumo.indexOf(Number(linhaResumo));
  if (k < 0) throw new Error('Turma não encontrada no resumo (linha ' + linhaResumo + ').');
  const cabs = [];
  for (let i = h + 1; i < v.length; i++) {
    const l = v[i].map(x => semAcento_(x));
    if (l[0] === 'fase' && l.indexOf('etapa') >= 0 && l.indexOf('status') >= 0) cabs.push(i + 1);
  }
  const cab = cabs[k];
  if (!cab) throw new Error('Bloco de etapas da turma não encontrado.');
  const col = indice_(v[cab - 1]);
  const limite = k + 1 < cabs.length ? cabs[k + 1] - 2 : v.length;
  const etapas = [];
  for (let r = cab + 1; r <= limite; r++) {
    const nome = texto_((v[r - 1] || [])[col['etapa']]);
    if (nome) etapas.push({ linha: r, nome: nome, fase: texto_(v[r - 1][col['fase']]).toUpperCase() });
  }
  return { cab: cab, col: col, largura: larguraCabecalho_(v[cab - 1]), etapas: etapas, cr: indice_(v[h]), turma: texto_(v[Number(linhaResumo) - 1][0]) };
}

/** Faz as contagens do resumo (COUNTA/COUNTIF F12:F48) cobrirem exatamente as etapas do bloco. */
function ajustarContagens_(aba, linhaResumo, cab, ultima) {
  const lr = Math.max(aba.getLastColumn(), 1);
  const rng = aba.getRange(linhaResumo, 1, 1, lr), f = rng.getFormulas()[0];
  f.forEach((fx, j) => {
    if (!fx) return;
    const novo = fx.replace(/(\$?[A-Z]{1,3}\$?)(\d+):(\$?[A-Z]{1,3}\$?)(\d+)/g, (m, c1, a, c2, b) => {
      a = Number(a); b = Number(b);
      return a >= cab - 1 && a <= cab + 2 ? c1 + (cab + 1) + ':' + c2 + ultima : m;
    });
    if (novo !== fx) aba.getRange(linhaResumo, j + 1).setFormula(novo);
  });
}

/** Mesmo verbo e 2/3 das palavras: "Solitar relação de discentes" ≈ "Solicitar relação de discentes". */
function parecida_(a, b) {
  const pal = s => semAcento_(s).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 3);
  const A = pal(a), B = pal(b);
  if (!A.length || !B.length || A[0].slice(0, 4) !== B[0].slice(0, 4)) return false;
  const comuns = A.filter(w => B.some(x => x.slice(0, 5) === w.slice(0, 5))).length;
  return comuns >= Math.ceil(A.length * 2 / 3);
}

/**
 * Insere uma etapa num bloco. Posição: logo abaixo da etapa d.depoisDe (nome igual
 * ou parecido; '' = no início do checklist); sem ela, no fim da fase d.fase.
 */
function inserirEtapa_(aba, linhaResumo, d) {
  const b = blocoDaTurma_(aba, linhaResumo);
  let fase = String(d.fase || 'ANTES').toUpperCase();
  const ordem = f => { const i = ORDEM_FASES_.indexOf(f); return i < 0 ? 3 : i; };
  let depois = null;
  if (d.depoisDe === '') depois = b.cab;
  else if (d.depoisDe) {
    const alvo = b.etapas.find(e => semAcento_(e.nome) === semAcento_(d.depoisDe)) || b.etapas.find(e => parecida_(d.depoisDe, e.nome));
    if (alvo) depois = alvo.linha;
  }
  if (depois === null) {
    depois = b.cab;
    b.etapas.forEach(e => { if (ordem(e.fase) <= ordem(fase)) depois = e.linha; });
  }
  const modelo = b.etapas.length ? (b.etapas.find(e => e.linha === depois) || b.etapas[0]).linha : null;

  aba.insertRowAfter(depois);
  const nova = depois + 1;
  if (modelo) {
    const src = aba.getRange(modelo >= nova ? modelo + 1 : modelo, 1, 1, b.largura);
    src.copyTo(aba.getRange(nova, 1, 1, b.largura), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    src.copyTo(aba.getRange(nova, 1, 1, b.largura), SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  }
  const letraIni = letra_(b.cr['inicio'] + 1), letraFim = letra_(b.cr['termino'] + 1);
  const linha = new Array(b.largura).fill('');
  const put = (k, x) => { if (b.col[k] !== undefined) linha[b.col[k]] = x; };
  put('fase', fase);
  put('inicio', '=' + letraIni + linhaResumo);
  put('termino', '=' + letraFim + linhaResumo);
  put('prazo sugerido', d.prazo ? formulaPrazo_(null, aba, linhaResumo, d.prazo) : '');
  put('etapa', String(d.nome).trim());
  put('status', 'Pendente');
  put('responsavel', d.responsavel || '');
  put('documento/comprovacao', d.documento || '');
  aba.getRange(nova, 1, 1, b.largura).setValues([linha]);
  // Colunas com fórmula própria da linha (ex.: situação do prazo): copia da linha modelo, ajustando a linha.
  if (modelo) {
    const m = modelo >= nova ? modelo + 1 : modelo;
    const fm = aba.getRange(m, 1, 1, b.largura).getFormulas()[0];
    const usadas = ['fase', 'inicio', 'termino', 'prazo sugerido', 'etapa', 'status', 'responsavel', 'documento/comprovacao'].map(k => b.col[k]);
    fm.forEach((fx, j) => {
      if (!fx || usadas.indexOf(j) >= 0) return;
      aba.getRange(nova, j + 1).setFormula(reescreverFormula_(fx, aba.getName(), [{ aba: null, de: m, ate: m, para: nova }]));
    });
    ajustarAlerta_(aba, nova, b.col);
  }
  const ultima = Math.max(nova, b.etapas.length ? b.etapas[b.etapas.length - 1].linha + (b.etapas[b.etapas.length - 1].linha >= nova ? 1 : 0) : nova);
  ajustarContagens_(aba, linhaResumo, b.cab, ultima);
  return nova;
}

/**
 * Inclui uma etapa no checklist de uma ou mais turmas.
 * req.alvos: [{ aba, linhaResumo, turma }] (a turma aberta e, se marcado, as outras);
 * req: nome, fase, prazo { ref, dias }, responsavel, documento.
 */
function incluirEtapa(req) {
  return comTrava_(ss => {
    const nome = String(req.nome || '').trim();
    if (!nome) throw new Error('Informe o nome da etapa.');
    if (ORDEM_FASES_.indexOf(String(req.fase || '').toUpperCase()) < 0) throw new Error('Fase inválida.');
    const alvos = (req.alvos || []).slice();
    if (!alvos.length) throw new Error('Nenhuma turma escolhida.');
    // De baixo para cima em cada aba: inserir linhas não desloca as turmas ainda por processar.
    alvos.sort((a, b) => a.aba === b.aba ? b.linhaResumo - a.linhaResumo : a.aba.localeCompare(b.aba));
    const feitas = [];
    alvos.forEach(a => {
      const aba = abaOuErro_(ss, a.aba);
      conferir_(aba.getRange(a.linhaResumo, 1).getValue(), a.turma);
      const linha = inserirEtapa_(aba, a.linhaResumo, req);
      historico_(ss, a.aba, linha, a.turma, nome, 'Etapa incluída', req.fase + (req.depoisDe ? ' · abaixo de "' + req.depoisDe + '"' : '') + ' · prazo ' + JSON.stringify(req.prazo || {}));
      feitas.push(a.turma);
    });
    return { ok: true, turmas: feitas };
  }, req.ano);
}

/** Exclui uma etapa (apaga a linha do bloco; o resumo da turma se ajusta). */
function excluirEtapa(req) {
  return comTrava_(ss => {
    const aba = abaOuErro_(ss, req.aba);
    const cab = cabecalhoDoBloco_(aba, req.linha);
    conferir_(aba.getRange(req.linha, cab.col['etapa'] + 1).getValue(), req.etapa);
    const b = blocoDaTurma_(aba, req.linhaResumo);
    if (b.etapas.length <= 1) throw new Error('A turma precisa ter ao menos uma etapa.');
    const resto = b.etapas.filter(e => e.linha !== Number(req.linha));
    aba.deleteRow(Number(req.linha));
    const ultima = resto[resto.length - 1].linha - (resto[resto.length - 1].linha > req.linha ? 1 : 0);
    ajustarContagens_(aba, req.linhaResumo, b.cab, ultima);
    historico_(ss, req.aba, req.linha, req.turma, req.etapa, 'Etapa excluída', '');
    return { ok: true };
  }, req.ano);
}

/* ================================================================== */
/* Prazos padrão das etapas (só as de antes do início)                 */
/* ================================================================== */

// Dados iniciais da aba "Prazos padrão". Depois de criada, a aba é a fonte:
// edite lá os dias, os nomes alternativos e quais etapas entram em todas as turmas.
const PRAZOS_INICIAIS = [
  // etapa, dias antes do início, em todas as turmas, outros nomes (separados por ;)
  ['Elaborar Plano de Treinamento', 60, 'Sim', ''],
  ['Revisar Plano de Treinamento', 30, 'Sim', ''],
  ['Solicitar relação de docentes', 30, 'Sim', 'Solicitar docentes ao coordenador; Solicitar docente ao coordenador; Solicitar indicação de docentes'],
  ['Solicitar relação de discentes', 30, 'Sim', 'Solitar relação de discentes; Solicitar Lista de Discentes; Solicitar lista de discentes; Solicitar indicação dos discentes; solicitar inidicação de discente'],
  ['Encaminhar Plano de Treinamento', 28, 'Sim', 'Encaminhar Plano de Treinamento P/ APM'],
  ['Confirmar aprovação do Plano de Treinamento', 25, 'Sim', ''],
  ['Elaborar minuta do edital', 24, '', ''],
  ['Revisar elaboração do edital', 22, '', ''],
  ['Elaborar designação docente', 22, 'Sim', 'Elaborar designação docente internos; Elaborar designação docente interna'],
  ['Enviar docentes para publicação', 20, 'Sim', 'Encaminhar designação docente; Encaminhar designação docente p/ assinatura'],
  ['Publicar edital', 20, '', ''],
  ['Elaborar Ordem de Serviço', 20, 'Sim', ''],
  ['Reservar CIPM', 20, '', ''],
  ['Revisar Ordem de Serviço', 18, 'Sim', ''],
  ['Encaminhar Ordem de Serviço', 16, 'Sim', 'Encaminhar O.S para assinatura; Encaminhar Ordem de Serviço para assinatura; Encaminhar Ordem de Serviço p/ assinatura'],
  ['Publicar Ordem de Serviço', 15, 'Sim', 'Publicar Ordem de Serviço / PT/ E aprovação da APM; Publicar Ordem de Serviço e aprovação do PT; Publicar Ordem de Serviço/PT/ e aprovação da APM para diarias; Publicar Ordem de Serviço/PT/ aprovação do PT para diarias; Publicar Ordem de Serviço/PT/ e aprovação PT; Publicar Ordem de Serviço, PT, e Aprovação da APM; Publicar Ordem de Serviço , PT, e Aprovação da APM'],
  ['Acompanhar publicação da designação de docentes externos em BGPM', 12, 'Sim', 'Publicação da designação de docentes externos em BGPM'],
  ['Elaborar designação da CCT', 11, 'Sim', 'Elaborar designação da CCT e enviar para assinatura; Elaborar designação da CCT p/ Publicação'],
  ['Encaminhar designação da CCT', 10, 'Sim', 'Encaminhar designação da CCT p/ assinatura; Encaminhar designação da CCT assinatura; Encaminhar designação da CCT para publicação em BI; Encaminhar designação da CCT e acompanhar Publicação'],
  ['Conferir armamentos e calibres destinados ao treinamento', 10, '', ''],
  ['Conferir previsão, distribuição e saldo de munições', 10, '', ''],
  ['Publicar designação da CCT', 9, 'Sim', ''],
  ['Conferir Conceito B dos discentes', 8, 'Sim', 'Conferir lista de discentes'],
  ['Conferir aprovação no TPB', 7, 'Sim', 'Conferir aprovação no TPB e conceito; Conferir requisitos de dicentes'],
  ['Confirmar seleção e indicação dos discentes pela ARI/AAI', 7, '', ''],
  ['Conferir EPIs, alvos e estande de tiro', 7, '', ''],
  ['Encaminhar Ordem de Serviço e, quando houver diária, a documentação à P1', 7, '', ''],
  ['Conferir impedimentos disciplinares dos discentes', 6, 'Sim', ''],
  ['Conferir relação nominal de discentes', 5, 'Sim', 'Conferir relação nominal de discentes p/ Certificação']
];

// Etapas obrigatórias em todos os treinamentos, com nome e prazo fixos: mesmo que a aba
// "Prazos padrão" já exista, a linha é criada/atualizada e as etapas recebem este nome.
const ETAPAS_OBRIGATORIAS = [
  ['Solicitar relação de docentes', 30, 'Sim', 'Solicitar docentes ao coordenador; Solicitar docente ao coordenador; Solicitar indicação de docentes'],
  ['Enviar docentes para publicação', 20, 'Sim', 'Encaminhar designação docente; Encaminhar designação docente p/ assinatura']
];

/** Garante as linhas de ETAPAS_OBRIGATORIAS na aba (renomeia a linha antiga equivalente ou acrescenta). */
function garantirObrigatorias_(aba) {
  const v = aba.getDataRange().getValues();
  const c = indice_(v[0]);
  const cN = c['etapa'], cD = c['dias antes do inicio'], cT = c['em todas as turmas'], cO = c['outros nomes (separe com ;)'];
  ETAPAS_OBRIGATORIAS.forEach(([nome, dias, todas, outros]) => {
    const alvo = [nome].concat(outros.split(';')).map(x => semAcento_(x.trim()));
    let linha = -1;
    for (let i = 1; i < v.length; i++) {
      const nomes = [texto_(v[i][cN])].concat(texto_(v[i][cO]).split(';')).map(x => semAcento_(x.trim())).filter(Boolean);
      if (nomes.some(n => alvo.indexOf(n) >= 0)) { linha = i; break; }
    }
    const antigos = linha > 0 ? [texto_(v[linha][cN])].concat(texto_(v[linha][cO]).split(';')).map(x => x.trim()) : [];
    const juntos = Array.from(new Set(outros.split(';').map(x => x.trim()).concat(antigos))).filter(x => x && semAcento_(x) !== semAcento_(nome));
    const r = linha > 0 ? linha + 1 : Math.max(2, ultimaLinhaComDados_(v.filter(x => texto_(x[cN]) && !/^so etapas/.test(semAcento_(x[cN])))) + 1);
    if (linha < 0) aba.insertRowBefore(r);
    aba.getRange(r, cN + 1).setValue(nome);
    aba.getRange(r, cD + 1).setValue(dias);
    aba.getRange(r, cT + 1).setValue(todas);
    aba.getRange(r, cO + 1).setValue(juntos.join('; '));
  });
}

/** Lê a aba "Prazos padrão" (cria com os dados iniciais na primeira vez). */
function lerPrazosPadrao_(ss) {
  let aba = ss.getSheetByName(CONFIG.ABA_PRAZOS);
  if (!aba) {
    aba = ss.insertSheet(CONFIG.ABA_PRAZOS);
    const cab = ['Etapa', 'Dias antes do início', 'Em todas as turmas', 'Outros nomes (separe com ;)'];
    aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    aba.getRange(2, 1, PRAZOS_INICIAIS.length, cab.length).setValues(PRAZOS_INICIAIS);
    aba.setFrozenRows(1);
    aba.setColumnWidth(1, 420); aba.setColumnWidth(2, 150); aba.setColumnWidth(3, 150); aba.setColumnWidth(4, 520);
    aba.getRange(PRAZOS_INICIAIS.length + 3, 1).setValue('Só etapas de ANTES do início têm prazo. Etapas de durante e depois do curso ficam sem prazo. ' +
      '"Em todas as turmas" = Sim: a etapa é incluída nas turmas que ainda não começaram e não a têm. Depois de editar, use o menu 📊 Painel › Aplicar prazos padrão.');
  }
  garantirObrigatorias_(aba);
  const v = aba.getDataRange().getValues();
  const c = indice_(v[0]);
  const obrig = ETAPAS_OBRIGATORIAS.map(x => semAcento_(x[0]));
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const nome = texto_(v[i][c['etapa']]);
    const dias = numero_(v[i][c['dias antes do inicio']]);
    if (!nome || dias == null) continue;
    out.push({
      nome: nome, dias: Math.abs(Math.round(dias)),
      todas: /^s/i.test(texto_(v[i][c['em todas as turmas']])),
      renomear: obrig.indexOf(semAcento_(nome)) >= 0, // obrigatórias: as etapas passam a ter este nome
      nomes: [nome].concat(texto_(v[i][c['outros nomes (separe com ;)']]).split(';').map(x => x.trim()).filter(Boolean))
    });
  }
  return out;
}

/**
 * Coluna Alerta: com o prazo vazio a fórmula original marcaria "VENCIDO".
 * IF(D12<TODAY(),...) vira IF(D12="","",IF(D12<TODAY(),...)).
 */
function alertaComPrazoVazio_(f) {
  if (!f || /=\s*""\s*,/.test(f)) return f;
  const m = f.match(/IF\((\$?[A-Z]{1,3}\$?\d+)\s*<\s*TODAY\(\)/i);
  if (!m) return f;
  // fim do IF encontrado (parênteses fora de aspas)
  let prof = 0, fim = -1, aspas = false;
  for (let i = m.index + 2; i < f.length; i++) {
    const ch = f[i];
    if (ch === '"') aspas = !aspas;
    if (aspas) continue;
    if (ch === '(') prof++;
    else if (ch === ')' && --prof === 0) { fim = i; break; }
  }
  if (fim < 0) return f;
  return f.slice(0, m.index) + 'IF(' + m[1] + '="","",' + f.slice(m.index, fim + 1) + ')' + f.slice(fim + 1);
}

function ajustarAlerta_(aba, linha, col) {
  if (col['alerta'] === undefined) return;
  const cel = aba.getRange(linha, col['alerta'] + 1);
  const f = cel.getFormula(), novo = alertaComPrazoVazio_(f);
  if (novo !== f) cel.setFormula(novo);
}

/**
 * Aplica a aba "Prazos padrão":
 *  - etapas de ANTES com nome (ou outro nome) da tabela: prazo = início − dias;
 *  - etapas de DURANTE e DEPOIS: ficam sem prazo;
 *  - etapas marcadas "Em todas as turmas" que faltam: incluídas nas turmas que
 *    ainda não começaram, na posição que segue a ordem dos prazos.
 * Etapas de antes que não estão na tabela ficam como estão.
 * Com aplicar=false só lista o que mudaria.
 */
function aplicarPrazosPadrao(aplicar, ano) {
  const ss = ano && typeof ano === 'object' ? ano : planilha_(ano);
  const tabela = lerPrazosPadrao_(ss);
  const porNome = {};
  tabela.forEach(r => r.nomes.forEach(n => { if (!porNome[semAcento_(n)]) porNome[semAcento_(n)] = r; }));
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const r = { prazos: 0, semPrazo: 0, incluidas: 0, renomeadas: 0, foraDaTabela: {}, exemplos: [], turmas: 0 };

  const run = () => lerAbasOperacionais_(ss, []).forEach(op => {
    const aba = ss.getSheetByName(op.aba);
    const f = aba.getDataRange().getFormulas(), v = aba.getDataRange().getValues();
    // de baixo para cima: incluir linhas não desloca as turmas ainda por processar
    op.turmas.slice().sort((a, b) => b.linha - a.linha).forEach(t => {
      if (!t.etapas.length) return;
      r.turmas++;
      const b = blocoDaTurma_(aba, t.linha);
      const cP = b.col['prazo sugerido'], letraIni = letra_(b.cr['inicio'] + 1);
      if (cP === undefined) return;
      t.etapas.forEach(e => {
        const atual = f[e.linha - 1][cP] || texto_(v[e.linha - 1][cP]);
        if (e.fase === 'ANTES') {
          const p = porNome[semAcento_(e.etapa)];
          if (!p) { r.foraDaTabela[e.etapa] = 1; return; }
          const nova = '=' + letraIni + t.linha + (p.dias ? '-' + p.dias : '');
          if (p.renomear && e.etapa !== p.nome && b.col['etapa'] !== undefined) {
            r.renomeadas++;
            if (r.exemplos.length < 12) r.exemplos.push(t.turma + ': "' + e.etapa + '" → "' + p.nome + '"');
            if (aplicar) aba.getRange(e.linha, b.col['etapa'] + 1).setValue(p.nome);
          }
          if (atual === nova) return;
          r.prazos++;
          if (r.exemplos.length < 12) r.exemplos.push(t.turma + ': ' + e.etapa + ' → ' + p.dias + ' d antes');
          if (aplicar) { aba.getRange(e.linha, cP + 1).setFormula(nova); ajustarAlerta_(aba, e.linha, b.col); }
        } else if (atual) {
          r.semPrazo++;
          if (aplicar) { aba.getRange(e.linha, cP + 1).setValue(''); ajustarAlerta_(aba, e.linha, b.col); }
        }
      });
      // etapas de todas as turmas que faltam (só turmas que ainda não começaram)
      const ini = data_(v[t.linha - 1][b.cr['inicio']]);
      if (!ini || ini < hoje) return;
      const tem = n => t.etapas.some(e => porNome[semAcento_(e.etapa)] === n);
      tabela.filter(p => p.todas && !tem(p)).forEach(p => {
        r.incluidas++;
        if (r.exemplos.length < 12) r.exemplos.push(t.turma + ': incluir "' + p.nome + '" (' + p.dias + ' d antes)');
        if (!aplicar) return;
        // abaixo da última etapa de antes com prazo maior ou igual (ou no início)
        const bl = blocoDaTurma_(aba, t.linha);
        const fx = aba.getRange(1, cP + 1, aba.getLastRow(), 1).getFormulas();
        let depoisDe = '';
        bl.etapas.forEach(e => {
          if (e.fase !== 'ANTES') return;
          const q = porNome[semAcento_(e.nome)];
          const rg = regraPrazo_(fx[e.linha - 1][0], { ini: letraIni, fim: letra_(b.cr['termino'] + 1) });
          const d = q ? q.dias : rg && rg.ref === 'inicio' ? -rg.dias : null;
          if (d != null && d >= p.dias) depoisDe = e.nome;
        });
        inserirEtapa_(aba, t.linha, { nome: p.nome, fase: 'ANTES', depoisDe: depoisDe, prazo: { ref: 'inicio', dias: -p.dias } });
      });
    });
  });

  if (aplicar) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      run();
      historico_(ss, CONFIG.ABA_PRAZOS, '', '', '', 'Prazos padrão aplicados',
        r.prazos + ' prazo(s) ajustados · ' + r.renomeadas + ' renomeada(s) · ' + r.semPrazo + ' etapa(s) de durante/depois sem prazo · ' + r.incluidas + ' etapa(s) incluídas');
      SpreadsheetApp.flush();
      limparCache();
    } finally {
      lock.releaseLock();
    }
  } else run();
  r.foraDaTabela = Object.keys(r.foraDaTabela).sort();
  return r;
}

function aplicarPrazosPadraoUi() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = aplicarPrazosPadrao(false, ss);
  const ok = ui.alert('Aplicar prazos padrão',
    'Pela aba "' + CONFIG.ABA_PRAZOS + '" (' + r.turmas + ' turmas):\n\n' +
    '• ' + r.prazos + ' prazo(s) de etapas de antes serão ajustados\n' +
    '• ' + r.semPrazo + ' etapa(s) de durante/depois ficarão sem prazo\n' +
    '• ' + r.incluidas + ' etapa(s) serão incluídas em turmas que ainda não começaram\n' +
    '• ' + r.renomeadas + ' etapa(s) passam a ter o nome padrão (' + ETAPAS_OBRIGATORIAS.map(x => x[0]).join(', ') + ')\n\n' +
    (r.exemplos.length ? 'Exemplos:\n' + r.exemplos.join('\n') + '\n\n' : '') +
    (r.foraDaTabela.length ? 'Etapas de antes que não estão na tabela (ficam como estão):\n' + r.foraDaTabela.join('\n') + '\n\n' : '') +
    'Aplicar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  aplicarPrazosPadrao(true, ss);
  ui.alert('Aplicar prazos padrão', '✓ Pronto. Atualize o painel.', ui.ButtonSet.OK);
}

/* ================================================================== */
/* Resolução (cursos aprovados no SiGE)                                */
/* ================================================================== */

// Estágio de Pilotagem Policial: Condução Defensiva, Condução 4x4 e
// Deslocamento de Comboio são executados juntos, numa mesma turma.
const GRUPO_EPP = 'Estágio de Pilotagem Policial (EPP)';

// Dados iniciais da aba "Resolução" (copiados do SiGE). Depois de criada,
// a aba é a fonte: edite lá para incluir anos ou corrigir números.
// Versão dos dados abaixo: quando muda, a aba "Resolução" que já existe é atualizada
// uma vez pelo ID do SiGE (turmas, alunos, status) e os IDs que faltam são incluídos.
const RESOLUCAO_VERSAO = 5;
// Turmas previstas na Resolução que foram canceladas (ano|ID SiGE → quantidade).
// 2026: ETR 2 de 4; Guardas 1 de 1; EPP (Defensiva, 4x4 e Comboio) 1 de 4; CPP 2 de 2; PP 2 de 4.
const RESOLUCAO_CANCELADAS = { '2026|9634': 2, '2026|9391': 1, '2026|9623': 1, '2026|9624': 1, '2026|9786': 1, '2026|9651': 2, '2026|9625': 2 };
// Lançamentos que não são do ano (ex.: ETR de 2023 e 2024 ainda em fechamento no SiGE): saem da aba.
const RESOLUCAO_REMOVER = [[2026, 3791], [2026, 5729]];
const RESOLUCAO_INICIAL = [
  // ano, ID SiGE, curso, grupo no painel, unidade, turmas, alunos, status, fora da Resolução
  [2026, 9388, 'Curso de Identificação Veicular e Documental', '', 'BPMRv', 4, 160, 'Pendente de conclusão', ''],
  [2026, 9391, 'Curso de Policiamento de Guardas', '', 'BPGd', 1, 30, 'Cancelado', ''],
  [2026, 9597, 'Curso de Radiopatrulhamento Tático Rodoviário', '', 'BPMRv', 1, 38, 'Pendente de conclusão', ''],
  [2026, 9614, 'Curso de Capacitação do Grupo Especial de Policiamento Ambiental - GEPAM', '', 'BPM MAmb', 1, 40, 'Pendente de conclusão', ''],
  [2026, 9623, 'Estágio de Condução Defensiva de Viaturas', GRUPO_EPP, 'BPMRv', 4, 71, 'Concluído', ''],
  [2026, 9624, 'Estágio de Condução 4x4', GRUPO_EPP, 'BPMRv', 4, 75, 'Concluído', ''],
  [2026, 9625, 'Curso de Fiscalização de Transporte Terrestre de Produtos Perigosos e Atendimento a Sinistros (PP)', '', 'BPMRv', 4, 146, 'Concluído', ''],
  [2026, 9634, 'Estágio Tático Rodoviário', '', 'BPMRv', 4, 152, 'Pendente de conclusão', ''],
  [2026, 9639, 'Curso de Policiamento de Meio Ambiente', '', 'BPM MAmb', 1, 50, 'Em curso', ''],
  [2026, 9640, 'Curso de Capacitação de Mediadores do Programa de Educação Ambiental - PROGEA', '', 'BPM MAmb', 1, 37, 'Pendente de conclusão', ''],
  [2026, 9646, 'Curso de Policiamento Rodoviário', '', 'BPMRv', 2, 88, 'Em curso', ''],
  [2026, 9651, 'Curso de Pilotagem Policial', '', 'BPMRv', 2, 48, 'Pendente de conclusão', ''],
  [2026, 9654, 'Credenciamento ao Uso Operacional de Armas Portáteis de Alta Energia', '', 'BPMRv', 2, 53, 'Pendente de conclusão', ''],
  [2026, 9786, 'Estágio de Deslocamento de Comboio', GRUPO_EPP, 'BPMRv', 4, 67, 'Concluído', ''],
  [2026, 11731, 'Curso de Credenciamento para o Serviço de Policiamento Velado', '', 'BPMRv', 1, 40, 'Concluído', 'Sim'],
  [2027, 11850, 'Curso de Policiamento Rodoviário', '', 'BPMRv', 1, 40, 'Aguardando análise da APM', ''],
  [2027, 11851, 'Estágio Tático Rodoviário', '', 'BPMRv', 2, 60, 'Aguardando análise da APM', ''],
  [2027, 11852, 'Estágio de Condução Defensiva de Viaturas', GRUPO_EPP, 'BPMRv', 2, 40, 'Aguardando análise da APM', ''],
  [2027, 11853, 'Estágio de Deslocamento de Comboio', GRUPO_EPP, 'BPMRv', 2, 32, 'Aguardando análise da APM', ''],
  [2027, 11854, 'Estágio de Condução 4x4', GRUPO_EPP, 'BPMRv', 2, 42, 'Aguardando análise da APM', ''],
  [2027, 11855, 'Credenciamento ao Uso Operacional de Armas Portáteis de Alta Energia', '', 'BPMRv', 2, 80, 'Aguardando análise da APM', ''],
  [2027, 11856, 'Curso de Credenciamento para o Serviço de Policiamento Velado', '', 'BPMRv', 1, 30, 'Aguardando análise da APM', ''],
  [2027, 11857, 'Curso de Capacitação do Grupo Especial de Policiamento Ambiental - GEPAM', '', 'BPM MAmb', 1, 40, 'Aguardando análise da APM', ''],
  [2027, 11867, 'Curso de Identificação Veicular e Documental', '', 'BPMRv', 4, 120, 'Aguardando análise da APM', ''],
  [2027, 11869, 'Curso de Radiopatrulhamento Tático Rodoviário', '', 'BPMRv', 1, 40, 'Aguardando análise da APM', ''],
  [2027, 11870, 'Curso de Pilotagem Policial', '', 'BPMRv', 1, 24, 'Aguardando análise da APM', ''],
  [2027, 11871, 'Curso de Fiscalização de Transporte Terrestre de Produtos Perigosos e Atendimento a Sinistros (PP)', '', 'BPMRv', 1, 30, 'Aguardando análise da APM', ''],
  [2027, 11872, 'Curso de Policiamento de Meio Ambiente', '', 'BPM MAmb', 1, 40, 'Aguardando análise da APM', ''],
  [2027, 11873, 'Curso de Capacitação de Mediadores do Programa de Educação Ambiental - PROGEA', '', 'BPM MAmb', 1, 30, 'Aguardando análise da APM', '']
];

/** Lê a aba "Resolução" (cria com os dados iniciais na primeira vez). */
function lerResolucao_(ss) {
  let aba = ss.getSheetByName(CONFIG.ABA_RESOLUCAO);
  if (!aba) {
    aba = ss.insertSheet(CONFIG.ABA_RESOLUCAO);
    const cab = ['Ano', 'ID SiGE', 'Curso', 'Grupo no painel', 'Unidade', 'Turmas', 'Alunos', 'Status', 'Fora da Resolução', 'Turmas canceladas'];
    aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    aba.getRange(2, 1, RESOLUCAO_INICIAL.length, cab.length).setValues(RESOLUCAO_INICIAL.map(r => r.concat([RESOLUCAO_CANCELADAS[r[0] + '|' + r[1]] || ''])));
    aba.setFrozenRows(1);
    aba.setColumnWidth(3, 520); aba.setColumnWidth(4, 260); aba.setColumnWidth(8, 200);
    marcarVersaoResolucao_(ss);
  } else {
    sincronizarResolucao_(ss, aba);
  }
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['ano', 'curso', 'turmas'], 5);
  if (h < 0) return [];
  const c = indice_(v[h]);
  const out = [];
  for (let i = h + 1; i < v.length; i++) {
    const curso = nomeCurso_(v[i][c['curso']]);
    const ano = numero_(v[i][c['ano']]);
    if (!curso || !ano) continue;
    out.push({
      ano: ano,
      id: texto_(v[i][c['id sige']]).replace(/\.0$/, ''),
      curso: curso,
      grupo: nomeCurso_(v[i][c['grupo no painel']]) || curso,
      unidade: texto_(v[i][c['unidade']]).replace(/\/CPE$/i, ''),
      turmas: numero_(v[i][c['turmas']]) || 0,
      alunos: numero_(v[i][c['alunos']]) || 0,
      status: texto_(v[i][c['status']]),
      fora: /^s/i.test(texto_(v[i][c['fora da resolucao']])),
      canceladas: numero_(v[i][c['turmas canceladas']]) || 0
    });
  }
  return out;
}

function chaveVersaoResolucao_(ss) { return 'RESOLUCAO_VERSAO_' + ss.getId(); }
function marcarVersaoResolucao_(ss) { PropertiesService.getScriptProperties().setProperty(chaveVersaoResolucao_(ss), String(RESOLUCAO_VERSAO)); }

/**
 * Atualiza uma vez a aba "Resolução" que já existe com os dados de RESOLUCAO_INICIAL
 * (quando RESOLUCAO_VERSAO aumenta): pelo ID do SiGE, ajusta turmas, alunos, status e
 * "fora da Resolução"; IDs que faltam são incluídos. O "Grupo no painel" digitado é mantido.
 */
function sincronizarResolucao_(ss, aba) {
  const props = PropertiesService.getScriptProperties();
  if (Number(props.getProperty(chaveVersaoResolucao_(ss)) || 1) >= RESOLUCAO_VERSAO) return;
  let v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['ano', 'curso', 'turmas'], 5);
  if (h < 0) return;
  let c = indice_(v[h]);
  ['Fora da Resolução', 'Turmas canceladas'].forEach(rotulo => {
    if (c[semAcento_(rotulo)] !== undefined) return;
    const col = larguraCabecalho_(v[h]) + 1;
    aba.getRange(h + 1, col).setValue(rotulo).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    v = aba.getDataRange().getValues(); c = indice_(v[h]);
  });
  const porId = {};
  for (let i = h + 1; i < v.length; i++) {
    const id = texto_(v[i][c['id sige']]).replace(/\.0$/, '');
    if (id) porId[numero_(v[i][c['ano']]) + '|' + id] = i + 1;
  }
  let mudou = 0, novos = 0, removidos = 0;
  RESOLUCAO_REMOVER.map(([ano, id]) => porId[ano + '|' + id]).filter(Boolean).sort((a, b) => b - a).forEach(linha => {
    aba.deleteRow(linha); removidos++;
  });
  if (removidos) {
    v = aba.getDataRange().getValues();
    Object.keys(porId).forEach(k => { delete porId[k]; });
    for (let i = h + 1; i < v.length; i++) {
      const id = texto_(v[i][c['id sige']]).replace(/\.0$/, '');
      if (id) porId[numero_(v[i][c['ano']]) + '|' + id] = i + 1;
    }
  }
  RESOLUCAO_INICIAL.forEach(r => {
    const linha = porId[r[0] + '|' + r[1]];
    if (linha) {
      [['turmas', r[5]], ['alunos', r[6]], ['status', r[7]], ['fora da resolucao', r[8]], ['turmas canceladas', RESOLUCAO_CANCELADAS[r[0] + '|' + r[1]] || '']].forEach(([k, val]) => {
        const cel = aba.getRange(linha, c[k] + 1);
        if (texto_(cel.getValue()) !== texto_(val)) { cel.setValue(val); mudou++; }
      });
    } else {
      const nova = new Array(Math.max(aba.getLastColumn(), 9)).fill('');
      [['ano', 0], ['id sige', 1], ['curso', 2], ['grupo no painel', 3], ['unidade', 4], ['turmas', 5], ['alunos', 6], ['status', 7], ['fora da resolucao', 8]]
        .forEach(([k, j]) => { if (c[k] !== undefined) nova[c[k]] = r[j]; });
      if (c['turmas canceladas'] !== undefined) nova[c['turmas canceladas']] = RESOLUCAO_CANCELADAS[r[0] + '|' + r[1]] || '';
      aba.appendRow(nova); novos++;
    }
  });
  marcarVersaoResolucao_(ss);
  if (mudou || novos || removidos) historico_(ss, CONFIG.ABA_RESOLUCAO, '', '', '', 'Resolução atualizada (SiGE)', mudou + ' valor(es) ajustados · ' + novos + ' curso(s) incluídos · ' + removidos + ' lançamento(s) de outros anos removidos');
}

/** Nome do curso sem o ano da matriz curricular ("... 2022 atualizada" → "..."). */
function nomeCurso_(s) {
  return texto_(s).replace(/^[-–\s]+/, '').replace(/\s+\b(19|20)\d{2}\b.*$/, '').replace(/\s+atualizad[oa]s?\s*$/i, '').trim();
}

/** Curso (grupo da Resolução) sugerido pelo nome/curso da turma, quando a coluna "Curso (SiGE)" está vazia. */
function grupoPadrao_(txt) {
  const t = semAcento_(txt);
  const regras = [
    [/\bivd\b|identificacao veicular/, 'Curso de Identificação Veicular e Documental'],
    [/crtr|radiopatrulhamento/, 'Curso de Radiopatrulhamento Tático Rodoviário'],
    [/ceptr|policiamento rodoviario/, 'Curso de Policiamento Rodoviário'],
    [/estagio tatico|\betr\b/, 'Estágio Tático Rodoviário'],
    [/estagio de pilotagem|\bepp\b|conducao|comboio|4x4/, GRUPO_EPP],
    [/pilotagem|\bcpp\b/, 'Curso de Pilotagem Policial'],
    [/produtos perigosos|\bpp\b/, 'Curso de Fiscalização de Transporte Terrestre de Produtos Perigosos e Atendimento a Sinistros (PP)'],
    [/alta energia|armas portateis/, 'Credenciamento ao Uso Operacional de Armas Portáteis de Alta Energia'],
    [/velado/, 'Curso de Credenciamento para o Serviço de Policiamento Velado'],
    [/gepam/, 'Curso de Capacitação do Grupo Especial de Policiamento Ambiental - GEPAM'],
    [/progea|educacao ambiental/, 'Curso de Capacitação de Mediadores do Programa de Educação Ambiental - PROGEA'],
    [/meio ambiente|ambiental/, 'Curso de Policiamento de Meio Ambiente'],
    [/guarda/, 'Curso de Policiamento de Guardas']
  ];
  for (const [re, nome] of regras) if (re.test(t)) return nome;
  return '';
}

/** Cidade sugerida: o que vem depois do " - " no nome da turma, ou o local (se não for unidade). */
function cidadePadrao_(turma, local) {
  const naoCidade = /turma|\bbpm|\bcpe\b|bpgd|ambiente|interior|semad|convenio|\bcia\b|^\s*$/i;
  const partes = String(turma).split(/\s[-–]\s/);
  const cand = [partes.length > 1 ? partes[partes.length - 1] : '', local];
  for (const c of cand) if (c && !naoCidade.test(semAcento_(c))) return c.trim();
  return '';
}

/**
 * Preenche, no Cadastro de Turmas, as colunas "Curso (SiGE)" e "Cidade"
 * que estiverem vazias com a sugestão do painel (nome oficial do curso,
 * sem o ano da matriz curricular). Não altera o que já foi preenchido.
 */
function preencherCursos(aplicar, ano) {
  const ss = ano && typeof ano === 'object' ? ano : planilha_(ano); // menu: a planilha aberta
  const cad = cadastro_(ss);
  const v = cad.aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['id', 'curso', 'turma'], 6);
  const c = cad.col, out = [];
  for (let i = h + 1; i < v.length; i++) {
    const turma = texto_(v[i][c['turma']]);
    if (!turma) continue;
    const curso = c['curso (sige)'] !== undefined ? texto_(v[i][c['curso (sige)']]) : '';
    const cidade = c['cidade'] !== undefined ? texto_(v[i][c['cidade']]) : '';
    const sCurso = curso ? '' : grupoPadrao_([v[i][c['curso']], turma].join(' '));
    const sCidade = cidade ? '' : cidadePadrao_(turma, texto_(v[i][c['local/unidade']]));
    if (sCurso || sCidade) out.push({ linha: i + 1, turma: turma, curso: sCurso, cidade: sCidade });
  }
  if (aplicar && out.length) {
    const colC = colunaCadastro_(cad, 'curso (sige)', 'Curso (SiGE)'), colD = colunaCadastro_(cad, 'cidade', 'Cidade');
    out.forEach(x => {
      if (x.curso) cad.aba.getRange(x.linha, colC + 1).setValue(x.curso);
      if (x.cidade) cad.aba.getRange(x.linha, colD + 1).setValue(x.cidade);
    });
    historico_(ss, CONFIG.ABA_CADASTRO, '', '', '', 'Curso (SiGE) e cidade preenchidos', out.length + ' turma(s)');
    SpreadsheetApp.flush();
    limparCache();
  }
  return out.map(x => x.turma + ' → ' + [x.curso, x.cidade].filter(Boolean).join(' · '));
}

function preencherCursosUi() {
  const ui = SpreadsheetApp.getUi();
  const lista = preencherCursos(false, SpreadsheetApp.getActiveSpreadsheet());
  if (!lista.length) return ui.alert('Curso (SiGE) e cidade', 'Todas as turmas já estão preenchidas.', ui.ButtonSet.OK);
  const ok = ui.alert('Curso (SiGE) e cidade', lista.length + ' turma(s) receberão a sugestão (as vazias; o resto fica como está):\n\n' + lista.join('\n') + '\n\nAplicar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  preencherCursos(true, SpreadsheetApp.getActiveSpreadsheet());
  ui.alert('Curso (SiGE) e cidade', '✓ Preenchido. Confira as colunas no fim do Cadastro de Turmas e atualize o painel.', ui.ButtonSet.OK);
}

/* ================================================================== */
/* Logística dos cursos (material por aluno e por turma)               */
/* ================================================================== */

// Dados iniciais da aba "Logística" (materiais do SiGE). Depois de criada, a aba é a fonte.
const LOGISTICA_INICIAL = [
  // curso (nome no SiGE), item, qtd por aluno, qtd por turma, valor unitário
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'MUNIÇÃO CALIBRE 7,62X51MM COMUM NATO', 15, 0, 6.04],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'MUNIÇÃO AM 403 P/SR', 1, 0, 28.20],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'MUNIÇÃO AM 403/P', 1, 0, 13.00],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'GRANADA GL 300T', 0, 5, 374.34],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'GRANADA EXPLOSIVA LACRIMOGÊNEA GL 305', 0, 4, 451.37],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'ESPARGIDOR - GPIM SUPER B (450g)', 0, 40, 333.00],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'MUNIÇÃO CALIBRE .40 RECARREGADA', 40, 0, 2.81],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'MUNIÇÃO CALIBRE 5.56', 15, 0, 5.84],
  ['Curso de Radiopatrulhamento Tático Rodoviário', 'GRANADA INDOOR - GB 707', 0, 4, 420.79],
  ['Estágio Tático Rodoviário', 'MUNIÇÃO AM 403 P/SR', 3, 0, 28.20],
  ['Estágio Tático Rodoviário', 'Espargidor de Pimenta - GL-108 ADVANTAGE MAX (450g)', 0, 5, 404.80],
  ['Estágio Tático Rodoviário', 'GRANADA GL 300T', 0, 5, 374.34],
  ['Estágio Tático Rodoviário', 'MUNIÇÃO AM 403/P', 3, 0, 13.00],
  ['Credenciamento ao Uso Operacional de Armas Portáteis de Alta Energia', 'MUNIÇÃO CALIBRE 5.56', 21, 0, 5.84]
];
const LOGISTICA_SITUACOES = ['Pendente', 'Solicitado', 'Recebido', 'Não se aplica'];

/** Lê a aba "Logística" (cria com os dados iniciais na primeira vez) e a situação de cada turma. */
function lerLogistica_(ss) {
  let aba = ss.getSheetByName(CONFIG.ABA_LOGISTICA);
  if (!aba) {
    aba = ss.insertSheet(CONFIG.ABA_LOGISTICA);
    const cab = ['Curso (SiGE)', 'Item', 'Qtd por aluno', 'Qtd por turma', 'Valor unitário'];
    aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    aba.getRange(2, 1, LOGISTICA_INICIAL.length, cab.length).setValues(LOGISTICA_INICIAL);
    aba.getRange(2, 5, LOGISTICA_INICIAL.length, 1).setNumberFormat('"R$" #,##0.00');
    aba.setFrozenRows(1);
    aba.setColumnWidth(1, 420); aba.setColumnWidth(2, 380);
  }
  const v = aba.getDataRange().getValues();
  const h = acharCabecalho_(v, ['item'], 5);
  const itens = [];
  if (h >= 0) {
    const c = indice_(v[h]);
    const kc = Object.keys(c).find(k => /^curso/.test(k)), kv = Object.keys(c).find(k => /^valor/.test(k));
    const ka = Object.keys(c).find(k => /por aluno/.test(k)), kt = Object.keys(c).find(k => /por turma/.test(k));
    for (let i = h + 1; i < v.length; i++) {
      const curso = nomeCurso_(v[i][c[kc]]), item = texto_(v[i][c['item']]);
      if (!curso || !item) continue;
      itens.push({ curso: curso, item: item, aluno: numero_(v[i][c[ka]]) || 0, turma: numero_(v[i][c[kt]]) || 0, valor: numero_(v[i][c[kv]]) || 0 });
    }
  }
  const status = {};
  const st = ss.getSheetByName(CONFIG.ABA_LOG_TURMAS);
  if (st && st.getLastRow() > 1) {
    st.getRange(2, 1, st.getLastRow() - 1, 4).getValues().forEach(r => {
      const t = texto_(r[0]);
      if (t) status[chave_(t)] = { situacao: texto_(r[1]) || 'Pendente', obs: texto_(r[2]), em: texto_(r[3]) };
    });
  }
  return { itens: itens, status: status, situacoes: LOGISTICA_SITUACOES };
}

/** Grava a situação da logística de uma turma (aba "Logística turmas": Turma | Situação | Observações | Atualizado em). */
function salvarLogisticaTurma(req) {
  return comTrava_(ss => {
    if (LOGISTICA_SITUACOES.indexOf(req.situacao) < 0) throw new Error('Situação inválida: ' + req.situacao);
    let aba = ss.getSheetByName(CONFIG.ABA_LOG_TURMAS);
    if (!aba) {
      aba = ss.insertSheet(CONFIG.ABA_LOG_TURMAS);
      aba.getRange(1, 1, 1, 4).setValues([['Turma', 'Situação', 'Observações', 'Atualizado em']]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
      aba.setFrozenRows(1); aba.setColumnWidth(1, 360); aba.setColumnWidth(3, 360);
    }
    const n = aba.getLastRow();
    const nomes = n > 1 ? aba.getRange(2, 1, n - 1, 1).getValues().map(r => chave_(texto_(r[0]))) : [];
    let linha = nomes.indexOf(chave_(req.turma)) + 2;
    const antes = linha > 1 ? texto_(aba.getRange(linha, 2).getValue()) : '';
    if (linha < 2) linha = n + 1;
    aba.getRange(linha, 1, 1, 4).setValues([[req.turma, req.situacao, String(req.obs || '').trim(), new Date()]]);
    historico_(ss, CONFIG.ABA_LOG_TURMAS, linha, req.turma, '', 'Logística', (antes || '—') + ' → ' + req.situacao);
    return { ok: true };
  }, req.ano);
}

/* ================================================================== */
/* Feriados, pontos facultativos, operações e eventos                  */
/* ================================================================== */

// Dados iniciais da aba "Feriados e eventos". Depois de criada, a aba é a fonte (edite lá; ex.: quando sair a portaria).
// início, término, tipo, descrição, cidade (municipal) ou abrangência, observação
const FERIADOS_INICIAIS = [
  ['2026-10-04', '2026-10-04', 'Eleição', 'Eleições gerais — 1º turno', 'Brasil', ''],
  ['2026-10-25', '2026-10-25', 'Eleição', 'Eleições gerais — 2º turno', 'Brasil', ''],
  ['2026-11-02', '2026-11-02', 'Feriado nacional', 'Finados', 'Brasil', ''],
  ['2026-11-15', '2026-11-15', 'Feriado nacional', 'Proclamação da República', 'Brasil', ''],
  ['2026-11-20', '2026-11-20', 'Feriado nacional', 'Consciência Negra', 'Brasil', ''],
  ['2026-12-08', '2026-12-08', 'Feriado municipal', 'Imaculada Conceição', 'Belo Horizonte', ''],
  ['2026-12-24', '2026-12-24', 'Ponto facultativo', 'Véspera de Natal (à tarde)', 'Brasil', ''],
  ['2026-12-25', '2026-12-25', 'Feriado nacional', 'Natal', 'Brasil', ''],
  ['2026-12-31', '2026-12-31', 'Ponto facultativo', 'Véspera de Ano-Novo (à tarde)', 'Brasil', ''],
  ['2026-12-23', '2027-01-02', 'Operação/Evento', 'Operações Natal e Ano-Novo (PMMG/BPMRv)', 'Minas Gerais', 'Efetivo empenhado nas rodovias'],
  ['2027-01-01', '2027-01-01', 'Feriado nacional', 'Confraternização Universal', 'Brasil', ''],
  ['2027-02-05', '2027-02-10', 'Operação/Evento', 'Operação Carnaval (PMMG/BPMRv)', 'Minas Gerais', 'Efetivo empenhado nas rodovias'],
  ['2027-02-08', '2027-02-09', 'Ponto facultativo', 'Carnaval', 'Brasil', 'Portaria 2027 a confirmar'],
  ['2027-02-10', '2027-02-10', 'Ponto facultativo', 'Quarta-feira de Cinzas (até 14h)', 'Brasil', 'Portaria 2027 a confirmar'],
  ['2027-03-25', '2027-03-28', 'Operação/Evento', 'Operação Semana Santa (PMMG/BPMRv)', 'Minas Gerais', 'Efetivo empenhado nas rodovias'],
  ['2027-03-26', '2027-03-26', 'Feriado nacional', 'Paixão de Cristo', 'Brasil', 'Páscoa em 28/03'],
  ['2027-04-21', '2027-04-21', 'Feriado nacional', 'Tiradentes', 'Brasil', ''],
  ['2027-05-01', '2027-05-01', 'Feriado nacional', 'Dia do Trabalho', 'Brasil', ''],
  ['2027-05-27', '2027-05-27', 'Ponto facultativo', 'Corpus Christi', 'Brasil', 'Feriado municipal em Belo Horizonte'],
  ['2027-05-27', '2027-05-27', 'Feriado municipal', 'Corpus Christi', 'Belo Horizonte', ''],
  ['2027-06-26', '2027-06-26', 'Operação/Evento', 'Copa Feminina no Mineirão — Espanha x Austrália (Grupo C), 15h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-06-28', '2027-06-28', 'Operação/Evento', 'Copa Feminina no Mineirão — Japão x México (Grupo G), 18h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-06-30', '2027-06-30', 'Operação/Evento', 'Copa Feminina no Mineirão — Inglaterra x Colômbia (Grupo B), 18h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-07-02', '2027-07-02', 'Operação/Evento', 'Copa Feminina no Mineirão — Jamaica x Islândia (Grupo F), 13h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-07-05', '2027-07-05', 'Operação/Evento', 'Copa Feminina no Mineirão — Argentina x Espanha (Grupo C), 19h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-07-07', '2027-07-07', 'Operação/Evento', 'Copa Feminina no Mineirão — Noruega x Alemanha (Grupo E), 14h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-07-11', '2027-07-11', 'Operação/Evento', 'Copa Feminina no Mineirão — Oitavas: 1º Grupo B x 2º Grupo A, 13h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-07-16', '2027-07-16', 'Operação/Evento', 'Copa Feminina no Mineirão — Quartas de final, 20h', 'Belo Horizonte', 'Tabela FIFA (11/12/2026) · atenção ao efetivo'],
  ['2027-08-15', '2027-08-15', 'Feriado municipal', 'Assunção de Nossa Senhora', 'Belo Horizonte', ''],
  ['2027-09-06', '2027-09-06', 'Ponto facultativo', 'Emenda da Independência (provável)', 'Brasil', 'Portaria 2027 a confirmar'],
  ['2027-09-07', '2027-09-07', 'Feriado nacional', 'Independência do Brasil', 'Brasil', ''],
  ['2027-10-11', '2027-10-11', 'Ponto facultativo', 'Emenda de N. Sra. Aparecida (provável)', 'Brasil', 'Portaria 2027 a confirmar'],
  ['2027-10-12', '2027-10-12', 'Feriado nacional', 'Nossa Senhora Aparecida', 'Brasil', ''],
  ['2027-10-28', '2027-10-28', 'Ponto facultativo', 'Dia do Servidor Público', 'Brasil', ''],
  ['2027-11-02', '2027-11-02', 'Feriado nacional', 'Finados', 'Brasil', ''],
  ['2027-11-15', '2027-11-15', 'Feriado nacional', 'Proclamação da República', 'Brasil', ''],
  ['2027-11-20', '2027-11-20', 'Feriado nacional', 'Consciência Negra', 'Brasil', ''],
  ['2027-12-08', '2027-12-08', 'Feriado municipal', 'Imaculada Conceição', 'Belo Horizonte', ''],
  ['2027-12-24', '2027-12-24', 'Ponto facultativo', 'Véspera de Natal (à tarde)', 'Brasil', ''],
  ['2027-12-25', '2027-12-25', 'Feriado nacional', 'Natal', 'Brasil', ''],
  ['2027-12-31', '2027-12-31', 'Ponto facultativo', 'Véspera de Ano-Novo (à tarde)', 'Brasil', ''],
  ['2027-12-23', '2028-01-02', 'Operação/Evento', 'Operações Natal e Ano-Novo (PMMG/BPMRv)', 'Minas Gerais', 'Efetivo empenhado nas rodovias']
];
const TIPOS_FERIADO = ['Feriado nacional', 'Ponto facultativo', 'Feriado municipal', 'Operação/Evento', 'Eleição'];

/** Lê a aba "Feriados e eventos" (cria com os dados iniciais na primeira vez). */
function lerFeriados_(ss) {
  let aba = ss.getSheetByName(CONFIG.ABA_FERIADOS);
  if (!aba) {
    aba = ss.insertSheet(CONFIG.ABA_FERIADOS);
    const cab = ['Início', 'Término', 'Tipo', 'Descrição', 'Cidade / abrangência', 'Observação'];
    aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    aba.getRange(2, 1, FERIADOS_INICIAIS.length, cab.length).setValues(FERIADOS_INICIAIS.map(r => [dataIso_(r[0]), dataIso_(r[1])].concat(r.slice(2))));
    aba.getRange(2, 1, FERIADOS_INICIAIS.length, 2).setNumberFormat('dd/MM/yyyy');
    aba.getRange(2, 3, 200, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(TIPOS_FERIADO, true).build());
    aba.setFrozenRows(1);
    aba.setColumnWidth(3, 150); aba.setColumnWidth(4, 360); aba.setColumnWidth(5, 170); aba.setColumnWidth(6, 260);
  }
  const v = aba.getDataRange().getValues();
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const ini = data_(v[i][0]), fim = data_(v[i][1]) || ini, desc = texto_(v[i][3]);
    if (!ini || !desc) continue;
    out.push({ inicio: iso_(ini), fim: iso_(fim), tipo: texto_(v[i][2]) || 'Feriado nacional', desc: desc, onde: texto_(v[i][4]), obs: texto_(v[i][5]) });
  }
  return out;
}

/* ================================================================== */
/* Cursos externos: em outros estados (militares, checklist, prazos)  */
/* ================================================================== */

// Checklist padrão de cada curso externo: fase, etapa, dias (negativo = antes do início; positivo = depois do término).
const FORA_ETAPAS_PADRAO = [
  ['ANTES', 'Enviar formulário de solicitação de participação em evento fora da Corporação à APM', -60],
  ['ANTES', 'Enviar formulário de solicitação de participação em evento fora da Corporação à PM1/Ensino', -60],
  ['ANTES', 'Confirmar autorização do CHEM PMMG', -40],
  ['ANTES', 'Elaborar minuta da designação para participação em curso', -35],
  ['ANTES', 'Acompanhar designação dos militares em BGPM', -30],
  ['ANTES', 'Solicitar compra das passagens aéreas à Ajudância-Geral via P4', -30],
  ['ANTES', 'Confirmar compra das passagens', -20],
  ['ANTES', 'Elaborar O.S.', -20],
  ['ANTES', 'Revisar O.S.', -18],
  ['ANTES', 'Encaminhar O.S. para assinatura', -16],
  ['ANTES', 'Publicidade da O.S. aos militares e à administração para lançamento do SDV', -10],
  ['DEPOIS', 'Militares preenchem o formulário de relatório', 5],
  ['DEPOIS', 'Elaborar parecer sobre a aplicabilidade técnica na Corporação', 10]
];
const FORA_CAB = {
  cursos: ['ID', 'Curso', 'Instituição', 'Cidade', 'UF', 'Início', 'Término', 'Observações'],
  mil: ['ID do curso', 'Posto/graduação', 'Nome', 'Nº PM', 'Unidade', 'Passagem confirmada', 'Lançado no SDV', 'Relatório enviado'],
  etapas: ['ID do curso', 'Nº', 'Fase', 'Etapa', 'Dias (− antes do início / + após o término)', 'Status', 'Responsável', 'Data conclusão', 'Observações']
};

function abaFora_(ss, nome, cab, criar) {
  let aba = ss.getSheetByName(nome);
  if (!aba && criar) {
    aba = ss.insertSheet(nome);
    aba.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#1f3864').setFontColor('#ffffff');
    aba.setFrozenRows(1);
  }
  return aba;
}
const simNao_ = v => /^(s|sim|x|true|1|ok|✓)/i.test(texto_(v));

/** Lê as três abas (se existirem). */
function lerForaEstado_(ss) {
  const ler = nome => { const a = ss.getSheetByName(nome); return a && a.getLastRow() > 1 ? a.getRange(2, 1, a.getLastRow() - 1, a.getLastColumn()).getValues() : []; };
  const cursos = ler(CONFIG.ABA_FORA).map((r, i) => ({ linha: i + 2, id: texto_(r[0]), curso: texto_(r[1]), inst: texto_(r[2]), cidade: texto_(r[3]), uf: texto_(r[4]).toUpperCase(),
    inicio: iso_(data_(r[5])), fim: iso_(data_(r[6])), obs: texto_(r[7]) })).filter(c => c.id);
  const militares = ler(CONFIG.ABA_FORA_MIL).map((r, i) => ({ linha: i + 2, cursoId: texto_(r[0]), posto: texto_(r[1]), nome: texto_(r[2]), pm: texto_(r[3]), unidade: texto_(r[4]),
    passagem: simNao_(r[5]), sdv: simNao_(r[6]), relatorio: simNao_(r[7]) })).filter(m => m.cursoId);
  const etapas = ler(CONFIG.ABA_FORA_ETAPAS).map((r, i) => ({ linha: i + 2, cursoId: texto_(r[0]), n: numero_(r[1]) || 0, fase: texto_(r[2]).toUpperCase() || 'ANTES', etapa: texto_(r[3]),
    dias: numero_(r[4]) || 0, status: texto_(r[5]) || 'Pendente', resp: texto_(r[6]), conclusao: iso_(data_(r[7])), obs: texto_(r[8]) })).filter(e => e.cursoId && e.etapa);
  return { cursos: cursos, militares: militares, etapas: etapas };
}

/** Linhas (1-based) de uma aba cujo ID do curso (coluna A) é o informado. */
function linhasDoCurso_(aba, id) {
  if (!aba || aba.getLastRow() < 2) return [];
  return aba.getRange(2, 1, aba.getLastRow() - 1, 1).getValues().map((r, i) => texto_(r[0]) === id ? i + 2 : 0).filter(Boolean);
}

/**
 * Inclui ou edita um curso externo. Curso novo recebe o checklist padrão.
 * req: { id?, curso, inst, cidade, uf, inicio, fim, obs, excluir? }
 */
function salvarCursoFora(req) {
  return comTrava_(ss => {
    const aba = abaFora_(ss, CONFIG.ABA_FORA, FORA_CAB.cursos, true);
    if (req.excluir) {
      [CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA].forEach(n => {
        const a = ss.getSheetByName(n);
        linhasDoCurso_(a, req.id).sort((x, y) => y - x).forEach(l => a.deleteRow(l));
      });
      historico_(ss, CONFIG.ABA_FORA, '', req.curso || req.id, '', 'Curso externo excluído', '');
      return { ok: true };
    }
    const curso = String(req.curso || '').trim();
    if (!curso) throw new Error('Informe o nome do curso.');
    if (!req.inicio || !req.fim) throw new Error('Informe início e término.');
    const ini = dataIso_(req.inicio), fim = dataIso_(req.fim);
    if (fim < ini) throw new Error('O término não pode ser antes do início.');
    const linha = [curso, String(req.inst || '').trim(), String(req.cidade || '').trim(), String(req.uf || '').trim().toUpperCase(), ini, fim, String(req.obs || '').trim()];
    if (req.id) {
      const l = linhasDoCurso_(aba, req.id)[0];
      if (!l) throw new Error('Curso não encontrado. Atualize o painel.');
      aba.getRange(l, 2, 1, linha.length).setValues([linha]);
      historico_(ss, CONFIG.ABA_FORA, l, curso, '', 'Curso externo editado', texto_(ini) + ' a ' + texto_(fim));
      return { ok: true, id: req.id };
    }
    const ids = aba.getLastRow() > 1 ? aba.getRange(2, 1, aba.getLastRow() - 1, 1).getValues().map(r => Number(String(r[0]).replace(/\D/g, '')) || 0) : [];
    const id = 'FE' + (Math.max.apply(null, ids.concat([0])) + 1);
    aba.appendRow([id].concat(linha));
    aba.getRange(aba.getLastRow(), 6, 1, 2).setNumberFormat('dd/MM/yyyy');
    const et = abaFora_(ss, CONFIG.ABA_FORA_ETAPAS, FORA_CAB.etapas, true);
    et.getRange(et.getLastRow() + 1, 1, FORA_ETAPAS_PADRAO.length, 9).setValues(FORA_ETAPAS_PADRAO.map((e, i) => [id, i + 1, e[0], e[1], e[2], 'Pendente', '', '', '']));
    abaFora_(ss, CONFIG.ABA_FORA_MIL, FORA_CAB.mil, true);
    historico_(ss, CONFIG.ABA_FORA, aba.getLastRow(), curso, '', 'Curso externo incluído', texto_(ini) + ' a ' + texto_(fim) + ' · ' + linha[2] + '/' + linha[3]);
    return { ok: true, id: id };
  }, req.ano);
}

/** Inclui, edita ou remove um militar de um curso externo. req: { linha?, cursoId, posto, nome, pm, unidade, passagem, sdv, relatorio, excluir? } */
function salvarMilitarFora(req) {
  return comTrava_(ss => {
    const aba = abaFora_(ss, CONFIG.ABA_FORA_MIL, FORA_CAB.mil, true);
    if (req.linha) conferir_(aba.getRange(req.linha, 1).getValue(), req.cursoId);
    if (req.excluir) { aba.deleteRow(req.linha); historico_(ss, CONFIG.ABA_FORA_MIL, req.linha, req.nome, '', 'Militar removido', req.cursoId); return { ok: true }; }
    const nome = String(req.nome || '').trim();
    if (!nome) throw new Error('Informe o nome do militar.');
    const sn = v => v ? 'Sim' : '';
    const linha = [req.cursoId, String(req.posto || '').trim(), nome, String(req.pm || '').trim(), String(req.unidade || '').trim(), sn(req.passagem), sn(req.sdv), sn(req.relatorio)];
    if (req.linha) aba.getRange(req.linha, 1, 1, linha.length).setValues([linha]);
    else aba.appendRow(linha);
    historico_(ss, CONFIG.ABA_FORA_MIL, req.linha || aba.getLastRow(), nome, '', req.linha ? 'Militar editado' : 'Militar incluído', req.cursoId);
    return { ok: true };
  }, req.ano);
}

/** Atualiza uma etapa do checklist de um curso externo. req: { linha, cursoId, etapa, status?, resp?, obs?, conclusao? } */
function atualizarEtapaFora(req) {
  return comTrava_(ss => {
    const aba = abaFora_(ss, CONFIG.ABA_FORA_ETAPAS, FORA_CAB.etapas, false);
    if (!aba) throw new Error('Aba de etapas não encontrada.');
    conferir_(aba.getRange(req.linha, 1).getValue(), req.cursoId);
    conferir_(aba.getRange(req.linha, 4).getValue(), req.etapa);
    const antes = texto_(aba.getRange(req.linha, 6).getValue());
    if (req.status !== undefined) {
      if (CONFIG.STATUS_ETAPA.indexOf(req.status) < 0) throw new Error('Status inválido: ' + req.status);
      aba.getRange(req.linha, 6).setValue(req.status);
      const cel = aba.getRange(req.linha, 8);
      if (req.status === 'Feito' && !cel.getValue()) { const h = new Date(); h.setHours(0, 0, 0, 0); cel.setValue(h).setNumberFormat('dd/MM/yyyy'); }
    }
    if (req.resp !== undefined) aba.getRange(req.linha, 7).setValue(String(req.resp || '').trim());
    if (req.obs !== undefined) aba.getRange(req.linha, 9).setValue(String(req.obs || '').trim());
    historico_(ss, CONFIG.ABA_FORA_ETAPAS, req.linha, req.cursoId, req.etapa, 'Etapa (curso externo)', antes + ' → ' + (req.status || antes));
    return { ok: true };
  }, req.ano);
}

/* ================================================================== */
/* Reorganização por unidade executora                                 */
/* ================================================================== */

/**
 * Cria uma CÓPIA da planilha com uma aba por unidade executora (BPMRv,
 * BPM MAmb, BPGd...) no lugar das abas por curso. Em cada aba: o resumo de
 * todas as turmas da unidade em ordem de data e, abaixo, o bloco de etapas
 * de cada turma na mesma ordem. Fórmulas, formatos e listas são levados
 * junto; Cadastro de Turmas e Painel Geral passam a apontar para as abas
 * novas. A planilha original não é alterada.
 * Com req.registrar, o painel passa a ler a cópia para este ano.
 */
function reorganizarPorUnidade(req) {
  req = req || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const origem = req.planilha || planilha_(req.ano);
    const ano = anoDaPlanilha_(origem);
    const arquivo = DriveApp.getFileById(origem.getId());
    const pastas = arquivo.getParents();
    const nome = origem.getName().replace(/\s*\(por unidade\)\s*$/i, '') + ' (por unidade)';
    const copia = pastas.hasNext() ? arquivo.makeCopy(nome, pastas.next()) : arquivo.makeCopy(nome);
    const ss = SpreadsheetApp.openById(copia.getId());

    corrigirReferencias(true, ss); // referências tortas viram #REF ao mover; acerta antes
    const r = reorganizar_(ss, ano);
    // Correções de cadastro na planilha nova: curso do SiGE, cidade e responsáveis padronizados.
    r.cursos = preencherCursos(true, ss).length;
    r.responsaveis = padronizarResponsaveis(true, ss).total;

    if (req.registrar) registrarAno_(ano, ss.getId());
    SpreadsheetApp.flush();
    limparCache();
    historico_(ss, '', '', '', '', 'Planilha reorganizada por unidade', 'cópia de ' + origem.getName());
    return JSON.stringify(Object.assign({ ok: true, url: ss.getUrl(), nome: ss.getName(), ano: ano }, r));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Mesmo que o menu "Criar planilha nova", para rodar direto do editor do
 * Apps Script (escolha criarPlanilhaNova e clique em Executar). O link da
 * planilha nova aparece no Registro de execução.
 */
function criarPlanilhaNova() {
  const r = JSON.parse(reorganizarPorUnidade({ planilha: SpreadsheetApp.getActiveSpreadsheet(), registrar: true }));
  Logger.log('✓ Planilha nova criada: ' + r.nome + '\n' + r.url + '\n' +
    r.abas.map(a => a.aba + ': ' + a.turmas + ' turma(s)').join(' · ') + ' · etapas: ' + r.etapasDepois);
  return r.url;
}

function reorganizarPorUnidadeUi() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const ok = ui.alert('Reorganizar por unidade',
    'Será criada uma CÓPIA desta planilha com uma aba por unidade executora (' + CONFIG.UNIDADES.join(', ') + '), ' +
    'turmas em ordem de data, cada uma com seu checklist completo.\n\n' +
    'Na cópia também são corrigidos: datas de etapas que apontavam para outra turma, curso (SiGE) e cidade das turmas, ' +
    'e responsáveis das etapas (só a equipe da aba Listas, com lista de seleção).\n\n' +
    'Esta planilha não é alterada. O painel passa a abrir a cópia para ' + anoDaPlanilha_(ss) + '.\n\n' +
    'Leva cerca de 1 minuto. Continuar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  const r = JSON.parse(reorganizarPorUnidade({ planilha: ss, registrar: true }));
  ui.alert('Reorganizar por unidade', '✓ Criada: ' + r.nome + '\n\n' +
    r.abas.map(a => '• ' + a.aba + ': ' + a.turmas + ' turma(s)').join('\n') +
    '\n\nEtapas: ' + r.etapasDepois + ' (antes ' + r.etapasAntes + ')' +
    '\nCurso (SiGE)/cidade preenchidos: ' + r.cursos + ' turma(s) · responsáveis corrigidos: ' + r.responsaveis + ' etapa(s)' +
    (r.semUnidade.length ? '\n\nAtenção — confira: ' + r.semUnidade.join(', ') : '') +
    '\n\nAbra pelo link (também em Arquivo › Abrir recentes):\n' + r.url, ui.ButtonSet.OK);
}

function reorganizar_(ss, ano) {
  const af = abaFormandos_(ss);
  const fixas = [CONFIG.ABA_CADASTRO, af ? af.getName() : CONFIG.ABA_FORMANDOS, CONFIG.ABA_REGRAS, CONFIG.ABA_LISTAS,
    CONFIG.ABA_HISTORICO, CONFIG.ABA_CALENDARIO, CONFIG.ABA_RESOLUCAO, CONFIG.ABA_PRAZOS, CONFIG.ABA_LOGISTICA, CONFIG.ABA_LOG_TURMAS, CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FERIADOS].concat(CONFIG.ABAS_IGNORADAS);
  const etapasAntes = lerAbasOperacionais_(ss, []).reduce((n, op) => n + op.turmas.reduce((m, t) => m + t.etapas.length, 0), 0);

  // Unidade de cada turma (Cadastro; sem cadastro: regra padrão).
  const unidadeDe = {};
  lerCadastro_(ss, []).forEach(t => { unidadeDe[chave_(t.turma)] = t.unidade; });

  // 1) Abas por curso: resumo e blocos de etapas.
  const fontes = {}, turmas = [], semUnidade = [];
  ss.getSheets().forEach(aba => {
    const nome = aba.getName();
    if (fixas.indexOf(nome) >= 0) return;
    const rng = aba.getDataRange(), v = rng.getValues(), f = rng.getFormulas();
    const h = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
    if (h < 0) return;
    const resumo = [];
    for (let i = h + 1; i < v.length && texto_(v[i][0]); i++) resumo.push(i + 1);
    const cabs = [];
    for (let i = h + 1; i < v.length; i++) {
      const l = v[i].map(x => semAcento_(x));
      if (l[0] === 'fase' && l.indexOf('etapa') >= 0 && l.indexOf('status') >= 0) cabs.push(i + 1);
    }
    if (!cabs.length) return;
    const ultima = ultimaLinhaComDados_(v);
    const blocos = cabs.map((cab, k) => ({ ini: cab - 1, fim: k + 1 < cabs.length ? cabs[k + 1] - 2 : ultima, larg: larguraCabecalho_(v[cab - 1]) }));
    const fonte = { aba: aba, nome: nome, v: v, f: f, h: h, resumo: resumo, blocos: blocos, larg: larguraCabecalho_(v[h]), alvo: {} };
    fontes[nome] = fonte;
    resumo.forEach((lin, k) => {
      if (!blocos[k]) return;
      const t = texto_(v[lin - 1][0]);
      turmas.push({
        fonte: fonte, k: k, linha: lin, nome: t, inicio: data_(v[lin - 1][1]),
        unidade: unidadeDe[chave_(t)] || unidadePadrao_('', nome, t)
      });
    });
    if (resumo.length > blocos.length) semUnidade.push(nome + ' (' + (resumo.length - blocos.length) + ' turma(s) sem bloco de etapas)');
  });
  if (!turmas.length) throw new Error('Nenhuma aba de curso com turmas encontrada.');

  // 2) Posições novas: uma aba por unidade, turmas por data.
  const unidades = CONFIG.UNIDADES.slice();
  turmas.forEach(t => { if (unidades.indexOf(t.unidade) < 0) unidades.push(t.unidade); });
  const plano = [];
  unidades.forEach(u => {
    const ts = turmas.filter(t => t.unidade === u).sort((a, b) => (a.inicio ? a.inicio.getTime() : 9e15) - (b.inicio ? b.inicio.getTime() : 9e15));
    if (!ts.length) return;
    const tab = { unidade: u, nome: ss.getSheetByName(u) ? u + ' (unidade)' : u, turmas: ts };
    let cursor = 4 + ts.length + 3;
    ts.forEach((t, i) => {
      t.novaAba = tab.nome;
      t.novoResumo = 4 + i;
      const b = t.fonte.blocos[t.k];
      t.novoIni = cursor;
      t.fonte.alvo[t.linha] = { aba: tab.nome, linha: t.novoResumo };
      for (let r = b.ini; r <= b.fim; r++) t.fonte.alvo[r] = { aba: tab.nome, linha: cursor + (r - b.ini) };
      cursor += (b.fim - b.ini + 1) + 2;
    });
    plano.push(tab);
  });

  // Linha antiga → nova. Fora do mapa (ex.: título da aba): sem destino.
  const destino = (aba, linha) => fontes[aba] ? fontes[aba].alvo[linha] || null : undefined;
  const q = n => /^[A-Za-z_][A-Za-z0-9_]*$/.test(n) ? n : "'" + n.replace(/'/g, "''") + "'";

  /** Reescreve referências de uma fórmula que estava em `abaOrigem` e vai morar em `abaDestino`. */
  function remapear(formula, abaOrigem, abaDestino) {
    const partes = String(formula).split('"');
    for (let p = 0; p < partes.length; p += 2) {
      let ultima = null;
      partes[p] = partes[p].replace(/((?:'(?:[^']|'')+'|[A-Za-zÀ-ú0-9_]+)!)?(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\d(A-Za-z_])/g, (m, aba, d1, c, d2, lin, pos, str) => {
        const antes = pos > 0 ? str[pos - 1] : '';
        if (!aba && /[A-Za-z0-9_.$]/.test(antes)) return m;
        const fimDeIntervalo = !aba && antes === ':';
        const src = aba ? aba.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : fimDeIntervalo && ultima ? ultima.src : abaOrigem;
        const d = destino(src, Number(lin));
        let abaNova = src, linNova = lin;
        if (d) { abaNova = d.aba; linNova = d.linha; }
        else if (fimDeIntervalo && ultima && ultima.d) { abaNova = ultima.d.aba; linNova = Number(lin) + (ultima.d.linha - ultima.lin); }
        ultima = { src: src, d: d || null, lin: Number(lin) };
        const prefixo = fimDeIntervalo ? '' : abaNova === abaDestino ? '' : q(abaNova) + '!';
        return prefixo + d1 + c + d2 + linNova;
      });
    }
    return partes.join('"');
  }

  // 3) Abas novas.
  const primeira = Math.min.apply(null, Object.keys(fontes).map(n => ss.getSheets().indexOf(fontes[n].aba)));
  const resultado = [];
  plano.forEach((tab, idx) => {
    const nova = ss.insertSheet(tab.nome, primeira + idx);
    const f0 = tab.turmas[0].fonte;
    const larg = Math.max.apply(null, tab.turmas.map(t => t.fonte.larg));
    const largBloco = Math.max.apply(null, tab.turmas.map(t => t.fonte.blocos[t.k].larg));
    const largTotal = Math.max(larg, largBloco);
    const ultimaLinha = tab.turmas[tab.turmas.length - 1];
    const precisa = ultimaLinha.novoIni + (ultimaLinha.fonte.blocos[ultimaLinha.k].fim - ultimaLinha.fonte.blocos[ultimaLinha.k].ini) + 5;
    if (nova.getMaxRows() < precisa) nova.insertRowsAfter(nova.getMaxRows(), precisa - nova.getMaxRows());
    if (nova.getMaxColumns() < largTotal) nova.insertColumnsAfter(nova.getMaxColumns(), largTotal - nova.getMaxColumns());
    for (let c = 1; c <= largTotal; c++) { try { nova.setColumnWidth(c, f0.aba.getColumnWidth(c)); } catch (e) { /* largura padrão */ } }

    // título e cabeçalho do resumo
    f0.aba.getRange(1, 1, 3, larg).copyTo(nova.getRange(1, 1, 3, larg), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
    nova.getRange(1, 1).setValue('CONTROLE DE TURMAS - ' + tab.unidade + ' - AET/CPE ' + ano);
    nova.getRange(3, 1, 1, larg).setValues([f0.v[f0.h].slice(0, larg).concat(new Array(Math.max(0, larg - f0.v[f0.h].length)).fill(''))]);

    tab.turmas.forEach(t => {
      const fo = t.fonte, b = fo.blocos[t.k];
      // linha do resumo
      const lr = fo.larg;
      fo.aba.getRange(t.linha, 1, 1, lr).copyTo(nova.getRange(t.novoResumo, 1, 1, lr), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
      fo.aba.getRange(t.linha, 1, 1, lr).copyTo(nova.getRange(t.novoResumo, 1, 1, lr), SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
      nova.getRange(t.novoResumo, 1, 1, lr).setValues([fo.v[t.linha - 1].slice(0, lr).map((x, j) => fo.f[t.linha - 1][j] ? remapear(fo.f[t.linha - 1][j], fo.nome, tab.nome) : x)]);
      // bloco de etapas
      const n = b.fim - b.ini + 1, lb = b.larg;
      const src = fo.aba.getRange(b.ini, 1, n, lb), dst = nova.getRange(t.novoIni, 1, n, lb);
      src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
      src.copyTo(dst, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
      const vals = [];
      for (let i = 0; i < n; i++) {
        const r = b.ini - 1 + i;
        vals.push(new Array(lb).fill('').map((_, j) => {
          const fx = (fo.f[r] || [])[j], vx = (fo.v[r] || [])[j];
          return fx ? remapear(fx, fo.nome, tab.nome) : (vx === undefined || vx === null ? '' : vx);
        }));
      }
      dst.setValues(vals);
    });
    try { nova.setFrozenRows(0); } catch (e) { /* ok */ }
    resultado.push({ aba: tab.nome, turmas: tab.turmas.length });
  });

  // 4) Demais abas (Cadastro, Painel Geral...): referências às abas antigas.
  const nomesAntigos = Object.keys(fontes);
  const contem = f => nomesAntigos.some(n => f.indexOf(n + '!') >= 0 || f.indexOf("'" + n.replace(/'/g, "''") + "'!") >= 0);
  ss.getSheets().forEach(aba => {
    const nome = aba.getName();
    if (fontes[nome] || plano.some(t => t.nome === nome)) return;
    const rng = aba.getDataRange(), f = rng.getFormulas();
    f.forEach((linha, i) => linha.forEach((fx, j) => {
      if (!fx || !contem(fx)) return;
      const novo = remapear(fx, nome, nome);
      if (novo !== fx) aba.getRange(i + 1, j + 1).setFormula(novo);
    }));
  });
  // Coluna "Aba operacional" do Cadastro: link para a aba nova.
  try {
    const cad = cadastro_(ss);
    if (cad.col['aba operacional'] !== undefined) {
      const cv = cad.aba.getDataRange().getValues();
      const hc = acharCabecalho_(cv, ['id', 'curso', 'turma'], 6);
      for (let i = hc + 1; i < cv.length; i++) {
        const t = turmas.find(x => chave_(x.nome) === chave_(texto_(cv[i][cad.col['turma']])));
        if (!t) continue;
        const aba = ss.getSheetByName(t.novaAba);
        if (aba) cad.aba.getRange(i + 1, cad.col['aba operacional'] + 1).setFormula('=HYPERLINK("#gid=' + aba.getSheetId() + '&range=A' + t.novoResumo + '","Abrir")');
      }
    }
  } catch (e) { /* sem Cadastro: segue */ }

  // 5) Remove as abas antigas por curso.
  nomesAntigos.forEach(n => ss.deleteSheet(fontes[n].aba));

  SpreadsheetApp.flush();
  const etapasDepois = lerAbasOperacionais_(ss, []).reduce((n, op) => n + op.turmas.reduce((m, t) => m + t.etapas.length, 0), 0);
  return { abas: resultado, etapasAntes: etapasAntes, etapasDepois: etapasDepois, removidas: nomesAntigos, semUnidade: semUnidade };
}

/* ================================================================== */
/* Responsáveis (equipe da seção)                                      */
/* ================================================================== */

/** Índice (0-based) da coluna "Responsáveis AET" da aba Listas (cria aba/coluna se faltar). */
function colunaResponsaveisListas_(ss) {
  let aba = ss.getSheetByName(CONFIG.ABA_LISTAS);
  if (!aba) { aba = ss.insertSheet(CONFIG.ABA_LISTAS); aba.getRange(1, 1).setValue('Responsáveis AET'); return 0; }
  const cab = aba.getRange(1, 1, 1, Math.max(aba.getLastColumn(), 1)).getValues()[0];
  const c = indice_(cab)['responsaveis aet'];
  if (c !== undefined) return c;
  const nova = larguraCabecalho_(cab);
  aba.getRange(1, nova + 1).setValue('Responsáveis AET');
  return nova;
}

/**
 * Nome da equipe correspondente a um texto livre: "Flávia", "Sgt Flavia",
 * "Coordenação/Flávia" → "Sgt Flávia". Compara pelo nome (última palavra),
 * sem acento. Quem não é da equipe ("AET", "Coordenação"...) → vazio.
 */
function responsavelPadrao_(txt, equipe) {
  const t = ' ' + semAcento_(txt).replace(/[^a-z0-9]+/g, ' ') + ' ';
  if (!t.trim()) return '';
  for (const nome of equipe) {
    if (semAcento_(nome) === semAcento_(txt)) return nome;
  }
  const achados = equipe.filter(nome => {
    const partes = semAcento_(nome).split(/\s+/);
    return t.indexOf(' ' + partes[partes.length - 1] + ' ') >= 0;
  });
  return achados.length === 1 ? achados[0] : '';
}

/** Colunas Responsável de todos os blocos de etapas: [{aba, linha, n, col}] */
function colunasResponsavel_(ss) {
  const af = abaFormandos_(ss);
  const fixas = [CONFIG.ABA_CADASTRO, af ? af.getName() : CONFIG.ABA_FORMANDOS, CONFIG.ABA_REGRAS, CONFIG.ABA_LISTAS,
    CONFIG.ABA_HISTORICO, CONFIG.ABA_CALENDARIO, CONFIG.ABA_RESOLUCAO, CONFIG.ABA_PRAZOS, CONFIG.ABA_LOGISTICA, CONFIG.ABA_LOG_TURMAS, CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FERIADOS].concat(CONFIG.ABAS_IGNORADAS);
  const out = [];
  ss.getSheets().forEach(aba => {
    if (fixas.indexOf(aba.getName()) >= 0) return;
    const v = aba.getDataRange().getValues();
    const cabs = [];
    for (let i = 0; i < v.length; i++) {
      const l = v[i].map(x => semAcento_(x));
      if (l[0] === 'fase' && l.indexOf('etapa') >= 0 && l.indexOf('status') >= 0) cabs.push(i);
    }
    cabs.forEach((i, k) => {
      const col = indice_(v[i]);
      if (col['responsavel'] === undefined) return;
      const fim = k + 1 < cabs.length ? cabs[k + 1] - 1 : ultimaLinhaComDados_(v);
      let ultimo = i;
      for (let r = i + 1; r < fim; r++) if (texto_(v[r][col['etapa']])) ultimo = r;
      if (ultimo > i) out.push({ aba: aba, nome: aba.getName(), linha: i + 2, n: ultimo - i, col: col['responsavel'], colObs: col['observacoes'],
        obs: col['observacoes'] === undefined ? [] : v.slice(i + 1, ultimo + 1).map(r => r[col['observacoes']]), valores: v.slice(i + 1, ultimo + 1).map(r => r[col['responsavel']]), etapas: v.slice(i + 1, ultimo + 1).map(r => texto_(r[col['etapa']])) });
    });
  });
  return out;
}

/** Lista de seleção (só a equipe da aba Listas) nas colunas Responsável. */
function validacaoResponsaveis_(ss) {
  const colL = colunaResponsaveisListas_(ss);
  const listas = ss.getSheetByName(CONFIG.ABA_LISTAS);
  const intervalo = listas.getRange(2, colL + 1, 30, 1);
  const regra = SpreadsheetApp.newDataValidation().requireValueInRange(intervalo, true).setAllowInvalid(false)
    .setHelpText('Escolha um integrante da seção (lista na aba Listas).').build();
  colunasResponsavel_(ss).forEach(b => b.aba.getRange(b.linha, b.col + 1, b.n, 1).setDataValidation(regra));
}

/**
 * Padroniza a coluna Responsável das etapas para os nomes da equipe.
 * Variações ("Flávia", "Sgt Flavia") viram o nome da lista; o que não é
 * da equipe ("AET", "Coordenação"...) fica vazio para ser definido.
 */
function padronizarResponsaveis(aplicar, ano) {
  const ss = ano && typeof ano === 'object' ? ano : planilha_(ano);
  const equipe = lerResponsaveis_(ss);
  if (!equipe.length) throw new Error('A aba Listas não tem a coluna "Responsáveis AET" preenchida.');
  const trocas = {};
  let total = 0;
  const blocos = colunasResponsavel_(ss);
  blocos.forEach(b => {
    b.novos = b.valores.map((x, i) => {
      if (!b.etapas[i]) return x;
      const atual = texto_(x), novo = atual ? responsavelPadrao_(atual, equipe) : '';
      if (novo !== atual) { const k = atual + ' → ' + (novo || '(vazio)'); trocas[k] = (trocas[k] || 0) + 1; total++; }
      return novo;
    });
  });
  if (aplicar) {
    blocos.forEach(b => {
      const rng = b.aba.getRange(b.linha, b.col + 1, b.n, 1);
      rng.clearDataValidations();
      rng.setValues(b.novos.map(x => [x]));
      // Quem não é da equipe (ex.: "Coordenação/SAT") fica anotado nas observações da etapa; "AET" (a própria seção) só sai.
      if (b.colObs === undefined) return;
      let mudou = false;
      const obs = b.valores.map((x, i) => {
        const antigo = texto_(x), o = texto_(b.obs[i]);
        if (!b.etapas[i] || !antigo || b.novos[i] || /^aet$/i.test(antigo) || o.indexOf('Responsável anterior:') >= 0) return [b.obs[i]];
        mudou = true;
        return [(o ? o + ' · ' : '') + 'Responsável anterior: ' + antigo];
      });
      if (mudou) b.aba.getRange(b.linha, b.colObs + 1, b.n, 1).setValues(obs);
    });
    validacaoResponsaveis_(ss);
    if (total) historico_(ss, '', '', '', '', 'Responsáveis padronizados', Object.keys(trocas).map(k => k + ' (' + trocas[k] + ')').join('; '));
    SpreadsheetApp.flush();
    limparCache();
  }
  return { total: total, trocas: trocas, equipe: equipe };
}

function padronizarResponsaveisUi() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const r = padronizarResponsaveis(false, ss);
  const linhas = Object.keys(r.trocas).sort().map(k => k + '  (' + r.trocas[k] + ')');
  const ok = ui.alert('Padronizar responsáveis',
    'Equipe (aba Listas): ' + r.equipe.join(', ') + '\n\n' +
    (r.total ? r.total + ' etapa(s) mudam:\n' + linhas.join('\n') + '\n\n' : 'Os nomes já estão padronizados.\n\n') +
    'A coluna Responsável passa a ter lista de seleção só com a equipe. Aplicar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  padronizarResponsaveis(true, ss);
  ui.alert('Padronizar responsáveis', '✓ Pronto. Para incluir alguém novo na seção, acrescente o nome na aba Listas (coluna Responsáveis AET) ou pelo painel (botão Equipe).', ui.ButtonSet.OK);
}

/* ================================================================== */
/* Correção das referências das etapas                                 */
/* ================================================================== */

/**
 * Em cada bloco de etapas, Início, Término e Prazo sugerido devem apontar
 * para a linha da própria turma no resumo do topo da aba (ex.: =B5, =C5,
 * =B5-25). Linhas copiadas/inseridas costumam "andar" a referência para a
 * turma vizinha ou para uma linha vazia (o prazo vira 1899).
 * Com aplicar=false só lista o que mudaria.
 */
function corrigirReferencias(aplicar, ano) {
  const ss = ano && typeof ano === 'object' ? ano : planilha_(ano); // menu: a planilha aberta
  const af = abaFormandos_(ss);
  const fixas = [CONFIG.ABA_CADASTRO, af ? af.getName() : CONFIG.ABA_FORMANDOS, CONFIG.ABA_REGRAS, CONFIG.ABA_LISTAS, CONFIG.ABA_HISTORICO, CONFIG.ABA_CALENDARIO, CONFIG.ABA_RESOLUCAO, CONFIG.ABA_PRAZOS, CONFIG.ABA_LOGISTICA, CONFIG.ABA_LOG_TURMAS, CONFIG.ABA_FORA, CONFIG.ABA_FORA_MIL, CONFIG.ABA_FORA_ETAPAS, CONFIG.ABA_FERIADOS]
    .concat(CONFIG.ABAS_IGNORADAS);
  const correcoes = [], manuais = [];

  ss.getSheets().forEach(aba => {
    const nome = aba.getName();
    if (fixas.indexOf(nome) >= 0) return;
    const rng = aba.getDataRange(), v = rng.getValues(), f = rng.getFormulas();
    const hResumo = acharCabecalho_(v, ['turma', 'inicio', 'termino'], 8);
    if (hResumo < 0) return;
    const cr = indice_(v[hResumo]);
    if (cr['inicio'] === undefined || cr['termino'] === undefined) return;

    const resumo = [];
    for (let i = hResumo + 1; i < v.length && texto_(v[i][0]); i++) resumo.push(i + 1);
    const blocos = [];
    for (let i = hResumo + 1; i < v.length; i++) {
      const linha = v[i].map(x => semAcento_(x));
      if (linha[0] === 'fase' && linha.indexOf('etapa') >= 0 && linha.indexOf('status') >= 0) blocos.push({ linhaCab: i, col: indice_(v[i]) });
    }
    if (!blocos.length || blocos.length !== resumo.length) {
      if (blocos.length) manuais.push(nome + ': ' + resumo.length + ' turma(s) no resumo e ' + blocos.length + ' bloco(s) — confira manualmente.');
      return;
    }
    // área do resumo: da 1ª turma até a linha antes do 1º bloco (inclui as linhas vazias)
    const areaIni = hResumo + 2, areaFim = blocos[0].linhaCab - 1;
    const letraIni = letra_(cr['inicio'] + 1), letraFim = letra_(cr['termino'] + 1);

    blocos.forEach((b, k) => {
      const R = resumo[k], col = b.col;
      const fimBloco = k + 1 < blocos.length ? blocos[k + 1].linhaCab - 1 : v.length;
      const regras = [{ aba: null, de: areaIni, ate: areaFim, para: R }];
      for (let i = b.linhaCab + 1; i < fimBloco; i++) {
        const etapa = texto_(v[i][col['etapa']]);
        if (!etapa) continue;
        [['inicio', '=' + letraIni + R], ['termino', '=' + letraFim + R], ['prazo sugerido', null]].forEach(([chave, padrao]) => {
          const c = col[chave];
          if (c === undefined) return;
          const atual = f[i][c];
          let nova = null;
          if (atual && padrao && /^=\$?[A-Z]{1,3}\$?\d+$/.test(atual)) nova = padrao; // =B6 → =B5
          else if (atual && new RegExp('^=\\$?(' + letraIni + '|' + letraFim + ')\\$?\\d+\\s*[+-]\\s*\\d+$').test(atual)) nova = atual.replace(/\d+(?=\s*[+-])/, String(R)); // =B6-25 → =B5-25
          else if (atual) nova = reescreverFormula_(atual, nome, regras);
          else if (padrao) nova = padrao;
          else if (v[i][c] !== '') manuais.push(nome + '!' + letra_(c + 1) + (i + 1) + ' ("' + etapa + '"): prazo digitado (' + texto_(v[i][c]) + '); use =' + letraIni + R + '-dias.');
          if (!nova || nova === atual) return;
          correcoes.push({ aba: aba, nome: nome, cel: letra_(c + 1) + (i + 1), linha: i + 1, etapa: etapa, de: atual || texto_(v[i][c]), para: nova });
        });
      }
    });
  });

  if (aplicar && correcoes.length) {
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      correcoes.forEach(x => {
        x.aba.getRange(x.cel).setFormula(x.para);
        historico_(ss, x.nome, x.linha, '', x.etapa, 'Correção de referência', x.cel + ': ' + x.de + ' → ' + x.para);
      });
      SpreadsheetApp.flush();
      limparCache();
    } finally {
      lock.releaseLock();
    }
  }
  return {
    correcoes: correcoes.map(x => x.nome + '!' + x.cel + ' ("' + x.etapa + '"): ' + x.de + ' → ' + x.para),
    manuais: manuais
  };
}

function corrigirReferenciasUi() {
  const ui = SpreadsheetApp.getUi();
  const r = corrigirReferencias(false, SpreadsheetApp.getActiveSpreadsheet());
  const extra = r.manuais.length ? '\n\nCorrigir à mão:\n' + r.manuais.join('\n') : '';
  if (!r.correcoes.length) return ui.alert('Datas das etapas', 'Nenhuma referência errada encontrada.' + extra, ui.ButtonSet.OK);
  const ok = ui.alert('Datas das etapas', r.correcoes.length + ' célula(s) serão corrigidas:\n\n' + r.correcoes.join('\n') + extra + '\n\nAplicar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  corrigirReferencias(true, SpreadsheetApp.getActiveSpreadsheet());
  ui.alert('Datas das etapas', '✓ ' + r.correcoes.length + ' célula(s) corrigidas. Atualize o painel.', ui.ButtonSet.OK);
}

/* ================================================================== */
/* Utilitários                                                         */
/* ================================================================== */

/** Procura, nas primeiras `max` linhas, a que contém todos os rótulos. */
function acharCabecalho_(v, rotulos, max) {
  for (let i = 0; i < Math.min(max, v.length); i++) {
    const linha = v[i].map(x => semAcento_(x));
    if (rotulos.every(r => linha.indexOf(r) >= 0)) return i;
  }
  return -1;
}

/** { 'rotulo sem acento': índiceDaColuna } — primeira ocorrência vence. */
function indice_(linha) {
  const m = {};
  linha.forEach((h, i) => {
    const k = semAcento_(h);
    if (k && m[k] === undefined) m[k] = i;
  });
  return m;
}

function semAcento_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Chave de comparação de nomes de turma (ignora acento, travessão, espaços). */
function chave_(s) {
  return semAcento_(s).replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-');
}

function texto_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy');
  return String(v).trim();
}

function numero_(v) {
  if (typeof v === 'number') return v;
  if (v === '' || v == null) return null;
  const n = parseFloat(String(v).replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
  return isNaN(n) ? null : n;
}

function data_(v) {
  if (v instanceof Date && !isNaN(v)) return v;
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return new Date(m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return null;
}

/** Data → "yyyy-MM-dd" no fuso do script (evita perder um dia). */
function iso_(d) {
  return d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd') : null;
}

function usuario_() {
  try { return Session.getActiveUser().getEmail() || 'desconhecido'; } catch (e) { return 'desconhecido'; }
}

/* ================================================================== */
/* Diagnóstico                                                         */
/* ================================================================== */

/** Rode pelo editor (ou pelo menu) para conferir o que foi lido. */
function diagnosticar() {
  const d = montarDados_();
  const porAba = {};
  d.etapas.forEach(e => { porAba[e.aba] = (porAba[e.aba] || 0) + 1; });
  const linhas = [
    'Turmas: ' + d.turmas.length,
    'Etapas: ' + d.etapas.length,
    ...Object.keys(porAba).map(a => '  • ' + a + ': ' + porAba[a] + ' etapas'),
    'Formandos (linhas): ' + d.formandos.length,
    'Regras: ' + d.regras.length,
    'Responsáveis: ' + d.responsaveis.join(', ')
  ];
  if (d.avisos.length) linhas.push('', 'Avisos:', ...d.avisos.map(a => '  ⚠ ' + a));
  const txt = linhas.join('\n');
  Logger.log(txt);
  return txt;
}

function diagnosticarUi() {
  SpreadsheetApp.getUi().alert('Diagnóstico da leitura', diagnosticar(), SpreadsheetApp.getUi().ButtonSet.OK);
}
