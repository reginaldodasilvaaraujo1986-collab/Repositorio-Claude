import json, datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from openpyxl.utils import get_column_letter as L

B = json.load(open('base.json'))
FN = 'Arial'
f_norm = Font(name=FN, size=10); f_bold = Font(name=FN, size=10, bold=True)
f_head = Font(name=FN, size=10, bold=True, color='FFFFFF'); f_in = Font(name=FN, size=10, color='0000FF')
f_title = Font(name=FN, size=14, bold=True); f_sub = Font(name=FN, size=9, color='666666')
fill_head = PatternFill('solid', fgColor='1A1E25'); fill_in = PatternFill('solid', fgColor='FFF9DB')
thin = Side(style='thin', color='D5D9E0'); brd = Border(bottom=thin)
DEC = ['A definir', 'Anular', 'Liquidar e pagar', 'Liquidar', 'Cancelar RP', 'Justificar RPNP', 'Aguardar entrega', 'Manter (convênio vigente)']
BLOCOS = [('rp', '1-Restos a pagar'), ('m100', '2-Até R$ 100'), ('f73', '3-Fonte 73'), ('out', '4-Outras fontes')]
COLS = [('Empenho / RP', 13), ('Grupo', 26), ('Fonte', 7), ('Ação', 7), ('Natureza', 10), ('Item', 8), ('Descrição', 40), ('Credor', 34), ('Situação do saldo', 16), ('Saldo (R$)', 15), ('Decisão', 24)]
HR = 4
wb = Workbook(); res = wb.active; res.title = 'Resumo'
order = {'f73': ['Capital', 'Serviço continuado', 'Faturas e guias (SOFi direta)', 'Material de consumo', 'Manutenção pontual', 'Eventos', 'Outros']}
ranges = {}
for key, name in BLOCOS:
    ws = wb.create_sheet(name)
    rows = [r for r in B if r['bloco'] == key]
    go = order.get(key)
    rows.sort(key=lambda r: ((go.index(r['grupo']) if r['grupo'] in go else 99) if go else r['grupo'], -r['saldo']))
    ws['A1'] = name[2:] + ' – fechamento 2026 (SOFi/CPE)'; ws['A1'].font = f_title
    ws['A2'] = 'Posição de 10/12/2026 (95›04, 95›05, 95›06, 95›07 e extratos). Sem diárias. Coluna amarela: escolha a decisão na lista.'; ws['A2'].font = f_sub
    for c, (h, w) in enumerate(COLS, 1):
        x = ws.cell(HR, c, h); x.font = f_head; x.fill = fill_head; x.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center')
        ws.column_dimensions[L(c)].width = w
    ws.row_dimensions[HR].height = 30
    r0 = HR + 1
    for i, r in enumerate(rows):
        n = r0 + i
        num = (str(r['ano']) + '/' + r['num']) if r['tipo'] == 'RP' else r['num']
        vals = [num, r['grupo'], r['fonte'], r['acao'], r['nat'], r['item'], r['desc'], r['credor'], r['kind'], r['saldo'], r.get('decisao', 'A definir')]
        for c, v in enumerate(vals, 1):
            x = ws.cell(n, c, v); x.font = f_norm; x.border = brd; x.alignment = Alignment(vertical='top', wrap_text=c in (7, 8))
        ws.cell(n, 10).number_format = '#,##0.00'; ws.cell(n, 10).font = f_bold
        ws.cell(n, 11).fill = fill_in; ws.cell(n, 11).font = f_in
    rN = r0 + len(rows) - 1; t = rN + 1
    ws.cell(t, 7, 'TOTAL').font = f_bold
    ws.cell(t, 10, f'=SUBTOTAL(109,J{r0}:J{rN})').font = f_bold; ws.cell(t, 10).number_format = '#,##0.00'
    ws.cell(t, 8, f'=SUBTOTAL(103,A{r0}:A{rN})&" itens (filtrados)"').font = f_sub
    ws.freeze_panes = ws.cell(r0, 2); ws.auto_filter.ref = f'A{HR}:K{rN}'
    dv = DataValidation(type='list', formula1='"' + ','.join(DEC) + '"', allow_blank=True, showErrorMessage=True)
    ws.add_data_validation(dv); dv.add(f'K{r0}:K{rN}')
    ws.sheet_view.zoomScale = 95
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = f'{HR}:{HR}'
    ranges[name] = (r0, rN)

res['A1'] = 'Fechamento 2026 – SOFi/CPE'; res['A1'].font = f_title
res['A2'] = 'Posição de 10/12/2026 · sem diárias · os números recalculam sozinhos com a decisão escolhida em cada aba.'; res['A2'].font = f_sub
hd = ['Aba', 'Itens', 'Saldo (R$)'] + DEC
for c, h in enumerate(hd, 1):
    x = res.cell(4, c, h); x.font = f_head; x.fill = fill_head; x.alignment = Alignment(wrap_text=True, horizontal='center', vertical='center')
res.row_dimensions[4].height = 32
for i, (key, name) in enumerate(BLOCOS):
    r0, rN = ranges[name]; n = 5 + i; q = f"'{name}'!"
    res.cell(n, 1, name[2:]); res.cell(n, 2, f'=COUNTA({q}A{r0}:A{rN})')
    res.cell(n, 3, f'=SUM({q}J{r0}:J{rN})'); res.cell(n, 3).number_format = '#,##0.00'
    for j, d in enumerate(DEC):
        res.cell(n, 4 + j, f'=COUNTIF({q}K{r0}:K{rN},"{d}")')
    for c in range(1, 4 + len(DEC)): res.cell(n, c).font = f_bold if c in (1, 3) else f_norm
tn = 9; res.cell(tn, 1, 'TOTAL')
for c in range(2, 4 + len(DEC)):
    res.cell(tn, c, f'=SUM({L(c)}5:{L(c)}8)'); res.cell(tn, c).number_format = '#,##0.00' if c == 3 else '0'
for c in range(1, 4 + len(DEC)): res.cell(tn, c).font = f_bold; res.cell(tn, c).border = Border(top=Side(style='medium'))
res['A11'] = 'Prazos do fechamento'; res['A11'].font = f_bold
for c, h in enumerate(['Data', 'O que vence', 'Dias até a data'], 1):
    x = res.cell(12, c, h); x.font = f_head; x.fill = fill_head
P = [('2026-12-11', 'Anular saldos insubsistentes; pedir crédito complementar e manutenção de saldo ocioso (IC 01/2026, itens 3.1 e 3.3)'),
     ('2026-12-15', 'Gestor manifesta ao EMPM e empenha; saldo ocioso sem justificativa é recolhido (Memorando 600.522.2/2026-EMPM)'),
     ('2026-12-22', 'Compras com recursos de convênio via DAL (Informativo 11/2026-DF)'),
     ('2026-12-29', 'Última OP até 12h, DAE do IRRF e pagamentos de convênio de entrada; fonte 73 fecha em 2026'),
     ('2026-12-31', 'Limite para empenho, reforço e liquidação'),
     ('2027-01-15', 'Relatório dos itens I, IV e V (saldos de 31/12/2026) à DF/2'),
     ('2027-04-30', 'Prazo para liquidar RPNP de 2026')]
for i, (iso, t) in enumerate(P):
    n = 13 + i; res.cell(n, 1, dt.date.fromisoformat(iso)).number_format = 'dd/mm/yyyy'; res.cell(n, 2, t); res.cell(n, 3, f'=A{n}-TODAY()')
    for c in (1, 2, 3): res.cell(n, c).font = f_norm
    res.cell(n, 3).alignment = Alignment(horizontal='center')
res.conditional_formatting.add('C13:C19', CellIsRule(operator='between', formula=['0', '2'], fill=PatternFill('solid', bgColor='F8D7D3')))
res.conditional_formatting.add('C13:C19', CellIsRule(operator='between', formula=['3', '7'], fill=PatternFill('solid', bgColor='FBEFD2')))
res['A21'] = 'Como usar'; res['A21'].font = f_bold
for i, t in enumerate(['Em cada aba, escolha a Decisão (coluna amarela) na lista. O Resumo conta as decisões sozinho.',
                       'As decisões já preenchidas são sugestões; troque quando precisar. O filtro de cada aba recalcula o TOTAL.',
                       'Fonte 73 = convênio PRF (termina em 05/01/2027): tudo deve ser finalizado em 2026.']):
    res.cell(22 + i, 1, t).font = f_norm
widths = (26, 10, 18) + (14,) * len(DEC)
for c, w in enumerate(widths, 1): res.column_dimensions[L(c)].width = w
res.sheet_view.showGridLines = False
wb.save('fechamento-2026-cpe.xlsx')
