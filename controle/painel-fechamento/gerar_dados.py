# Gera base.json do painel a partir dos CSVs de controle/encerramento-2026 (posição 10/12/2026, sem diárias)
import csv, json, re
f = lambda s: float(s.replace('.', '').replace(',', '.'))
rows = list(csv.DictReader(open('../encerramento-2026/dotacao-empenhos-10-12-2026.csv'), delimiter=';'))
CRED = {'984':'Tática Soluções em Serviços (16.955.645/0001-18)','1339':'Agência de Integração Empresa Escola (01.406.617/0001-74)','862':'Ticket Log','863':'Tática (limpeza)','886':'Master Clean (30.142.119/0001-60)','2936':'Elevtech','3898':'Aliança Militar','716':'Ticket Log','718':'Ticket Log','825':'Ticket Log','1080':'COPASA','1323':'Elevadores Milênio','3473':'NW Drones','3899':'Embratop Geo Tecnologias (03.497.158/0001-07)','3965':'Lukauto Pneumáticos e Peças (13.545.473/0001-16)','4039':'Tech Master Soluções Integradas (49.835.498/0001-00)','4385':'MMO Importação e Distribuição (65.125.756/0001-02)','4442':'Galfi Serviços e Locações (28.397.051/0001-18)','4037':'Epinet Equipamentos de Proteção (14.984.352/0001-33)','2165':'Produs Climatização (62.806.707/0001-47)','1804':'MEI, CNPJ 54.844.825/0001-11','4038':'Tech Master (provável; conferir 95›01)'}
OBS = {'886':'Resumo 95›02 de 10/12: empenhado 64.068,10 + reforçado 492.373,70 = 556.441,80; liquidado bruto 490.232,03 (líquido 426.307,45; retenções 63.924,58); saldo 66.209,77. Pedir parcela de dezembro ao fiscal; anular a sobra.','984':'Resumo 95›02 de 10/12 (nº do empenho cortado na tela, conferido pelo saldo): empenhado 5.300,00 + reforçado 62.408,33; liquidado bruto 28.645,82 (líquido 24.062,45; retenções 16%: INSS 11% + ISS 5%); saldo 39.062,51. Conferir parcela mensal e período com o fiscal.','1339':'Resumo 95›02 de 10/12: empenhado 100.000,00 + reforçado 158.519,98 − anulado 30.000,00 = 228.519,98; liquidado 195.942,72; saldo 32.577,26. Já houve anulação de 30.000,00. Pedir folha de dezembro à agência; anular a sobra.','4385':'Extrato 95›01 de 10/12: só o empenho de 54.600,00 em 02/12/2026; sem liquidação. Informática (52.07). Pedir prazo de entrega; IRRF 1,2% (~655,20).','4442':'Extrato 95›01 de 10/12: só o empenho de 51.000,00 em 07/12/2026; sem liquidação. Reparos de imóvel (39.22). Perguntar ao fiscal o prazo de execução; sem execução até ~22/12, anular. IRRF 4,8% (~2.448,00); conferir INSS/ISS.','4037':'Extrato 95›01 de 10/12: empenho de 37.600,00 em 19/11/2026; sem liquidação. Credor e valor = contrato 9525660 (200 cones barril, vig. 16/11/2026-15/11/2027). Pedir data de entrega; IRRF 1,2% (~451,20).','2165':'Extrato 95›01 de 10/12: só o empenho de 55.800,00 em 06/08/2026; sem liquidação, 126 dias sem movimento (acima de 90 dias, Dec. 37.924/96). Perguntar ao fiscal se o serviço de climatização foi executado; se não, anular até 11/12.','1804':'Extrato 95›01 de 10/12: empenho 104.490,00 (08/07) + reforços 5.538,45 (27/07) e 2.499,63 (22/10) = 112.528,08; liquidado 42.538,45 (liq. 1 em 07/08 com OP 2711; liq. 2 em 06/11 com OP 4613); saldo 69.989,63. Perguntar ao fiscal/seção quais eventos faltam até 31/12; anular o excedente.','4039':'Contrato 9525645 (Pregão 0250457 000036/2026, SEI 1250.01.0024222/2026-09, vig. 13/11/2026-12/11/2027): 93 scanners OBD2, kits, parafusadeiras e boroscópios, 126.237,27 = 4039 (109.898,10) + 4038 (16.339,17). Emitido 19/11/2026; sem liquidação. Pedir prazo de entrega; IRRF 1,2% (~1.318,78).','4038':'Provável parte de custeio do contrato 9525645 (Tech Master): 109.898,10 (4039) + 16.339,17 = 126.237,27. Conferir credor no 95›01.','3965':'Resumo 95›02 de 10/12: empenhado 94.838,00 + reforço 22.414,60 = 117.252,60; sem liquidação. Provável pneus e peças. Perguntar ao almoxarifado/Frota se houve entrega e NF; IRRF 1,2% (~1.407,03).','3899':'Extrato 95›01 de 10/12: só o empenho de 622.080,00 (emissão em __/11/2026, dia cortado na tela); sem liquidação. Objeto provável: drone/geotecnologia (confirmar no 95›02). Pedir data de entrega à Compras; IRRF 1,2% no pagamento (~7.464,96).'}
MOV = {'4385':('2026-12-02','Emissão'),'4442':('2026-12-07','Emissão'),'4037':('2026-11-19','Emissão'),'2165':('2026-08-06','Emissão'),'1804':('2026-11-06','Liquidação 2 + OP 4613'),'4039':('2026-11-19','Emissão'),'4565':('2026-12-10','Emissão'),'4566':('2026-12-10','Emissão'),'4388':('2026-12-03','Emissão'),
       '886':('2026-12-10','Liquidação (entre 09 e 10/12)'),'1080':('2026-12-10','Liquidação (entre 09 e 10/12)')}
def flabel(g):
    return g[4:6] + '.' + g[-1]
def desc(r):
    e = r['elem_item']; d = r['descricao_paro']
    if e == '39.26': return 'Juros e multas (encargos)'
    if e == '39.55': return 'Eventos'
    if e == '47.07': return 'Taxa de resíduos sólidos'
    if 'não consta' in d: return 'Item ' + e + ' (fora do PARO; ver 95›02)'
    return d
out = []
for r in rows:
    s = f(r['saldo']); fo = r['gmifp'][4:6]; cap = r['gmifp'][0] == '4'; e = r['elem_item']
    g = {'id': 'E-' + r['empenho'], 'tipo': 'Empenho', 'ano': 2026, 'num': r['empenho'], 'fonte': flabel(r['gmifp']),
         'acao': r['acao'], 'nat': 'Capital' if cap else 'Custeio', 'item': e, 'desc': desc(r),
         'credor': CRED.get(r['empenho'], ''), 'saldo': round(s, 2), 'kind': 'Saldo a liquidar'}
    if s <= 100:
        g.update(bloco='m100', grupo='Até R$ 100', decisao='Anular', prazo='2026-12-11', quem='SOFi')
    elif fo == '73':
        g['bloco'] = 'f73'
        if cap: g.update(grupo='Capital', decisao='Aguardar entrega', prazo='2026-12-29', quem='Compras')
        elif e in ('39.43', '37.01', '39.52'): g.update(grupo='Serviço continuado', decisao='A definir', prazo='2026-12-11', quem='SOFi + fiscal')
        elif e in ('47.07', '40.04'): g.update(grupo='Faturas e guias (SOFi direta)', decisao='Liquidar e pagar', prazo='2026-12-29', quem='SOFi')
        elif e.startswith('30.'): g.update(grupo='Material de consumo', decisao='Aguardar entrega', prazo='2026-12-29', quem='Compras / almoxarifado')
        elif e in ('39.21', '39.22'): g.update(grupo='Manutenção pontual', decisao='A definir', prazo='2026-12-29', quem='Fiscal')
        elif e == '39.55': g.update(grupo='Eventos', decisao='A definir', prazo='2026-12-11', quem='Fiscal / SOFi')
        else: g.update(grupo='Outros', decisao='A definir', prazo='2026-12-29', quem='SOFi')
    else:
        fl = flabel(r['gmifp'])
        g.update(bloco='out', grupo='Fonte ' + fl, decisao='A definir', quem='SOFi',
                 prazo='2026-12-31' if fo in ('98', '10') else '2026-12-11')
    if r['empenho'] in OBS: g['obs'] = OBS[r['empenho']]
    if r['empenho'] in MOV: g['mov'], g['movTipo'] = MOV[r['empenho']]
    out.append(g)

def rp(id_, ano, num, fonte, acao, nat, item, desc_, cred, saldo, kind, decisao, prazo, quem, mov='', movTipo='', obs=''):
    d = {'id': id_, 'tipo': 'RP', 'ano': ano, 'num': num, 'fonte': fonte, 'acao': acao, 'nat': nat, 'item': item, 'desc': desc_,
         'credor': cred, 'saldo': saldo, 'kind': kind, 'bloco': 'rp', 'grupo': 'RP ' + str(ano), 'decisao': decisao, 'prazo': prazo, 'quem': quem}
    if mov: d['mov'], d['movTipo'] = mov, movTipo
    if obs: d['obs'] = obs
    return d
R = [
 rp('RP-2024-7133-pagar', 2024, '7133', '73.1', '4374', 'Custeio', '39.21', 'Manutenção (liquidação 3, sem OP)', 'ELEC Ind. e Com. de Equipamentos (07.791.107/0001-44)', 246350.00, 'Liquidado a pagar', 'Liquidar e pagar', '2026-12-29', 'SOFi', '2026-12-01', 'Liquidação 3', 'OP até 29/12 às 12h. IRRF 4,8% = 11.824,80; líquido 234.525,20; depois DAE do IRRF. Conferir saldo da conta 22.085-X (96›09).'),
 rp('RP-2024-7133', 2024, '7133', '73.1', '4374', 'Custeio', '39.21', 'Manutenção (RPNP, inscrito 819.164,00)', 'ELEC Ind. e Com. de Equipamentos (07.791.107/0001-44)', 106378.77, 'RPNP a liquidar', 'Justificar RPNP', '2027-01-15', 'SOFi', '2026-12-01', 'Liquidação 3'),
 rp('RP-2025-4029', 2025, '4029', '73.1', '4374', 'Custeio', '39.41', 'INMETRO (certificados e registros)', 'INMETRO (00.662.270/0003-20)', 65698.65, 'RPNP a liquidar', 'Justificar RPNP', '2027-01-15', 'SOFi', '2026-10-06', 'Última liquidação (37.923,79)', 'Inscrito 273.194,60 em 09/01/2026; 6 liquidações.'),
 rp('RP-2025-5560', 2025, '5560', '73.1', '4374', 'Custeio', '?', 'Objeto a confirmar (extrato 95›06)', 'CNPJ 02.421.421/0001-11', 13368.61, 'RPNP a liquidar', 'Justificar RPNP', '2027-01-15', 'SOFi'),
 rp('RP-2023-2568', 2023, '2568', '73.1', '4374', 'Capital', '52.14', 'Móveis (Tecno 2000)', 'CNPJ 21.306.287/0001-52', 9667.54, 'RPNP a liquidar', 'Cancelar RP', '2026-12-11', 'Seção (cobrar)'),
 rp('RP-2025-4028', 2025, '4028', '73.1', '4374', 'Custeio', '37.01', 'Limpeza e conservação', 'JS Serviços e Conservação (27.968.525/0001-71)', 5595.92, 'RPNP a liquidar', 'Cancelar RP', '2026-12-11', 'Seção (cobrar)'),
 rp('RP-2025-3812', 2025, '3812', '52.2', '4374', 'Custeio', '39.xx', 'Contrato 9468317 (Kepler)', 'Kepler (07.132.995/0001-93)', 4500.00, 'RPNP a liquidar', 'Cancelar RP', '2026-12-11', 'SOFi (ordem da DF-2)', '', '', 'Cancelar de imediato (e-mail DF-2 de 09/12).'),
 rp('RP-2025-5558', 2025, '5558', '10.1', '4374', 'Custeio', '37.01', 'Limpeza (1 parcela, Tática)', 'Tática (16.955.645/0001-18)', 3734.04, 'RPNP a liquidar', 'Cancelar RP', '2026-12-11', 'SOFi (ordem da DF-2)', '', '', 'Cancelar de imediato (e-mail DF-2 de 09/12). Nota anterior de 03/12 dizia "liquidar"; vale a ordem da DF-2.'),
 rp('RP-2025-0172', 2025, '0172', '60.2', '2060', 'Custeio', '39.19', 'Locação de impressoras (Simpress)', 'Simpress (07.432.517/0001-07)', 339.46, 'RPNP a liquidar', 'A definir', '2026-12-15', 'SOFi', '2026-07-24', 'Liquidação 8 + OP 2514', 'Inscrito 1.361,28; liquidado e pago 1.021,82. Perguntar à Simpress se há cobrança de 2025; se não, cancelar.'),
 rp('RP-2025-3261', 2025, '3261', '83.2', '4374', 'Custeio', '40.02', 'Serviços de TI (NEXT)', 'NEXT Telecomunicações (07.231.825/0001-66)', 311.62, 'RPNP a liquidar', 'Justificar RPNP', '2026-12-15', 'SOFi'),
]
out = R + out
json.dump(out, open('base.json', 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(Counter(o['bloco'] for o in out), len(out))
for b in ('rp', 'm100', 'f73', 'out'):
    print(b, round(sum(o['saldo'] for o in out if o['bloco'] == b), 2))
