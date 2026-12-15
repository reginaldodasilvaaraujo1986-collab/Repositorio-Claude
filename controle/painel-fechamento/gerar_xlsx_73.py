import csv, json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

SAIDA = sys.argv[1]
base = json.load(open('controle/painel-fechamento/base.json', encoding='utf-8'))
ant = {x['num']: x for x in base if x['fonte'] == '73.1' and x['tipo'] == 'Empenho'}
rps = [x for x in base if x['fonte'] == '73.1' and x['tipo'] != 'Empenho']
NOME = {'15': 'Diárias', '30': 'Material de consumo', '37': 'Locação de mão de obra (limpeza)', '39': 'Outros serviços de terceiros PJ',
        '40': 'Serviços de TIC', '47': 'Obrigações tributárias (resíduos)', '52': 'Equipamentos e material permanente'}
DESC = {x['item']: x['desc'] for x in ant.values()}
DESC.update({'15.01': 'Diárias – militar', '52.14': 'Mobiliário', '30.18': 'Item 30.18', '30.99': 'Item 30.99'})
NOTAS = {'4442': 'Liquidado 17.000,00 em 14/12 (ret. 850,00); faltam 34.000,00', '2936': 'Reforço 199,97 em 14/12 = parcela de dezembro',
         '886': 'Liquidação nova de 42.283,26; mês a confirmar', '1879': 'Caiu de 27.130,50 em 10/12 (conferir)', '1339': 'Caiu de 32.577,26 em 10/12 (conferir)'}
L = []
for r in csv.DictReader(open('controle/encerramento-2026/empenhos-fonte73-15-12-2026.csv', encoding='utf-8'), delimiter=';'):
    L.append(dict(num=int(r['empenho']), data=r['data'], item=r['elemento_item'],
                  emp=float(r['empenhado'].replace(',', '.')), saldo=float(r['saldo'].replace(',', '.'))))
L.sort(key=lambda x: (x['item'], -x['saldo']))

AZ = PatternFill('solid', fgColor='1F3A5F'); CZ = PatternFill('solid', fgColor='E8EDF3')
BR = Font(color='FFFFFF', bold=True); N = Font(bold=True)
fin = Side(style='thin', color='BBBBBB'); BORD = Border(left=fin, right=fin, top=fin, bottom=fin)
MONEY = '#,##0.00'

def cab(ws, row, titulos, larg):
    for i, t in enumerate(titulos, 1):
        c = ws.cell(row=row, column=i, value=t); c.fill = AZ; c.font = BR; c.border = BORD
        c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = larg[i - 1]

wb = Workbook()
# --- Empenhos
we = wb.active; we.title = 'Empenhos'
cab(we, 1, ['Empenho', 'Data', 'Elemento', 'Item', 'Descrição do item', 'Natureza', 'Empenhado (R$)', 'Saldo a liquidar (R$)', 'Credor (se conhecido)', 'Observação'],
    [10, 8, 10, 9, 38, 10, 16, 18, 36, 52])
for k, x in enumerate(L, 2):
    el = x['item'][:2]; a = ant.get(str(x['num']))
    obs = NOTAS.get(str(x['num']), 'novo desde 10/12' if (not a and el != '15') else '')
    row = [x['num'], x['data'], int(el), x['item'], DESC.get(x['item'], '—'), 'Capital' if el == '52' else 'Custeio', x['emp'], x['saldo'], (a['credor'] if a else '') or '', obs]
    for i, v in enumerate(row, 1):
        c = we.cell(row=k, column=i, value=v); c.border = BORD
        if i in (7, 8): c.number_format = MONEY
n = len(L) + 1
we.cell(row=n + 1, column=6, value='Total').font = N
for col in (7, 8):
    c = we.cell(row=n + 1, column=col, value=f'=SUBTOTAL(109,{get_column_letter(col)}2:{get_column_letter(col)}{n})'); c.font = N; c.number_format = MONEY; c.fill = CZ
we.auto_filter.ref = f'A1:J{n}'; we.freeze_panes = 'A2'

# --- Restos a pagar (juntos)
wr = wb.create_sheet('Restos a pagar')
cab(wr, 1, ['RP', 'Item', 'Descrição', 'Credor', 'A liquidar (R$)', 'Liquidado a pagar (R$)', 'Decisão'], [26, 8, 40, 44, 16, 20, 40])
DEC = {'RP-2024-7133-pagar': 'Pagar OP até 29/12 às 12h', 'RP-2024-7133': 'Liquidar e pagar até 29/12 ou cancelar', 'RP-2025-4029': 'Liquidar e pagar até 29/12 ou cancelar',
       'RP-2025-5560': 'Cancelar se não houver fatura pendente', 'RP-2023-2568': 'Cancelar (cobrar da seção)', 'RP-2025-4028': 'Cancelar (cobrar da seção)'}
ordem = ['RP-2024-7133', 'RP-2024-7133-pagar', 'RP-2025-4029', 'RP-2025-5560', 'RP-2023-2568', 'RP-2025-4028']
for k, id_ in enumerate(ordem, 2):
    x = next(r for r in rps if r['id'] == id_); pag = id_.endswith('-pagar')
    nome = id_.replace('RP-', 'RP ').replace('-pagar', '').replace('-', '/')
    row = [nome, '40.04' if x['item'] == '?' else x['item'], x['desc'][:60], (x['credor'] or '')[:60], None if pag else x['saldo'], x['saldo'] if pag else None, DEC[id_]]
    for i, v in enumerate(row, 1):
        c = wr.cell(row=k, column=i, value=v); c.border = BORD
        if i in (5, 6): c.number_format = MONEY
t = len(ordem) + 2
wr.cell(row=t, column=4, value='Total').font = N
for col in (5, 6):
    c = wr.cell(row=t, column=col, value=f'=SUM({get_column_letter(col)}2:{get_column_letter(col)}{t-1})'); c.font = N; c.number_format = MONEY; c.fill = CZ
wr.freeze_panes = 'A2'

# --- Resumo por elemento (formulas)
ws = wb.create_sheet('Resumo', 0)
ws['A1'] = 'Fonte 73.1 (PRF) – empenhos em aberto, CPE UE 1250057'; ws['A1'].font = Font(bold=True, size=13)
ws['A2'] = 'Posição SIAFI 95›04 de 15/12/2026 (conferida) · RPs: 95›07 de 15/12/2026 · Última OP: 29/12/2026 às 12h'
cab(ws, 4, ['Elemento', 'Nome', 'Natureza', 'Qtde', 'Empenhado (R$)', 'Saldo a liquidar (R$)'], [11, 40, 12, 8, 18, 22])
els = sorted({x['item'][:2] for x in L})
for k, el in enumerate(els, 5):
    ws.cell(row=k, column=1, value=int(el)); ws.cell(row=k, column=2, value=NOME[el]); ws.cell(row=k, column=3, value='Capital' if el == '52' else 'Custeio')
    ws.cell(row=k, column=4, value=f'=COUNTIF(Empenhos!$C$2:$C${n},A{k})')
    ws.cell(row=k, column=5, value=f'=SUMIF(Empenhos!$C$2:$C${n},A{k},Empenhos!$G$2:$G${n})').number_format = MONEY
    ws.cell(row=k, column=6, value=f'=SUMIF(Empenhos!$C$2:$C${n},A{k},Empenhos!$H$2:$H${n})').number_format = MONEY
    for i in range(1, 7): ws.cell(row=k, column=i).border = BORD
fim = 4 + len(els); tr = fim + 1
ws.cell(row=tr, column=2, value='Total dos empenhos').font = N
for col, f in ((4, f'=SUM(D5:D{fim})'), (5, f'=SUM(E5:E{fim})'), (6, f'=SUM(F5:F{fim})')):
    c = ws.cell(row=tr, column=col, value=f); c.font = N; c.fill = CZ
    if col > 4: c.number_format = MONEY
r2 = tr + 2
ws.cell(row=r2, column=2, value='Capital (elemento 52)'); ws.cell(row=r2, column=6, value=f'=SUMIF(C5:C{fim},"Capital",F5:F{fim})').number_format = MONEY
ws.cell(row=r2 + 1, column=2, value='Custeio (demais elementos, com diárias)'); ws.cell(row=r2 + 1, column=6, value=f'=SUMIF(C5:C{fim},"Custeio",F5:F{fim})').number_format = MONEY
ws.cell(row=r2 + 2, column=2, value='Diárias (15.01) incluídas acima'); ws.cell(row=r2 + 2, column=6, value=f'=F{5}').number_format = MONEY
r3 = r2 + 4
ws.cell(row=r3, column=2, value='Restos a pagar da 73 – a liquidar').font = N; ws.cell(row=r3, column=6, value=f"='Restos a pagar'!E{t}").number_format = MONEY
ws.cell(row=r3 + 1, column=2, value='Restos a pagar da 73 – liquidado a pagar').font = N; ws.cell(row=r3 + 1, column=6, value=f"='Restos a pagar'!F{t}").number_format = MONEY
ws.cell(row=r3 + 2, column=2, value='Liquidado a pagar dos empenhos (14/12, conferir)').font = N; ws.cell(row=r3 + 2, column=6, value=483204.82).number_format = MONEY
ws.cell(row=r3 + 4, column=2, value='Filtre a aba Empenhos pela coluna Elemento para ver a lista de cada elemento.')
wb.save(SAIDA); print('ok')
