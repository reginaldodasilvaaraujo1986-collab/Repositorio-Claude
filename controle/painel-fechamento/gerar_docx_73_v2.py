# Documento "Empenhos em aberto - fonte 73" (posicao 15/12/2026), por elemento-item.
import json, csv, sys
from collections import OrderedDict
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SAIDA = sys.argv[1]
br = lambda v: f"{v:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')
base = json.load(open('controle/painel-fechamento/base.json', encoding='utf-8'))
ant = {x['num']: x for x in base if x['fonte'] == '73.1' and x['tipo'] == 'Empenho'}
rps = [x for x in base if x['fonte'] == '73.1' and x['tipo'] != 'Empenho']
DESC = {x['item']: x['desc'] for x in ant.values()}
DESC.update({'15.01': 'Diárias – militar', '30.18': 'Item 30.18 (conferir no Classificador)', '30.99': 'Item 30.99 (conferir no Classificador)',
             '30.13': 'Item 30.13 (fora do PARO)', '52.14': 'Mobiliário', '52.25': 'Item 52.25 (fora do PARO)', '52.10': 'Item 52.10 (fora do PARO)'})
NOMEELEM = {'15': '15 – Diárias', '30': '30 – Material de consumo', '37': '37 – Locação de mão de obra', '39': '39 – Outros serviços de terceiros PJ',
            '40': '40 – Serviços de TIC', '47': '47 – Obrigações tributárias e contributivas', '52': '52 – Equipamentos e material permanente (capital)'}
NOTAS = {'4442': 'Liquidado 17.000,00 em 14/12 (ret. 850,00); faltam 34.000,00', '2936': 'Reforço 199,97 em 14/12 = parcela de dezembro (202,90)',
         '886': 'Liquidação nova de 42.283,26; saldo 23.926,51 (mês a confirmar)', '1879': 'Caiu de 27.130,50 em 10/12 (conferir extrato)',
         '1339': 'Caiu de 32.577,26 em 10/12 (conferir extrato)'}
L = []
for r in csv.DictReader(open('controle/encerramento-2026/empenhos-fonte73-15-12-2026.csv', encoding='utf-8'), delimiter=';'):
    L.append(dict(num=r['empenho'], data=r['data'][:5], item=r['elemento_item'],
                  emp=float(r['empenhado'].replace(',', '.')), saldo=float(r['saldo'].replace(',', '.'))))
tot_e = sum(x['emp'] for x in L); tot_s = sum(x['saldo'] for x in L)
dia = [x for x in L if x['item'] == '15.01']; sd = [x for x in L if x['item'] != '15.01']
assert len(L) == 72 and abs(tot_e - 5062098.56) < .005 and abs(tot_s - 2130169.06) < .005

doc = Document(); sec = doc.sections[0]
sec.orientation = WD_ORIENT.LANDSCAPE; sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
sec.left_margin = sec.right_margin = Cm(1.5); sec.top_margin = sec.bottom_margin = Cm(1.4)
doc.styles['Normal'].font.name = 'Calibri'; doc.styles['Normal'].font.size = Pt(9.5)
def shade(c, cor):
    p = c._tc.get_or_add_tcPr(); s = OxmlElement('w:shd'); s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), cor); p.append(s)
def tabela(cab, linhas, larg, total=None, dir_=(), negrito=()):
    t = doc.add_table(rows=1, cols=len(cab)); t.style = 'Table Grid'; t.autofit = False
    for i, c in enumerate(cab):
        e = t.rows[0].cells[i]; e.text = ''; shade(e, '1F3A5F'); r = e.paragraphs[0].add_run(c); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = RGBColor(255, 255, 255)
    for k, l in enumerate(linhas):
        cs = t.add_row().cells
        for i, v in enumerate(l):
            cs[i].text = ''; p = cs[i].paragraphs[0]; r = p.add_run(str(v)); r.font.size = Pt(9); r.bold = k in negrito
            if k in negrito: shade(cs[i], 'E8EDF3')
            if i in dir_: p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if total:
        cs = t.add_row().cells
        for i, v in enumerate(total):
            cs[i].text = ''; shade(cs[i], 'D5DEEA'); p = cs[i].paragraphs[0]; r = p.add_run(str(v)); r.bold = True; r.font.size = Pt(9)
            if i in dir_: p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); t._tbl.tblPr.append(lay)
    for i, w in enumerate(larg): t.columns[i].width = Cm(w)
    for row in t.rows:
        for i, w in enumerate(larg): row.cells[i].width = Cm(w)
def h(t, n=1):
    p = doc.add_heading(t, level=n)
    for r in p.runs: r.font.color.rgb = RGBColor(0x1F, 0x3A, 0x5F)
def par(t, b=False, sz=9.5):
    p = doc.add_paragraph(); r = p.add_run(t); r.bold = b; r.font.size = Pt(sz)

doc.add_heading('Empenhos em aberto – fonte 73.1 (PRF), por elemento', 0)
par('CPE – UE 1250057 · SOFi · Fechamento do exercício 2026 · Ação 4374 · Posição SIAFI 95›04 (GC44) de 15/12/2026, conferida: 72 empenhos, empenhado R$ 5.062.098,56, saldo R$ 2.130.169,06.', sz=9)
par('O convênio PMMG x PRF (nº SIAFI 9210809) termina em 05/01/2027 e será feito um novo: tudo da fonte 73 deve ser empenhado, liquidado e pago em 2026 (última OP: 29/12 às 12h).', sz=9)

h('1. Resumo', 1)
tabela(['Bloco', 'Qtde', 'Valor (R$)', 'Observação'], [
    ['Empenhos com saldo, sem diárias', len(sd), br(sum(x['saldo'] for x in sd)), 'Liquidar até 31/12; OP até 29/12 às 12h'],
    ['Diárias (15.01) com saldo', len(dia), br(sum(x['saldo'] for x in dia)), 'Diárias não anuladas até 31/12 são canceladas automaticamente'],
    ['Total da tela 95›04', len(L), br(tot_s), 'Confere com o total da tela'],
    ['Liquidado a pagar (14/12)', '—', br(483204.82), 'OP até 29/12 às 12h; Ticket 420.655,75'],
    ['RPs da 73: saldo a liquidar', 5, br(200709.49), 'Liquidar e pagar até 29/12 ou cancelar'],
    ['RP 2024/7133: liquidado a pagar', 1, br(246350.00), 'OP até 29/12 às 12h (IRRF 4,8%)'],
], [9, 2, 4, 11.2], dir_=(1, 2), negrito=(2,))

h('2. Saldo por elemento', 1)
ELEMS = list(OrderedDict.fromkeys(x['item'][:2] for x in sorted(L, key=lambda x: x['item'])))
CAP = {'52': 'Capital'}
linhas = []
for el in ELEMS:
    sub = [x for x in L if x['item'][:2] == el]
    linhas.append([NOMEELEM[el], CAP.get(el, 'Custeio'), len(sub), br(sum(x['emp'] for x in sub)), br(sum(x['saldo'] for x in sub))])
tabela(['Elemento', 'Natureza', 'Qtde', 'Empenhado (R$)', 'Saldo a liquidar (R$)'], linhas, [11, 3, 2, 5.5, 5.7],
       total=['Total', '', len(L), br(tot_e), br(tot_s)], dir_=(2, 3, 4))
cap = sum(x['saldo'] for x in L if x['item'][:2] == '52'); cus = tot_s - cap
par(f'Capital (elemento 52): R$ {br(cap)} · Custeio (demais elementos, inclusive diárias): R$ {br(cus)}.', sz=9)

h('2.1 Restos a pagar da 73, por elemento', 1)
RI = {'RP-2025-5560': ('40.04', 'Serviços de telecomunicação (TIM)')}
agr = OrderedDict()
for x in sorted(rps, key=lambda x: (x['item'] if x['item'] != '?' else '40.04')):
    it, ds = RI.get(x['id'], (x['item'], x['desc'][:45]))
    a_ = agr.setdefault(it[:2], dict(rp=[], liq=0.0, pag=0.0))
    a_['rp'].append(x['id'].replace('RP-', '').replace('-pagar', '').replace('-', '/') + f' ({it})')
    if x['id'].endswith('-pagar'): a_['pag'] += x['saldo']
    else: a_['liq'] += x['saldo']
lin = [[NOMEELEM[el], CAP.get(el, 'Custeio'), ', '.join(dict.fromkeys(a_['rp'])), br(a_['liq']), br(a_['pag'])] for el, a_ in agr.items()]
tl = sum(a_['liq'] for a_ in agr.values()); tp = sum(a_['pag'] for a_ in agr.values())
tabela(['Elemento', 'Natureza', 'RP (item)', 'A liquidar (R$)', 'Liquidado a pagar (R$)'], lin, [8, 2.4, 8.3, 4.2, 4.3],
       total=['Total', '', '', br(tl), br(tp)], dir_=(3, 4))
par(f'Empenhos do exercício (saldo) + RPs a liquidar = R$ {br(tot_s + tl)}; liquidado a pagar dos RPs = R$ {br(tp)}.', sz=9)
doc.add_page_break(); h('3. Empenhos por elemento', 1)
for el in ELEMS:
    sub = sorted([x for x in L if x['item'][:2] == el], key=lambda x: (x['item'], -x['saldo']))
    h(f"{NOMEELEM[el]} – {CAP.get(el, 'Custeio')} ({len(sub)} empenhos, saldo {br(sum(x['saldo'] for x in sub))})", 2)
    lin = []
    for x in sub:
        a_ = ant.get(x['num']); cred = (a_['credor'] if a_ else '') or '—'
        if a_ and abs(a_['saldo'] - x['saldo']) > .005: var = f"era {br(a_['saldo'])} em 10/12"
        elif not a_ and el != '15': var = 'novo desde 10/12'
        else: var = ''
        lin.append([x['num'], x['item'], DESC.get(x['item'], '—')[:40], x['data'], br(x['emp']), br(x['saldo']), cred[:34], NOTAS.get(x['num'], var)[:60]])
    tabela(['Empenho', 'Item', 'Descrição do item', 'Data', 'Empenhado (R$)', 'Saldo (R$)', 'Credor (se conhecido)', 'Mudança'], lin,
           [1.7, 1.4, 5.1, 1.5, 2.9, 2.9, 4.6, 6.5], total=['', '', '', 'Subtotal', '', br(sum(x['saldo'] for x in sub)), '', ''], dir_=(4, 5))
    par('', sz=4)

h('4. O que mudou desde 10/12', 1)
for t_ in ['CONFERIDO no extrato/resumo de 15/12: 1804 (eventos, MEI) foi liquidado por inteiro em 14/12 (liq. 3, 69.989,63); saldo zero; falta a OP até 29/12 às 12h.',
           'CONFERIDO: 4442 (Galfi, 39.22) liquidado 17.000,00 em 14/12 com retenção de 850,00; restam 34.000,00 (conferir se há mais medições até 31/12).',
           'CONFERIDO: 2936 (Elevtech, 39.21) reforço de 199,97 em 14/12 para a parcela de dezembro; liquidar com a NF de dezembro e pagar até 29/12.',
           'CONFERIDO: 886 (Master Clean, 37.01) liquidação nova de 42.283,26 (líquido 36.939,74, retenções 5.343,52); saldo 23.926,51; confirmar se a liquidação foi de nov. ou dez.',
           'A CONFERIR: 1879 (39.21) caiu 1.933,20 e 1339 (estagiários) caiu 1.063,16 desde 10/12.',
           'Novos: 4567 (30.18, 7.987,68, de 10/12) e 4691 (30.99, 6.200,00, de 15/12) e 18 empenhos de diárias.']:
    doc.add_paragraph(t_, style='List Bullet')

h('5. Liquidações novas a pagar (conferir se já entraram nos 483.204,82 de 14/12)', 1)
tabela(['Empenho', 'Item', 'Data', 'Bruto (R$)', 'Retenção (R$)', 'Observação'], [
    ['1804', '39.55', '14/12', br(69989.63), '—', 'Eventos (MEI); OP até 29/12 às 12h'],
    ['4442', '39.22', '14/12', br(17000.00), br(850.00), 'Galfi; IRRF 4,8% na OP; ISS retido a recolher até 29/12'],
    ['886', '37.01', 'após 10/12', br(42283.26), br(5343.52), 'Master Clean; INSS 11% vence dia 20; ISS a recolher'],
], [2, 1.6, 2.4, 3.6, 3.6, 12.8], dir_=(3, 4))
par('')
h('6. Restos a pagar na fonte 73', 1)
DEC = {'RP-2024-7133-pagar': 'Pagar OP até 29/12 às 12h', 'RP-2024-7133': 'Liquidar e pagar até 29/12 ou cancelar', 'RP-2025-4029': 'Liquidar e pagar até 29/12 ou cancelar',
       'RP-2025-5560': 'Cancelar se não houver fatura pendente', 'RP-2023-2568': 'Cancelar (cobrar da seção)', 'RP-2025-4028': 'Cancelar (cobrar da seção)'}
tabela(['RP', 'Item', 'Descrição', 'Credor', 'Valor (R$)', 'Decisão'],
       [[x['id'].replace('RP-', 'RP ').replace('-pagar', ' (liq. a pagar)').replace('-', '/'), ('40.04' if x['item'] == '?' else x['item']), x['desc'][:50], (x['credor'] or '—')[:55], br(x['saldo']), DEC.get(x['id'], x['decisao'])] for x in rps],
       [3.8, 1.5, 6.4, 6.6, 3, 5.4], dir_=(4,))
par('')
par('RPs da 73 conferidos no 95›07 (saldo de RP por ano origem) de 15/12/2026: GMIFP 3900731 e 4900731; soma a liquidar 200.709,49 e liquidado a pagar 246.350,00 (RP 2024/7133). Posição dos empenhos conferida com a tela 95›04 de 15/12/2026. Credor e descrição aparecem só onde já foram consultados no SIAFI.', sz=8.5)
doc.save(SAIDA); print('ok', len(sd), br(sum(x['saldo'] for x in sd)))
