# Gera o documento "Empenhos em aberto - fonte 73 (PRF)" a partir de base.json
import json, sys
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

SAIDA = sys.argv[1]
d = json.load(open('controle/painel-fechamento/base.json', encoding='utf-8'))
br = lambda v: f"{v:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')

emp = [x for x in d if x['fonte'] == '73.1' and x['tipo'] == 'Empenho']
rps = [x for x in d if x['fonte'] == '73.1' and x['tipo'] != 'Empenho']
grupos = [
    ('Capital (449052)', lambda x: x['bloco'] == 'f73' and x['grupo'] == 'Capital'),
    ('Serviço continuado (Ticket, limpeza, estagiários)', lambda x: x['grupo'] == 'Serviço continuado'),
    ('Faturas e guias (liquidar e pagar direto na SOFi)', lambda x: x['grupo'].startswith('Faturas')),
    ('Material de consumo (30.xx)', lambda x: x['grupo'] == 'Material de consumo'),
    ('Manutenção pontual (39.21 / 39.22)', lambda x: x['grupo'] == 'Manutenção pontual'),
    ('Eventos (39.55)', lambda x: x['grupo'] == 'Eventos'),
    ('Saldos até R$ 100,00 (anular)', lambda x: x['bloco'] == 'm100'),
]

doc = Document()
sec = doc.sections[0]
sec.orientation = WD_ORIENT.LANDSCAPE
sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
for m in ('left_margin', 'right_margin'): setattr(sec, m, Cm(1.5))
sec.top_margin = sec.bottom_margin = Cm(1.4)
st = doc.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(9.5)

def shade(cell, cor):
    tcPr = cell._tc.get_or_add_tcPr(); s = OxmlElement('w:shd')
    s.set(qn('w:val'), 'clear'); s.set(qn('w:color'), 'auto'); s.set(qn('w:fill'), cor); tcPr.append(s)

def tabela(cab, linhas, larg, total=None, alin_dir=()):
    t = doc.add_table(rows=1, cols=len(cab)); t.style = 'Table Grid'; t.autofit = False
    for i, c in enumerate(cab):
        cel = t.rows[0].cells[i]; cel.text = ''; shade(cel, '1F3A5F')
        r = cel.paragraphs[0].add_run(c); r.bold = True; r.font.size = Pt(9); r.font.color.rgb = RGBColor(255, 255, 255)
    for l in linhas:
        cels = t.add_row().cells
        for i, v in enumerate(l):
            cels[i].text = ''; p = cels[i].paragraphs[0]; r = p.add_run(str(v)); r.font.size = Pt(9)
            if i in alin_dir: p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if total:
        cels = t.add_row().cells
        for i, v in enumerate(total):
            cels[i].text = ''; shade(cels[i], 'E8EDF3'); p = cels[i].paragraphs[0]
            r = p.add_run(str(v)); r.bold = True; r.font.size = Pt(9)
            if i in alin_dir: p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    tblPr = t._tbl.tblPr; lay = OxmlElement('w:tblLayout'); lay.set(qn('w:type'), 'fixed'); tblPr.append(lay)
    for i, w in enumerate(larg): t.columns[i].width = Cm(w)
    for row in t.rows:
        for i, w in enumerate(larg): row.cells[i].width = Cm(w)
    return t

def h(txt, n=1):
    p = doc.add_heading(txt, level=n)
    for r in p.runs: r.font.color.rgb = RGBColor(0x1F, 0x3A, 0x5F)

def par(txt, b=False, sz=None):
    p = doc.add_paragraph(); r = p.add_run(txt); r.bold = b
    if sz: r.font.size = Pt(sz)
    return p

t = doc.add_heading('Empenhos em aberto – fonte 73.1 (PRF)', 0)
par('CPE – UE 1250057 · Seção de Orçamento e Finanças (SOFi) · Fechamento do exercício 2026', sz=10)
par('Posição dos saldos a liquidar: 10/12/2026 (SIAFI 95›04, sem diárias). Liquidado a pagar: 14/12/2026 (conta 6.2.2.1.3.03). '
    'O convênio PMMG x PRF (nº SIAFI 9210809) termina em 05/01/2027 e será feito um novo: tudo da fonte 73 deve ser empenhado, liquidado e pago em 2026.', sz=9)

tot_emp = sum(x['saldo'] for x in emp)
rp_liq = [x for x in rps if x['id'].endswith('-pagar')]
rp_ab = [x for x in rps if not x['id'].endswith('-pagar')]
lap = 483204.82
h('1. Resumo', 1)
tabela(['Bloco', 'Quantidade', 'Valor (R$)', 'Prazo'], [
    ['Empenhos com saldo a liquidar', len(emp), br(tot_emp), 'Liquidar até 31/12; OP até 29/12 às 12h'],
    ['Liquidado a pagar (já liquidado, falta a OP)', '—', br(lap), 'OP até 29/12 às 12h (assinada pelo Ordenador)'],
    ['Restos a pagar 2023–2025 – saldo a liquidar', len(rp_ab), br(sum(x['saldo'] for x in rp_ab)), 'Liquidar e pagar ou cancelar (fonte 73 fecha em 2026)'],
    ['RP 2024/7133 – liquidado a pagar', 1, br(sum(x['saldo'] for x in rp_liq)), 'OP até 29/12 às 12h (IRRF 4,8%)'],
], [10, 3, 4, 9.2], alin_dir=(1, 2))
par('')
par('Pagamentos: 29/12 às 12h é o último registro de OP e também o recolhimento de IRRF (DAE). ISS retido da fonte 73 em aberto: R$ 924,15 (10 prefeituras) – recolher tudo até 29/12.', sz=9)

h('2. Empenhos com saldo a liquidar (por natureza)', 1)
for nome, f in grupos:
    ls = sorted([x for x in emp if f(x)], key=lambda x: -x['saldo'])
    if not ls: continue
    h(f'{nome} – {len(ls)} empenho(s)', 2)
    linhas = [[x['num'], x['item'], x['desc'][:60], (x['credor'] or '—')[:48], br(x['saldo']), x['decisao']] for x in ls]
    tabela(['Empenho', 'Item', 'Descrição', 'Credor', 'Saldo a liquidar (R$)', 'Situação / decisão'], linhas,
           [1.8, 1.5, 7.6, 7.6, 3.6, 4.5], total=['', '', '', 'Subtotal', br(sum(x['saldo'] for x in ls)), ''], alin_dir=(4,))
    par('')

h('3. Liquidado a pagar da fonte 73 (14/12/2026)', 1)
tabela(['Natureza / item', 'Valor (R$)'], [
    ['339039.43 – Manutenção de frota (Ticket Log)', br(420655.75)],
    ['339037.01 – Limpeza e conservação', br(44578.80)],
    ['339039.21 – Manutenção', br(8094.95)],
    ['339015.01 – Diárias', br(9753.06)],
    ['339039.26 – Encargos (juros/multas)', br(122.26)],
], [20, 4], total=['Total', br(lap)], alin_dir=(1,))
par('')

doc.add_page_break()
h('4. Restos a pagar na fonte 73', 1)
DEC_RP = {'RP-2024-7133-pagar': 'Pagar OP até 29/12 às 12h', 'RP-2024-7133': 'Liquidar e pagar até 29/12 ou cancelar',
          'RP-2025-4029': 'Liquidar e pagar até 29/12 ou cancelar', 'RP-2025-5560': 'Cancelar se não houver fatura pendente',
          'RP-2023-2568': 'Cancelar (cobrar da seção)', 'RP-2025-4028': 'Cancelar (cobrar da seção)'}
for x in rps: x['decisao'] = DEC_RP.get(x['id'], x['decisao'])
linhas = [[x['id'].replace('RP-', 'RP ').replace('-pagar', ' (liquidado a pagar)').replace('-', '/'), x['item'], x['desc'][:55], (x['credor'] or '—')[:60], br(x['saldo']), x['decisao']] for x in rps]
tabela(['RP', 'Item', 'Descrição', 'Credor', 'Valor (R$)', 'Decisão'], linhas, [3.8, 1.5, 6.4, 6.6, 3, 5.4], alin_dir=(4,))
par('')
par('Observações', b=True)
for o in [
    'Este documento não inclui diárias (orientação de 02/12/2026).',
    'A posição dos saldos a liquidar é de 10/12/2026; empenhos movimentados depois dessa data precisam de nova consulta na 95›04.',
    'Empenhos novos ou reforços na fonte 73 só valem se a liquidação e a OP couberem até 29/12 às 12h.',
    'Pedir ao gestor (PM6) o que for ocioso da cota; a PM6 recolhe a partir de 16/12.',
]:
    doc.add_paragraph(o, style='List Bullet')
doc.save(SAIDA)
print('ok', SAIDA, len(emp), br(tot_emp))
