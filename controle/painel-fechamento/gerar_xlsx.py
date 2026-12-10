import json, datetime as dt
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule, CellIsRule
from openpyxl.utils import get_column_letter as L

B = json.load(open('base.json'))
FN = 'Arial'
f_norm = Font(name=FN, size=10); f_bold = Font(name=FN, size=10, bold=True)
f_head = Font(name=FN, size=10, bold=True, color='FFFFFF'); f_in = Font(name=FN, size=10, color='0000FF')
f_title = Font(name=FN, size=14, bold=True); f_sub = Font(name=FN, size=9, color='666666')
fill_head = PatternFill('solid', fgColor='1A1E25'); fill_in = PatternFill('solid', fgColor='FFF9DB')
fill_grp = PatternFill('solid', fgColor='E9ECF1')
thin = Side(style='thin', color='D5D9E0'); brd = Border(bottom=thin)
DEC = ['A definir', 'Anular', 'Liquidar e pagar', 'Liquidar', 'Cancelar RP', 'Justificar RPNP', 'Aguardar entrega', 'Manter (convênio vigente)']
STA = ['Pendente', 'Em andamento', 'Resolvido']
QUEM = ['SOFi', 'SOFi + fiscal', 'Compras', 'Compras / almoxarifado', 'Fiscal', 'Fiscal / SOFi', 'Seção (cobrar)', 'SOFi (ordem da DF-2)', 'DF', 'Gestor / PM6']
BLOCOS = [('rp', '1-Restos a pagar'), ('m100', '2-Até R$ 100'), ('f73', '3-Fonte 73'), ('out', '4-Outras fontes')]
COLS = [('Empenho / RP', 13), ('Grupo', 24), ('Fonte', 7), ('Ação', 7), ('Natureza', 10), ('Item', 8), ('Descrição', 38), ('Credor', 30), ('Situação do saldo', 16),
        ('Saldo (R$)', 15), ('Decisão', 22), ('Status', 14), ('Última movimentação', 14), ('Tipo da movimentação', 26), ('Dias parado', 9), ('Alerta', 16),
        ('Prazo', 11), ('Dias até o prazo', 9), ('Quem resolve', 22), ('Observação', 60)]
HR = 4  # linha do cabeçalho
wb = Workbook()
res = wb.active; res.title = 'Resumo'
def d(iso): return dt.date.fromisoformat(iso) if iso else None
order = {'f73': ['Capital', 'Serviço continuado', 'Faturas e guias (SOFi direta)', 'Material de consumo', 'Manutenção pontual', 'Eventos', 'Outros']}
ranges = {}
for key, name in BLOCOS:
    ws = wb.create_sheet(name)
    rows = [r for r in B if r['bloco'] == key]
    go = order.get(key)
    rows.sort(key=lambda r: ((go.index(r['grupo']) if go and r['grupo'] in go else 0) if go else r['grupo'], -r['saldo']))
    ws['A1'] = name[2:] + ' – fechamento 2026 (SOFi/CPE)'; ws['A1'].font = f_title
    ws['A2'] = 'Posição de 10/12/2026 (95›04, 95›05, 95›06, 95›07). Sem diárias. Células amarelas: preencher. Dias parado e prazo são calculados com a data de hoje.'; ws['A2'].font = f_sub
    for c, (h, w) in enumerate(COLS, 1):
        x = ws.cell(HR, c, h); x.font = f_head; x.fill = fill_head; x.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center')
        ws.column_dimensions[L(c)].width = w
    ws.row_dimensions[HR].height = 32
    r0 = HR + 1
    for i, r in enumerate(rows):
        n = r0 + i
        num = (str(r['ano']) + '/' + r['num']) if r['tipo'] == 'RP' else r['num']
        vals = [num, r['grupo'], r['fonte'], r['acao'], r['nat'], r['item'], r['desc'], r['credor'], r['kind'], r['saldo'], r.get('decisao', 'A definir'), 'Pendente',
                d(r.get('mov')), r.get('movTipo', ''), None, None, d(r.get('prazo')), None, r.get('quem', ''), r.get('obs', '')]
        for c, v in enumerate(vals, 1):
            x = ws.cell(n, c, v); x.font = f_norm; x.border = brd; x.alignment = Alignment(vertical='top', wrap_text=c in (7, 8, 20))
        ws.cell(n, 15, f'=IF(M{n}="","",TODAY()-M{n})')
        ws.cell(n, 16, f'=IF(L{n}="Resolvido","ok",IF(M{n}="","sem data",IF(O{n}>90,"+90 dias parado",IF(O{n}>60,"atenção",""))))')
        ws.cell(n, 18, f'=IF(OR(Q{n}="",L{n}="Resolvido"),"",Q{n}-TODAY())')
        for c in (15, 16, 18): ws.cell(n, c).font = f_norm; ws.cell(n, c).alignment = Alignment(horizontal='center', vertical='top')
        ws.cell(n, 10).number_format = '#,##0.00'; ws.cell(n, 10).font = f_bold
        for c in (13, 17): ws.cell(n, c).number_format = 'dd/mm/yyyy'
        for c in (11, 12, 13, 14, 17, 19, 20): ws.cell(n, c).fill = fill_in; ws.cell(n, c).font = f_in
        ws.cell(n, 20).alignment = Alignment(wrap_text=True, vertical='top')
    rN = r0 + len(rows) - 1
    t = rN + 1
    ws.cell(t, 7, 'TOTAL').font = f_bold; ws.cell(t, 10, f'=SUBTOTAL(109,J{r0}:J{rN})').font = f_bold; ws.cell(t, 10).number_format = '#,##0.00'
    ws.cell(t, 8, f'=SUBTOTAL(103,A{r0}:A{rN})&" itens (filtrados)"').font = f_sub
    ws.freeze_panes = ws.cell(r0, 2); ws.auto_filter.ref = f'A{HR}:{L(len(COLS))}{rN}'
    for rng, lst in ((f'K{r0}:K{rN}', DEC), (f'L{r0}:L{rN}', STA), (f'S{r0}:S{rN}', QUEM)):
        dv = DataValidation(type='list', formula1='"' + ','.join(lst) + '"', allow_blank=True, showErrorMessage=(rng[0] != 'S'))
        ws.add_data_validation(dv); dv.add(rng)
    dvd = DataValidation(type='date', operator='greaterThan', formula1='36526', allow_blank=True, showErrorMessage=True, error='Digite uma data (dd/mm/aaaa).')
    ws.add_data_validation(dvd); dvd.add(f'M{r0}:M{rN}'); dvd.add(f'Q{r0}:Q{rN}')
    red = PatternFill('solid', bgColor='F8D7D3'); amb = PatternFill('solid', bgColor='FBEFD2'); grn = PatternFill('solid', bgColor='E0F0D8')
    ws.conditional_formatting.add(f'A{r0}:T{rN}', FormulaRule(formula=[f'$L{r0}="Resolvido"'], fill=grn))
    ws.conditional_formatting.add(f'O{r0}:P{rN}', FormulaRule(formula=[f'AND($L{r0}<>"Resolvido",ISNUMBER($O{r0}),$O{r0}>90)'], fill=red, font=Font(name=FN, bold=True, color='B3261E')))
    ws.conditional_formatting.add(f'O{r0}:P{rN}', FormulaRule(formula=[f'AND($L{r0}<>"Resolvido",$M{r0}="")'], fill=amb))
    ws.conditional_formatting.add(f'Q{r0}:R{rN}', FormulaRule(formula=[f'AND($L{r0}<>"Resolvido",ISNUMBER($R{r0}),$R{r0}<=2)'], fill=red, font=Font(name=FN, bold=True, color='B3261E')))
    ws.conditional_formatting.add(f'Q{r0}:R{rN}', FormulaRule(formula=[f'AND($L{r0}<>"Resolvido",ISNUMBER($R{r0}),$R{r0}>2,$R{r0}<=7)'], fill=amb))
    ws.sheet_view.zoomScale = 90
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = f'{HR}:{HR}'
    ranges[name] = (r0, rN)

# ---- Resumo ----
res['A1'] = 'Fechamento 2026 – SOFi/CPE'; res['A1'].font = f_title
res['A2'] = 'Posição de 10/12/2026 · sem diárias · os números abaixo recalculam sozinhos com o que você marcar nas abas.'; res['A2'].font = f_sub
hd = ['Aba', 'Itens', 'Saldo (R$)', 'Pendentes', 'Em andamento', 'Resolvidos', '% resolvido', 'Itens sem data de mov.', 'Itens +90 dias parados']
for c, h in enumerate(hd, 1):
    x = res.cell(4, c, h); x.font = f_head; x.fill = fill_head; x.alignment = Alignment(wrap_text=True, horizontal='center', vertical='center')
res.row_dimensions[4].height = 32
for i, (key, name) in enumerate(BLOCOS):
    r0, rN = ranges[name]; n = 5 + i; q = f"'{name}'!"
    res.cell(n, 1, name[2:])
    res.cell(n, 2, f'=COUNTA({q}A{r0}:A{rN})')
    res.cell(n, 3, f'=SUM({q}J{r0}:J{rN})'); res.cell(n, 3).number_format = '#,##0.00'
    res.cell(n, 4, f'=COUNTIF({q}L{r0}:L{rN},"Pendente")+COUNTIF({q}L{r0}:L{rN},"")')
    res.cell(n, 5, f'=COUNTIF({q}L{r0}:L{rN},"Em andamento")')
    res.cell(n, 6, f'=COUNTIF({q}L{r0}:L{rN},"Resolvido")')
    res.cell(n, 7, f'=IF(B{n}=0,0,F{n}/B{n})'); res.cell(n, 7).number_format = '0%'
    res.cell(n, 8, f'=COUNTIFS({q}M{r0}:M{rN},"",{q}L{r0}:L{rN},"<>Resolvido")')
    res.cell(n, 9, f'=COUNTIFS({q}O{r0}:O{rN},">90",{q}L{r0}:L{rN},"<>Resolvido")')
    for c in range(1, 10): res.cell(n, c).font = f_bold if c in (1, 3) else f_norm
tn = 9
res.cell(tn, 1, 'TOTAL')
for c in (2, 3, 4, 5, 6, 8, 9):
    res.cell(tn, c, f'=SUM({L(c)}5:{L(c)}8)'); res.cell(tn, c).number_format = '#,##0.00' if c == 3 else '0'
res.cell(tn, 7, f'=IF(B{tn}=0,0,F{tn}/B{tn})'); res.cell(tn, 7).number_format = '0%'
for c in range(1, 10): res.cell(tn, c).font = f_bold; res.cell(tn, c).border = Border(top=Side(style='medium'))
res['A9'].fill = fill_grp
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
    n = 13 + i; res.cell(n, 1, d(iso)).number_format = 'dd/mm/yyyy'; res.cell(n, 2, t); res.cell(n, 3, f'=A{n}-TODAY()')
    for c in (1, 2, 3): res.cell(n, c).font = f_norm
    res.cell(n, 3).alignment = Alignment(horizontal='center')
res.conditional_formatting.add('C13:C19', CellIsRule(operator='between', formula=['0', '2'], fill=PatternFill('solid', bgColor='F8D7D3')))
res.conditional_formatting.add('C13:C19', CellIsRule(operator='between', formula=['3', '7'], fill=PatternFill('solid', bgColor='FBEFD2')))
res['A21'] = 'Como usar'; res['A21'].font = f_bold
use = ['Preencha só as células amarelas: Decisão, Status, Última movimentação, Tipo da movimentação, Prazo, Quem resolve e Observação.',
       'Dias parado = hoje menos a última movimentação. Acima de 90 dias fica vermelho (Dec. 37.924/96: empenho 90 dias sem movimento é anulado). Sem data fica âmbar.',
       'A data da última movimentação vem do extrato 95›01 (empenho) ou 95›06 (RP). Onde está em branco, ainda falta o extrato.',
       'As decisões e prazos já preenchidos são sugestões; troque quando precisar. O filtro de cada aba recalcula o TOTAL (SUBTOTAL).',
       'Fonte 73 = convênio PRF (termina em 05/01/2027): tudo deve ser finalizado em 2026. RP após a vigência: confirmar com a DF4.',
       'Exemplo de preenchimento: Decisão "Anular", Status "Resolvido", Última movimentação 10/12/2026, Tipo "Anulação (51›05)".']
for i, t in enumerate(use): res.cell(22 + i, 1, t).font = f_norm
for c, w in zip('ABCDEFGHI', (26, 12, 18, 12, 14, 12, 12, 16, 16)): res.column_dimensions[c].width = w
res.column_dimensions['B'].width = 14
res.sheet_view.showGridLines = False
wb.save('fechamento-2026-cpe.xlsx')
print('ok', {n: ranges[n] for n in ranges})
