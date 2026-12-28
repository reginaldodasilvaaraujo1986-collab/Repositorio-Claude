# SOFi/CPE — dados fixos para execução (empenho, liquidação, pagamento)

Seção de Orçamento e Finanças do Comando de Policiamento Especializado (CPE) da PMMG.
Responda sempre em português, de forma curta e específica da SOFi/CPE.

## Busca fiel de normas

Para citar norma, prazo ou artigo: buscar primeiro em `controle/referencias/INDICE.md` e depois em `controle/referencias/texto/*.txt` (grep da palavra exata); citar o trecho literal e a página, e conferir no PDF original (`normas/`, `boletins/`, `siafi/`, `contratos/`). Documento novo: salvar o PDF com nome `AAAA-MM-DD_tipo_numero.pdf`, gerar o `.txt` com `pdftotext -layout` e acrescentar uma linha no INDICE.md. Boletins (BEPM) ficam só na sessão, fora do git (.gitignore), por conterem dados de pessoal.

## Identificação

| Item | Valor |
|---|---|
| UO | 1251 (PMMG) |
| UE CPE | 1250057 |
| UE CPE MAMB | 1250058 |
| UPG | 25 |
| Ordenador (matrícula) | 1305820 |
| UE da DF (repasse financeiro) | 1250002 – Dir. de Finanças PMMG |
| UE da DRH (repasse de cota de diárias) | 1250005 |
| Crédito/cota orçamentária (pedido) | PM6 (informado pelo usuário em 27/10/2026); diárias vêm da DRH |
| Unidades atendidas | BPGd, 25º BPM MAmb, 24º BPMRv |
| Papel do usuário | Chefe da SOFi/CPE e presidente da subcomissão FINANCEIRA do encerramento 2026 (itens I caixa, IV passivo e RPNP, V atos potenciais; relatório à DF/2 até 15/01/2027) — informado em 24/11/2026 |
| CNPJ PMMG (contratante, inclusive nos contratos do CPE) | 16.695.025/0001-97 (confirmado no DOE 14/11/2026) |

## Fontes e contas para pagamento

GMIFP = G (3 custeio · 4 capital) + M (90 aplicação direta) + I (identificador = IPE: 0 comum · 1 projeto estratégico) + F (fonte, 2 dígitos) + P (procedência/IPU, 1 dígito). Ex.: 3900731 = 3·90·0·73·1 (custeio PRF) · 4900731 = capital PRF · 4901108 = 4·90·1·10·8 (capital, estratégico, fonte 10 emenda – ação 4366) · 3901108 = custeio idem

| Fonte | GMIFP | Banco | Agência | Conta | Paga hoje |
|---|---|---|---|---|---|
| SEMAD 52.20 | 3900522 | 999 | 09001-9 | 900158-6 (SIAFI: "PMMG X FEAM FTE 52.2", tipo CITTV conta interna) | Ticket (emp. 718: 339039.43 fonte 52·2·0, unid. financ. 2091, credor Ticket Gestão em Manutenção CNPJ 08.273.364/0001-57, conta p/ crédito BB 001 ag. 01913-5 c/c 5455-0; em 22/10 empenhado 130.000 + reforços 1.000.000, liquidado bruto 420.628,24, saldo 709.371,76; em 04/11 reforços 1.300.000, liquidado bruto 494.110,39, líquido 489.776,38, saldo 935.889,61), diárias, eventos Paladir (2472) |
| PMMG 60.20 | 3900602 | 999 | 09001-9 | 900795-5 (SIAFI: "Recurso Fundo Especial do Poder Judiciário subst a FT 10", tipo CITTV) | Simpress 39.19 (318 e 322/2025), diárias 15.01, limpeza Tática 339037.01 (parcela mensal 3.734,04 até jul; 4.103,86 desde ago + retroativo 1.047,54; INSS 11% + ISS 5%): emp. 321 e 331 (ação 4365, sobras 64,38 e 771,06 a anular) e 320 (ação 4374, ativo; liq. 09/11 sem OP) |
| PRF 73.10 | 3900731 | 001 (Banco do Brasil) | 01615-2 (confirmado na 96›09) | 22.085-X (SIAFI: 000000022085 X, tipo CMUTV) | Ticket (emp. 862: 339039.43 fonte 73; em 22/10 empenhado 300.000 + reforços 1.750.000, liquidado bruto 875.004,16, saldo 1.174.995,84), limpeza Tática (emp. 863, 339037.01, PT 06.181.137.4374.0001, IPU 1, IPE 0, proc. SIAD 250457/21/2025), Master Clean (886), Elevtech (2936), Galfi (emp. 3325, elemento-item 52.09 informado pelo usuário em 13/11 — conferir natureza 3390 × 4490 na 95›02; fonte 73·1·0, 21.319,74; IRRF pago por DAE em 13/11/2026), diárias do BPMRv; contrato/convênio de ENTRADA no empenho: tipo 11 (acordo/mútua coop. téc.) nº 9210809 |
| DER 83.20 | 3900832 | 999 | 09001-9 | 900.673-4 (SIAFI: "Convênio DEER/MG - 30.019/21", tipo CITTV) | Água COPASA (emp. 1080, credor CNPJ 17.281.106/0001-03 — confirmado no Detalhes; várias faturas pequenas por imóvel, OP com IRRF 4,8%), Elevadores Milênio (1323), empenhos 399 e 470 (39.21), Ticket DER: 716 (39.43, 650.000,00, sem movimento até 23/11) e 825 (39.43) |
| Fonte 98 (a identificar) | 4900981 (capital) | ? | — | — | Drones: emp. 3473 (4365 · 449052.01 · 98·1·0, credor NW Drones Comércio e Manutenção de Drones CNPJ 32.907.435/0004-53, 148.635,33, sem liquidação em 23/11/2026). Descrição da fonte: tentar PF10 (Info) na 95›02 ou 96›07 |
| Fonte 10 | 3900101 | Conta Única | — | — | Diárias, Simpress RP 2025, BSC LPR (espec. SIAD 7256852) |

Saldos 96›09 em 22/10/2026: PRF 174.868,20 (sem aplicação) · SEMAD 209.926,42 · fonte 60 4.836,05 · DER 2.568,37
Saldos 96›09 em 23/11/2026: PRF 11.853,02 (nov: entrou 608.932,09, saiu 904.908,57) · SEMAD 201.263,42 · fonte 60 (900795-5) 134,12 · DER 6.973,38 · fonte 60.2 IPSM (900747-6) 11,44 (sem movimento em nov)
5ª conta interna: 999 · 09001-9 · 900747-6 = FONTE 60.2 IPSM

Unidade financiadora no EMPENHO (51 › 01): fonte 83.20 (DER) → 4381 · fonte 60.20 (PMMG) → 4031 · fonte 52.20 (SEMAD) → 2091

Sempre que o usuário informar uma conta nova, atualize esta tabela.

## Elementos-item usados

- Itens do 449052 (PARO 2026, Anexo X, controle/referencias/normas/2026_PARO-Plano-Anual-Rotina-Orcamentaria.pdf, texto na pág. 72): .03 armamento/equip. uso policial · .04 máquinas/utensílios uso industrial · .06 comunicação e telefonia · .07 informática · .08 som, vídeo, foto · .12 uso administrativo · .14 mobiliário · .17 veículos · .20 segurança eletrônica (lista parcial; .10 e .25 não constam, ver Classificador Econômico da LOA)
- 15.01 diárias militar
- 37.01 limpeza (cessão de mão de obra: INSS 11% + ISS na liquidação)
- 39.12 energia (só faturas CEMIG pontuais; a CEMIG da PM é paga por setor centralizado)
- 39.13 água e esgoto
- 39.19 locação de máquinas e equipamentos
- 39.21 manutenção (elevadores, videomonitoramento)
- 39.26 encargos financeiros
- 39.43 manutenção de frota (Ticket Log, RAD quinzenal)
- 39.55 eventos

Nota da Ticket (NFS-e Campo Bom/RS, quinzenal): pág. 2 "Informações adicionais" traz BASE (unidade → empenho: 25º BPM MAmb = SEMAD 718; BPMRv = PRF 862), CONTRATO 9422290, período das transações e o "VALOR A SER LIQUIDADO NO PORTAL" (= bruto da liquidação). Retenções informadas na nota: ISSQN dos estabelecimentos + IRRF serviço 4,8% (cód. 6190) + IRRF peça 1,2% (cód. 6147); líquido = duplicata. Ex. NFS-e 48777033 (01–15/10/2026, 25º BPM MAmb): liquidar 80.252,89 − ISS 237,80 − IR serv. 336,09 − IR peça 248,11 = 79.430,89 (venc. 16/11/2026)

Pagamento da Ticket (OP 71) — contas fixas:
| Empenho | Debitar (sai) | Creditar (Ticket) |
|---|---|---|
| 862 – BPMRv, fonte 73 | 001 · 01615-2 · 22085-X (PRF) | 001 · 01913-5 · 5455-0 |
| 718 – MAmb, fonte 52 | 999 · 09001-9 · 900158-6 (SEMAD) | 001 · 01913-5 · 5455-0 |
Credor CNPJ 08.273.364/0001-57 · IRRF S + qtde de oficinas (DIRF) · depois DAE do IRRF pela mesma conta de débito
Forma de pagamento (informada pelo usuário em 17/11/2026): o valor da nota é dividido em 2 especificações/liquidações só para separar as retenções no sistema — o corte é arbitrário (ex. 100.000,00 + resto), NÃO é o valor real de peças/serviços. OP 1 leva todas as linhas de IRRF de SERVIÇO (4,8%) e OP 2 todas as de PEÇA (1,2%), por oficina na tela da DIRF
Caso 17/11/2026 (emp. 862, nota ~211 mil): espec. serviço paga por credor (bruto 111.776,82 − IRRF 550,03 = 111.226,79); espec. peça de 100.000,00 RECUSADA na OP por credor → paga pela OP "Pagamento Integral Credores Diversos". Causa (mensagem do sistema): liquidado a pagar era ~99.200, não 100.000 — o ISS das oficinas foi retido na liquidação dessa especificação e reduz o saldo a pagar ao credor. Regra: na OP por credor digitar o saldo da 95›03 (bruto da liquidação − ISS/INSS retidos), nunca o valor da especificação

Processo da Ticket no SEI (ex. 1250.01.0026253/2026-74): ofício da Seção Frota CPE + planilha RAD (aba "RAD UNIAO", colunas ICMS deduzido, IRRF peça, ISS retido/responsável, IRRF serviço, Valor Aprovado, Valor Líquido, Valor Adm) + NF Ticket + NFs das oficinas + declaração de conformidade da CPARM + especificação SIAD (conformidade orçamentária). Conferência por unidade: Aprovado − ICMS deduzido = total NF; − Valor Adm (desconto contratual) = valor a liquidar; − (ISS tomador + IRRF peça + IRRF serviço) = duplicata. 1ª quinzena out/2026: BPMAMB aprovado 91.177,63 (NF 48777033, emp. 718, espec. SIAD 7275035, liquidar 80.252,89) · BPMRV: SEI 1250.01.0026266/2026-14, NF 48777081, emp. 862, convênio 9210809/2024, aprovado 248.193,86 − ICMS 3.209,38 − Adm 19.607,29 = liquidar 225.377,19 em 2 especificações SIAD (7275225 = 125.377,19 e 7275259 = 100.000,00); retenções da NF: ISS 820,88 · IRRF serv. 623,35 · IRRF peça 753,31 (=2.197,54); duplicata 223.179,65, venc. 16/11/2026

Despesas da fonte 73.10 (PRF) para pesquisar saldo de empenho (lista da SOFi, out/2026):
37.01 conservação/limpeza · 39.19 reprografia · 39.21 manutenção usina fotovoltaica · 39.22 manutenção plataforma elevatória · 39.52 estagiários · 39.43 Ticket Log BPMRv · 40.04 internet · 47.07 taxa de resíduos sólidos

## Convênio PRF (fonte 73.10)

- Convênio PMMG x Superintendência da PRF em MG nº 01/2017 = nº SIAFI 9210809 (auxiliar da conta BB traz "2017·11·9210809")
- 14º TA (assinado 09/11/2026, DOE 14/11/2026): prestação de contas das metas do 4º tri/2026 antecipada para 30/11/2026 (metas proporcionais a out–nov); repasse do 4º tri antecipado para ser executado ainda em 2026 (encerramento do exercício 31/12/2026); término do convênio mantido em 05/01/2027
- Informado pelo usuário em 03/12/2026: o convênio atual vence (fim em 05/01/2027) e será feito um NOVO; tudo da fonte 73 deve ser finalizado em 2026 (empenhar, liquidar e pagar). RP de 73 após a vigência: confirmar com DF4
- Contratos do CPE p/ o BPMRv (Pregão 0250457 000036/2026, SEI 1250.01.0024222/2026-09): nº 9525645 Tech Master (CNPJ 49.835.498/0001-00), 93 scanners OBD2 + 93 kits ferramentas + 93 parafusadeiras + 93 boroscópios, 126.237,27, vig. 13/11/2026–12/11/2027 · nº 9525660 Epinet (CNPJ 14.984.352/0001-33), 200 cones tipo barril, 37.600,00, vig. 16/11/2026–15/11/2027

## Dotação (PARO 2026, Anexo VII e VIII)

Linha do SIAFI: UO · função subfunção programa P/A C/A · natureza · item · fonte · IPU (Proc.) · IPE

- 1251 PMMG · 06 Segurança Pública · 181 Policiamento · 137 Polícia Ostensiva
- Ações: 4374 Policiamento Especializado (IAG 0) · 4366 Estruturação e Modernização (IAG 1, projeto estratégico)
- Fontes: 10 recursos ordinários · 52 taxa de fiscalização ambiental (SEMAD) · 60 diretamente arrecadados · 73 acordos de cooperação com a União (PRF) · 83 multas de trânsito/FUNTRANS (DER)
- IPU: 1 execução direta · 2 recebidos de outra UO p/ livre utilização · 8 emendas parlamentares
- IPE do SIAFI coincide com o IAG do PARO nos casos vistos (limpeza 4374 → 0; BSC 4366 → 1)
- Exemplos: limpeza 1251 · 06 181 137 4374 0001 · 339037 · 01 · 73 · 1 · 0 / BSC 1251 · 06 181 137 4366 0001 · 339039 · 21 · 10 · 8 · 1

## Contas de consulta (extrato de conta contábil)

- 9.9.8.0.2.03.01 Cota descentralizada a empenhar (GMIFP): saldo de ORÇAMENTO que ainda dá para empenhar (saldo devedor = disponível; empenho/reforço lança a crédito e reduz). Não é dinheiro em banco (banco: 96 › 09).
  - Nível auxiliar 11: tipo crédito / UO / programa de trabalho / natureza / fonte / IPU / IPE
  - Auxiliar (31 dígitos): 1 · 1251 · 06181137 · 4374 · 0001 · natureza (6) · fonte (2) · IPU · IPE. Ex.: 1125106181137437400013390397310 = 339039 · 73 · 1 · 0 (serviços PJ, PRF) · out/2026: 288.415,88 − emp. 3325 21.319,74 − reforços 123 (250.000,00) e 124 (0,08) = 17.096,06 D
  - Linhas da UE 1250057 em 20/10/2026 (total 363.213,42 D): 4365 339015 60·2·0 672,00 · 4374 339015 52·2·0 6.062,96 · 339015 73·1·0 23.987,82 · 339030 73·1·0 1.500,00 · 339037 73·1·0 52.778,73 · 339039 52·2·0 12,29 · 339039 73·1·0 14.765,06 · 339040 73·1·0 6.008,92 · 449052 73·1·0 257.425,64
- 6.2.2.1.1 Crédito disponível (natureza só 3390/4490, sem elemento). 20/10/2026: 366.180,36 C = cota .01 363.213,42 + cota .02 466,94 + 2.500,00 sem cota (custeio PRF 3390·73)
- 6.2.2.1.1 em 23/11/2026: 505.747,89 C = 4374 3390·52·2·0 25.427,74 · 3390·60·2·0 319,83 · 3390·73·1·0 201.725,67 · 4490·73·1·0 278.127,54 · 2060 (10 302 135) 3390·60·2·0 147,11. Auxiliar nível 19 (25 dígitos): 1 · 1251 · função/subfunção/programa (8) · ação (4) · 0001 · natureza (4) · fonte · IPU · IPE
- 9.9.8.0.2.03.01 em 23/11/2026: 505.280,95 D (todas 4374) = 339015·52·2·0 22.719,41 · 339015·73·1·0 58.382,21 · 339030·73·1·0 0,83 · 339037·52·2·0 2.708,33 · 339037·73·1·0 127.391,20 · 339039·73·1·0 9.942,51 · 339040·73·1·0 6.008,92 · 449052·73·1·0 278.127,54. Crédito 505.747,89 − cota .01 505.280,95 = 466,94 (= cota .02 do 39.19: 319,83 + 147,11) → todo o crédito tem cota
- 9.9.8.0.2.03.01 em 14/12/2026: 810.696,91 D (UE 1250057) = 52.2: 339030 428.850,00 · 339015 84.883,08 · 339037 2.708,33 · 339039 9.749,94 (total 526.191,35) · 73.1: 449052 133.475,78 · 339037 76.594,99 · 339039 40.815,75 · 339015 21.242,12 · 339030 6.200,00 · 339040 6.008,92 (total 284.337,56) · 60.1 (ação 2061) 339015 168,00. 6.2.2.1.1 em 14/12/2026: 815.636,21 C; diferença 4.939,30 = crédito SEM cota na 60.2: ação 4365 3390 835,44 (sobra das anulações 321 e 331) + ação 4374 3390 4.103,86 (possível uso: emp. 320 dezembro, pedir cota ao gestor). Usuário (14/12/2026): acompanhar a COTA (9.9.8.0.2.03.01) como principal; nenhuma fonte passa para 2027 no caso do CPE (fontes 98.1 e 10.8 não são da seção; 73 encerra com o convênio)
- 9.9.8.0.2.03.02 Cota a empenhar elemento/item (itens controlados, ex. 39.19). 20/10/2026: 339039.19 fonte 60·2·0 → 4374 319,83 e 2060 (saúde, 10 302 135) 147,11
- 6.2.2.1.3.04 Crédito empenhado liquidado PAGO (auxiliar até o ITEM: …natureza(6) item(2) fonte(2) IPU IPE). Pago 2026 até 22/10: 5.275.506,03 — diárias 15.01 52,5% · Ticket 39.43 21,8% (1.150.563,66) · limpeza 37.01 11,4% · eventos 39.55 5,7% · estagiários 39.52 3,7% · água 39.13 1,7% · demais <1%. Por fonte: 73 51,1% · 52 31,8% · 83 11,6% · 60 5,4% · 10 0,1%
- 6.2.2.1.3.03 Liquidado a pagar em 22/10/2026: 261.007,42 — 339039.43 fonte 73 (Ticket) 229.064,56 (87,8%) · 4366 449052.07 fonte 10 24.331,88 (capital; não aparece em 2.1.3.1.1.01) · 39.13 DER 3.330,09 · 40.04 PRF 1.916,66 · 39.12 DER 1.299,42 · 15.01 SEMAD 822,00 · 39.26 242,81. Fornecedores 237.345,65 = 261.007,42 − 24.331,88 + 670,11 (RP 2025)
- 1.1.1.1.1.02 Bancos conta movimento: só a conta BB da PRF (aux. 03·001·01615-2·000000022085X·2017·11·9210809 = banco/agência/conta + convênio entrada tipo 11 nº 9210809). 26/10/2026: 99.206,24 D. As contas internas 999 (fontes 52, 60, 83) não aparecem aqui
- 1.1.1.1.2.01.02 Contas de movimentação interna – CMI/CIT: contas internas banco 999 (aux. 16·999·09001-9·conta). 26/10/2026: 900158-6 SEMAD 200.541,96 · 900673-4 DER 3.553,12 · 900747-6 (SIAFI: "FONTE 60.2 IPSM", tipo CITTV — confirmado 23/11/2026; repasse DF doc 6811 em 19/10 = 340,20 pago na OP 4287 com IRRF 4,8%; sobra antiga 11,44) 11,44 · 900795-5 fonte 60 2.288,84 = 206.395,36 D
- 1.1.1.1.2.02.01.01.01 Cota financeira a utilizar: só fonte 10 (Conta Única), aux. ano/UO/GMIFP/elemento-item. 26/10/2026: 1.048,73 D (sobras 2025: geral 241,78 · 37.01 801,28 · 39.19 5,67)
- Repasse financeiro da DF (doc tipo "Descentralização de recursos conta movimento bancária da unidade", origem UE 1250002): LCP 661 descentralização escritural cota financeira – CITTV + LCP 2474 descentralização de recursos liberados unidade tesouraria; entra a D na 1.1.1.1.2.01.02
- Lançamentos de uma OP (ex. OP 4446 COPASA, 26/10/2026): LCP 391 baixa passivo circulante (Fornecedores) · 1059 OPB – CIUTTV NV2 unidade tesouraria (saída da conta interna) · 1349 IRRF retido na fonte – transferências vinculadas · 1798 OP – controle orçamentário (liquidado a pagar → pago) · 2476 baixa de recursos liberados unidade tesouraria através de OPB
- DER out/2026: repasse DF doc 7022 (26/10 10:08) 4.629,51 → OP 4445 energia 1.299,42 + OPs 4446 (2.105,44) e 4447 (1.224,65) COPASA = 3.330,09; RP 2025 99,88 pago na OP 4433 com repasse 6959
- Para empenhar: conferir .01 (por elemento) OU .02 (se o item for controlado)
- Repasse de cota (LCP 1282, transação RCOD/RCODUFG; ex. doc 6279 de 02/10/2026, diárias 4365 339015 fonte 60, origem UE 1250005 DRH PMMG): na origem 6.2.2.1.1 ↔ 6.2.2.2.9.02 e 9.9.8.0.2.03.01 ↔ 9.9.8.0.2.06.03; no CPE 5.2.2.2.9.02 ↔ 6.2.2.1.1 e 9.9.8.0.2.03.01 ↔ 9.9.8.0.2.06.03 (conta par da cota = 9.9.8.0.2.06.03; lados D/C a confirmar na coluna à direita). 6.2.2.1.1 usa nível auxiliar 19 (sem elemento); 9.9.8.0.2.03.01 usa nível 11

## Roteiro no SIAFI-MG

- Empenho / liquidação / anulação: nav. 51 › 01 (empenho), 51 › 04 (liquidação), 51 › 05 (anulação de liquidado)
- Menus do SIAFI (telas enviadas em 10/12/2026; o nº do menu coincide com o final do código da tela, NFCAE00x; conferido com 51 e 71): 1 Rotina Administrativa (01 conciliação conta arrecadadora · 02 especificação de compra/serviço · 03 contrato/convênio/op. crédito · 04 alteração de data de pagamento da OP · 05 autorização de despesa de exercício anterior (DEA) · 07 liberação UO/fonte-contrato/convênio de entrada · 08 consulta CADIN · 09 envio de documentos p/ assinatura digital) · 2 Rotina Anual (01 duplicação de tabelas · 02 anulação de inscrição de restos a pagar/serviço da dívida/folha · 03 encerramento contábil · 04 transferência de saldo contábil · 05 balanço geral · 06 ajuste de saldo inicial · 07 cancelamentos automáticos/inscrições/transferências) · 4 Movimentação da Receita · 5 Movimentação da Despesa (01 execução · 02 execução de RP/serviço da dívida · 03 ANULAÇÃO DA DESPESA · 05 folha · 07 recebimento provisório em liquidação) · 7 Movimentação Financeira Bancária (01 OP · 02 transferência financeira · 03 ajuste conciliação pagamento/transferência · 04 transmissão bancária · 05 índice de rateio aos municípios · 06 exceção p/ assinatura digital de OP) · 10 Tabela (01 adm. interna · 02 contábil · 03 financeira · 04 operacional · 05 orçamentária · 06 integração · 07 adm. geral). Menu 52 Execução Restos a Pagar/Serviço da Dívida (tela GD82, vista 22/12/2026): opções 01 RPNP · 02 RPP · 03 liquidação de RPNP · 04 pesquisa LQD/RP processado (base 2001) · 05 anulação saldo liquidado RPNP · 06 anulação retenção registrada em exercícios anteriores; ações 1 registrar · 2 CANCELAR · 3 restabelecer · 4 consultar · 5 imprimir. CANCELAR RPNP = 52 · opção 01 · ação 2 (usado no RP 2025/5560 TIM em 22/12/2026); cancelar RPP = 52 · 02 · 2. Menu 51 (manual SIAFI "Apropriação do Empenho", 2010, pág. 3): 01 apropriação do empenho · 02 ANULAÇÃO DO EMPENHO · 03 reforço · 04 liquidação · 05 anulação saldo liquidado/retenção/multa contratual (ações 1 registrar · 2 consultar · 3 imprimir) → anular saldo de empenho = 51 › 02. Menu 5 no manual de 2010 tinha 04 APROPRIAÇÃO CONTÁBIL DA DESPESA (54), mas a 54 NÃO existe no SIAFI de 2026 (usuário, 28/12/2026); "baixa contábil de diária paga antecipadamente" provavelmente no subsistema 08 – Movimentação Contábil (histórico da seção: "BAIXA CONTABIL REGISTRADA DEVIDO A PAGAMENTO ANTECIPADO DE DIARIAS DE VIAGEM CONFORME RELATORIO DE VIAGEM NR [nº] E OP [nº]"), a confirmar com print. Na OP de diária o SIAFI pergunta "Antecipada" ou "Vencida" (manual OP, págs. 21 e 34). Cancelar recebimento provisório = 5›07 (57), a testar. A 51›05 é anulação de LIQUIDADO, não de empenho
- Pagamento: nav. 71 (OP por credor; guias por código de barras, título bancário Empenho ou Retenção)
- Consultas: 95; saldo de conta banco: 96 › 09; relatórios: 99
- Menu 95 (Movimentação da Despesa, ação 1 consultar / 2 imprimir): 01 extrato de empenho · 02 resumo de empenho · 03 saldo liquidado a pagar (orçamento corrente) · 04 empenhos emitidos · 05 extrato RP · 06 resumo RP · 07 saldo RP/folha exerc. anteriores · 08 retenção/consignação/depósitos · 09 pagamentos por credor · 10 saldo a pagar folha · 11 saldo a pagar contratos administrativos/estagiários (pág. 1/2)
- Menu 96 (Movimentação Financeira): pág.1: 01 conciliação contas arrecadadoras · 02 aviso de recolhimento · 03 conciliação transmissão de pagamentos · 04 OPs a transmitir · 05 fluxo de caixa unidade tesouraria · 06 pagamentos a transmitir conta arrecadadora · 07 recursos disponíveis nas contas internas – UO · 08 pagamentos/transferências rejeitados · 09 saldo de conta banco/interna · 10 saldo cota financ. escritural (Tesouro) · pág.2: 11 síntese conciliação · 12 situação da OP · 13 saldo a recolher contas arrecadadoras · 14 saldo financeiro liberado/remanejado – orçamentário (Z10: não autorizado p/ a UE 1250057) · 15 saldo financeiro a liberar – extra orçamentário · 16 remanejamento cota global p/ elemento/item · 17 saldo financeiro global a liberar · 18 cota financeira escritural · 19 repercussão financeira da folha · 20 cota financ. escritural – previsão financeira
- Menu 99 (Relatórios via Site SIAFI-MG, gera arquivo p/ baixar no site), pág.1: 01 arq. despesa liquidada a pagar (RFCAE74D) · 02 balancete de verificação por UE (RFCAE30A) · 03 balancetes PCASP (GDRD, RGDRD34T) · 04 composição de créditos autorizados · 05 contas correntes (RFCAE647) · 06 contas correntes PCASP (GDRD) · 07 créd. autoriz. p/ class. econ./fonte/proc. · 08 créd. autoriz. p/ fonte/procedência · 09 créd. autoriz. p/ projeto/atividade · 10 dem. receita orçamentária. RCC/encerramento: balancete (02 ou 03) + contas correntes (05)
- Contratos passam antes pelo SIAD (especificação de conformidade efetivada). A especificação no SIAD é feita pelo ALMOXARIFADO; a SOFi efetiva/confere e liquida no SIAFI
- Histórico do empenho (modelo): "EMPENHO REGISTRADO REFERENTE A AQUISIÇÃO DE [objeto]; CONFORME PROCESSO DE COMPRA [nº]/2026, DESTE CPE. [origem do recurso: ex. RECURSO DE CONVÊNIO FIRMADO ENTRE A PMMG X DPRF- FTE DE RECURSO 73.10, DESTINADO A ATV DE TRÂNSITO RODOVIÁRIO]."
- Empenho fonte 73 (PRF): janela "Contrato/Convênio" — Saída (opcional): tipo 2/1 contrato de serviço + nº do contrato SIAD (ex. 9523324) · Entrada: tipo 11 (acordo/mútua coop. téc.) nº 9210809 → Enter → PF6 (Sel). Erro "G0B-número contrato/convênio inexistente" = número digitado errado. FIXO DA 73 (usuário pediu para memorizar, 15/12/2026): Entrada = tipo **11** + nº **9210809**. Quando há especificação SIAD o sistema preenche sozinho (tela mostra "Especificação SIAD não exige contrato de saída"); SEM especificação (ex.: diárias) digitar à mão: tipo 11 e nº 9210809
- EMPENHO DE DIÁRIA NA 73 (telas de 16/12/2026, 51›01): Programação de Empenho: prog. trabalho 4374 0001 · natureza 339015 · item 01 · fonte/IPU/IPE 73 1 0 · tipo E (estimativo) · Nr. Especificação EM BRANCO · valor sem vírgula (990,00 = 99000). Registrar Apropriação (GB92): Unid. Programação Gasto 0025 · credor = CPF do militar (CPF 9 dígitos + 2 de controle) · adiantamento N · ressarcimento N · Contrato/Convênio Saída SIAFI N · Ord. Despesa = matrícula **1344761** (outro ordenador, diferente do 1305820 das compras; confirmado pelo usuário em 16/12/2026 na tela da diária) → janela Contrato/Convênio: Saída em branco, Entrada tipo 11 nº 9210809 → PF6 (Sel). Cota: 9.9.8.0.2.03.01 linha 339015·73·1·0. Saldo de diária não vira RPNP (anular até 31/12); OP da 73 até 29/12 12h. HISTÓRICO do empenho de diária na 73 (modelo do usuário, 16/12/2026): "EMPENHO DESTINADO À ATIVIDADE DE POLÍCIA MILITAR RODOVIÁRIA, PROVENIENTE DE CONVÊNIO COM O DPRF, ACÓRDÃO DO TCU Nº 2430, DE 25 DE ABRIL DE 2017 - FTE 73.10. EMPENHO A MILITAR DO BPMRv/CPE PARA COBRIR DESPESA COM DIÁRIAS DE VIAGEM, CONFORME RELATÓRIO DE VIAGEM (RV) Nº [nº]." (corrigido a pedido do usuário em 16/12/2026; "CPRV" retirado em 21/12/2026: o CPRV não existe mais, usar BPMRv/CPE)

## E-mail ao fornecedor comunicando o empenho (modelo da SOFi, 15/12/2026)

- Destinatários SEMPRE (pedido do usuário): o e-mail do fornecedor + **bpmrv.almox@gmail.com** (almoxarifado) + **bpmrv.compras@gmail.com** (compras). A SOFi (cprv.sofi@gmail.com) é a REMETENTE: não entra como destinatária (usuário, 15/12/2026), mas continua no parágrafo do documento fiscal. Senhas: ver regra em ## Regras
- Assunto: "Nota de Empenho NR [nº]/26 - PMMG/CPE". Corpo: "Encaminho em anexo, nota de empenho nº [nº]/2026, referente a [aquisição/contratação de objeto], para atender demandas no âmbito do CPE, conforme processo de compras nº [nnn]/2026." + bloco ATENÇÃO: (1) no DANFE (NFS-e se serviço) inserir nº do empenho e Unidade 1250057; (2) destacar banco, agência e conta da empresa para depósito; (3) destacar a alíquota de IRRF para retenção, conforme IN RFB 1234/2012; (4) optante do Simples amparada por isenção: constar no corpo do documento fiscal a não incidência ou alíquota zero, com o enquadramento legal (art. 2º, § 5º do § 3º, IN RFB 1.234/2012 e IN RFB 2.145/2023); (5) sem essas informações o pagamento fica inviabilizado e prejudica a auditagem do tribunal de contas; (6) o documento fiscal vai para bpmrv.almox@gmail.com e cprv.sofi@gmail.com; dúvidas: contatos da seção, (31) 2123-1909/1905
- Variante REFORÇO (modelo CURTO, sem bloco ATENÇÃO; visto em e-mail real da seção, ex. empenho 4348/26, 15/12/2026): assunto "Reforço de empenho NR [nº]/26 - PMMG/CPE"; corpo "Bom dia, senhores(as)! Encaminho, em anexo, o reforço do Empenho nº [nº]/26, no valor de R$ [valor], referente à aquisição de [objeto]..." + "Atenciosamente, [nome, posto] · Seção de Orçamento e Finanças · Comando de Policiamento Especializado"; anexo = PDF do reforço. Na fonte 73 acrescentar linha de PRAZO: entrega e documento fiscal até 23/12/2026, pois a última OP da 73 é 29/12 às 12h
- Rodapé: PMMG/CPE · CNPJ 16.695.025/0001-97 · INSC. ESTADUAL: ISENTO · ROD. PAPA JOÃO PAULO II, Nº 4.143 · CIDADE ADM PRESIDENTE TANCREDO NEVES · BAIRRO SERRA VERDE – BH/MG · CEP 31.630.900 · assinatura SEMPRE (pedido do usuário, 15/12/2026): "Reginaldo da Silva Araujo, 2º TEN PM" + Seção de Orçamento e Finanças + Comando de Policiamento Especializado + PMMG. Outros nomes de pessoas não entram nos modelos
- Empenhos de 15/12/2026 a comunicar: 4695 (Maker, painel GEPAM, proc. 066/2026, número lido à mão na folha — conferir) · demais (Alpha Mais proc. 070/2026, MTV.NET proc. 071/2026, reforço 4039 Tech Master proc. 036/2026) aguardam o nº do empenho

## Retenções

- Exemplo real (Tática, emp. 863, liq. 6, competência 09/2026): bruto 16.768,71 · INSS 11% 1.844,56 · ISS 5% 838,44 · líquido 14.085,71
- INSS retido: 2.1.8.8.1.03 · ISS: 2.1.8.8.1.88 (aux.: ano/CNPJ prefeitura/GMIFP) · IRRF: 2.1.8.8.1.01 (credor Estado de MG 18.715.615/0001-60)

- IRRF na OP sobre o bruto: 1,2% material, 4,8% serviço
- OP por credor (71, "Registrar Ordem de Pagamento Bancária – Pagamento por Credor"): conta a debitar (X Conta Única ou banco/agência/conta da fonte) · conta a creditar (do credor) · nº empenho · Vl. Bruto a Pagar (sem vírgula) · IRRF S/N · Qtde Contrib. (nº de contribuintes/oficinas para a DIRF)
- OP "Pagamento Integral Credores Diversos" (71): paga TODO o liquidado a pagar de cada empenho/credor, sem campo de valor; várias linhas (Nr.Emp · CPF/CNPJ · banco/agência/conta a creditar · IRRF S/N · Qtd Ctb), uma conta a debitar para todas (mesma fonte). Por credor = digita o valor (pode ser parcial), um credor só
- Tela da OP com IRRF (SFCAEKIA "Ordem de Pagamento / Quitação com Retenção de IRRF"): Valor Bruto − Valor Total IRRF = Valor da OP; depois "Informações Adicionais para DIRF" (várias páginas, PF7/PF8): uma linha por contribuinte (CNPJ da OFICINA, na Ticket) com Cód., Vl. IRRF e Vl. Trib. (base), digitados sem vírgula (centavos implícitos). A soma das linhas = Valor Total IRRF. Ex. 17/11/2026, emp. 862: bruto 111.776,82, IRRF 550,03, OP 111.226,79; linhas com cód. 6256 e IRRF = 4,8% da base
- IRRF retido em fonte vinculada (52, 60, 73, 83): recolher ao Tesouro por DAE — DAE Online SEF/MG (daeonline1.fazenda.mg.gov.br) › Receita de Órgãos Estaduais › órgão TESOURO ESTADUAL EGE/SEF › serviço IMPOSTO RENDA RETIDO NA FONTE-OUTROS (não usar "– FOLHA"); pagar no SIAFI pela mesma fonte: 71 › 04 Pagamento por Código de Barras → credor CNPJ 18715615 0001 60 (Estado de MG) → Leitora ótica S → Selecione Tributos → DAE → Enter → ler o código de barras (telas vistas em 13/11/2026; seguintes a confirmar). Na 71 › 04, Tributos = guias que começam com 8 (DAE, água/luz/telefone, convênios); Títulos = boleto bancário
- DAE do IRRF da Ticket (ex. 17/11/2026, emp. 862: 951,33 = serviço 550,03 + peça 401,30) — campos: período de referência, data de pagamento, valor da receita = valor a recolher; Informações complementares (modelo): "PAGTO DE IRRF RETIDO NA FONTE CONFORME EMPENHO [nº]/2026, OPs [nºs] E NFS-E [nº]/2026, REFERENTE A SERVIÇO DE MANUTENÇÃO DE VTR DO CPE PELA TICKET LOG. RECURSO DO CONVÊNIO PMMG X DPRF – FTE 73.10, DESTINADO À ATV DE TRÂNSITO RODOVIÁRIO. CONTRIBUINTES (CNPJ DAS OFICINAS): [lista]"
- INSS 11% (cessão de mão de obra) e ISS na liquidação
- INSS vence dia 20; ISS conforme cada prefeitura
- SIAFI aceita no máximo 5 prefeituras (ISS) por liquidação: com mais, dividir a nota em 2+ especificações/liquidações (regra do SIAFI; na Ticket, porém, as 2 especificações — ex. BPMRV 1ª quinz. out/2026: 125.377,19 + 100.000,00 — são um corte arbitrário para separar o IRRF de serviço (4,8%) do de peça (1,2%) em OPs diferentes). ISS BPMRV: BH 494,77 · Formiga 163,00 · Frutal 78,57 · Almenara 48,78 · Contagem 19,29 · Teófilo Otoni 14,55 · Pedra Azul 1,92. RAD 2ª quinz. out/2026 BPMRV (16–31/10, 53 OS, aprovado 277.124,07, adm 21.892,82, líquido 271.682,44 [sic RAD], ICMS deduzido 4.183,69, IRRF peça 460,71, IRRF serv. 552,38): ISS tomador 244,85 = Ipatinga 93,77 (Centro Autom. Dias e Morais, 5%) · Visconde do Rio Branco 66,27 (Clarear, 3%) · BH 52,35 (Revisar 21,73 a 4,2% + Itapoa 30,62 a 5%) · Almenara 25,87 (Auto Mec, 2%) · Unaí 6,59 (Una Bom, 2%) → 5 prefeituras = cabe numa liquidação
- ISS Uberaba: DAM da Prefeitura (Secretaria de Fazenda, Central Tributária ISSQN), beneficiário CNPJ 18.428.839/0001-90, PMMG com inscrição municipal 142177 (CNPJ 16.695.025/0001-97); a guia é boleto do BB (linha digitável começa com 001) → na 71 › 04 marcar "Título Bancário", não DAE. Ex.: DAM 2095157, competência 05/2026, ISS 90,36 + juros 4,93 + multa 18,07 = 113,36 (venc. 26/11/2026) — juros/multa não saem da retenção (precisam de empenho próprio de encargos, confirmar natureza com a DF)
- EFD-Reinf: confirmar com a DF se o envio é centralizado
- A guia de retenção sai da mesma fonte da despesa

## Processos de despesa no SEI (Informativo 10/2026-DF, out/2026)

- Despesa 100% eletrônica no SEI (adequa a IF 19/2016-DF); transição gradual: cada UE fixa um exercício de referência (ex.: a partir de 01/01/2027)
- Tipo de processo: "FINANÇAS: EXECUÇÃO FINANCEIRA DA DESPESA"
- Sem licitação (água, energia, adiantamento, diárias, reembolsos, auxílios): iniciar direto no SEI, assunto conforme o objeto (ex.: "VIAGEM A SERVIÇO COM ÔNUS PARA A INSTITUIÇÃO")
- Com licitação/contratação direta: dentro do processo da compra → "INICIAR PROCESSO RELACIONADO" (compra e despesa são processos autônomos, só relacionados)
- NF eletrônica e papel digitalizado entram como "EXTERNO", com autenticação administrativa no SEI; papel original fica arquivado (tabela de temporalidade)
- Criar bloco interno por exercício; boa prática: processo relacionado de gestão/fiscalização contratual (fiscais, gestores, CPARM)
- UEs modelo: COMAVE, EM/2ª RPM, CAR-1 · DF: df@pmmg.mg.gov.br, (31) 3915-7935

## Repasse (DF)

- Pedido após a liquidação (exceto diárias/adiantamentos), por GMIFP
- Planilha: UE, GMIFP, elemento-item, nº empenho, ano, data da liquidação, banco, agência, conta convênio, credor, retenções, valor principal
- Diárias: pode ir o total por GMIFP com credor "DIVERSOS"
- Nunca deixar vazios o nº do empenho e a data da liquidação

## Encerramento do exercício 2026 (Instrução Conjunta nº 01/2026-DF/DAL, de 19/11/2026; Decreto estadual nº 49.312, de 14/11/2026)

Arquivo: controle/referencias/normas/2026-11-19_Instrucao-Conjunta-01_DF-DAL.pdf. Perder prazo = responsabilização funcional (art. 1º do Decreto). SOFi tem prioridade nas atividades de encerramento.

Prazos (Anexo A):
- 19/11/2026: subcomissões nomeadas (mín. 2; Anexo D: mín. 3 membros cada, nenhum de férias), publicadas em BI — (A) itens II almoxarifado e III bens → relatório à DAL; (B) itens I caixa, IV Passivo Circulante/Não Circulante e RPNP, V atos potenciais → relatório à DF/2
- 30/11/2026: saldos de referência — SIAFI 99 › 05 + balancete + extratos do Módulo Contábil (Excel); conferir no balancete de NOVEMBRO a subsistência das liquidações a pagar (item 2.5)
- 11/12/2026: ANULAR saldos de empenho insubsistentes e disponibilizar o crédito ao gestor/PM6 (depois disso, saldo ocioso acima da estimativa pode gerar responsabilização) · pedir crédito complementar para despesas obrigatórias/contratuais de competência 2026 (água, luz, telefone, aluguel, limpeza) · pedir ao gestor, fundamentado, manutenção de saldos ociosos das fontes do tesouro (10.1, 52.2, 60.1, 60.2, 82.1, 83.2)
- 15/12/2026: saldos ociosos não justificados dessas fontes são recolhidos pelo gestor ao EMPM
- 29/12/2026: último registro de OP (só OPs assinadas digitalmente pelo Ordenador; transmissão até 12h)
- 30/12/2026: aplicação/recolhimento de saldos de adiantamentos com comprovação no SIAFI
- 31/12/2026: limite para empenho, reforço e liquidação (NF lançada no Portal de Compras/SIAD tem de estar liquidada no SIAFI)
- 06/01/2027: irregularidades contábeis à DF (PA, caixa DF2/ENCERRAMENTO EXERC. FINANCEIRO; fones 3915-7906/7907/7918/7919) · 08/01/2027: ajustes contábeis à DF; inventários à DAL-2
- 15/01/2027: relatórios dos itens I, IV e V (saldos de 31/12/2026, Anexo B com conta número + nome + saldo + nota explicativa) à DF
Regras:
- Diárias e adiantamentos: saldo de empenho NÃO vira RPNP → anular até 31/12; adiantamento liquidado a pagar não vira RPP → anular
- RPNP: não se inscrevem empenhos com saldo até R$ 100,00; RPNP de 2026 só podem ser liquidados até 30/04/2027, depois podem ser cancelados (COFIN); chefe da SOFi certifica e cancela saldos insubsistentes com aquiescência do gestor
- Despesa concluída: liquidar logo, para inscrever como RPP (processado)
- Contas que devem estar ZERADAS em 31/12: 6.2.2.1.3.02 – Crédito empenhado em liquidação · 6.3.1.2 – RPNP em liquidação · 9.9.8.0.2.14 – Controle de empenho/RPNP – recebimento provisório pendente de OLP (cancelar recebimento provisório ou liquidar)
- DEA (despesa de 2026 sem empenho paga em 2027) consome orçamento de 2027 (Dec. 37.924/96 art. 36/36-A, Dec. 47.036/2016)
- Item 5.1 cita o CPE: confirmar que a transferência de escrituração (carga patrimonial) das unidades apoiadas terminou; unificação de UE (ex. 1250058) pedir à DF2 pelo Painel Administrativo
- Anexo H: Termo de Conciliação SIAFI × SIAD (estoques 1.1.5.6.1.01/.02/.04, bens móveis 1.2.3.1.1.01/.03/.04, imóveis 1.2.3.2.1.03/.06), assinado por almoxarife, chefe da SOFi, P/4 e ordenador
- Anexo B (15 contas da dívida de curto/longo prazo + 6.3.8.1 RPNP): pedir 99›05 de cada conta em 30/11 + balancete 99›03 + Módulo Contábil. O CPE não empenha folha de pessoal (informado pelo usuário em 26/11/2026) → 2.1.1.1.1.01.01, 2.1.1.2.1.01, 2.1.1.4.1, 2.1.8.8.1.02 e 2.1.8.8.1.16 entram com 0,00. 2.1.1.1.1.02.02 (terceirizado/estagiário) conferir — o CPE paga estagiários 39.52
- Convênios: recursos depositados em nov/dez sem aplicação → informar à DF/4 a destinação (corrente/capital)

Informativo 11/2026-DF (nov/2026, controle/referencias/normas/2026-11_Informativo-11_DF-Encerramento.pdf) — resume a Instrução e o Memorando e ACRESCENTA:
- 29/12 até 12h: além das OPs, RECOLHIMENTO DE IRRF (DAE) e pagamentos de convênios de entrada (Sigcon-MG). OPs sem assinatura digital não transmitidas até 29/12 são canceladas automaticamente; todo documento da execução 2026 precisa de assinatura digital dentro de 2026
- 22/12: compras com recursos de convênios via DAL · 30/12: comprovação de adiantamentos e registro de convênios de saída no Sigcon-MG · 31/12: encerramento/rescisão de contratos no Portal de Compras e registros de convênios no Sigcon-MG
- Diárias/adiantamentos não anulados até 31/12 → cancelamento automático · RPNP ≤ R$ 100 vedado, salvo despesa constitucional ou deliberação do COFIN · recebimento provisório pendente de liquidação: cancelar até 31/12
- RPNP 2026 não liquidado até 30/04/2027 é cancelado, salvo justificativa robusta; restabelecimento excepcional até 21/06/2027 com relatório fundamentado
- RCC de DEZEMBRO: enviar até 20/01/2027, com notas explicativas, inconformidades remanescentes e ações corretivas

Memorando nº 600.522.2/2026-EMPM (23/11/2026, controle/referencias/normas/2026-11-23_Memorando-600.522.2_EMPM.pdf):
- Fontes do Tesouro (10.1, 15.0, 45.1, 48.0, 52.2, 60.1, 60.2, 82.1, 83.2): comunicar cotas ociosas ao gestor até 11/12; gestor empenha até 15/12; PM6 recolhe/anula a partir de 16/12. Sobra de 52.2, 60.2 e 83.2 NÃO passa para 2027
- Convênios/emendas/fundos/TDCO (fontes 10.3, 10.4, 10.8, 15.1, 24.1, 57.1, 68.1, 69.1, 70.1, 73.1, 80.1, 95.1, 97.1, 98.1): executar até 31/12/2026; o não usado pode ir para 2027 só se o instrumento estiver vigente (convênio PRF termina 05/01/2027). A fonte 98.1 (drones) está nesse grupo
- Pedidos de cota de convênio à Caixa Administrativa da PM6 – Adjuntoria de Convênios (cópia DF4-Convênios): capital e viaturas até 30/11/2026; custeio até 04/12/2026 (só se houver condição de empenho em 2026)
- Depósito novo de convênio que não der para empenhar em 2026: informar à DF4 a dotação (custeio/capital) para arrecadação; uso em 2027 via superávit
- Emendas parlamentares estaduais: empenhar até 31/12/2026, sob pena de perda
- Emenda estadual 10.8 (ação 4366, IAG 1, GMIFP 4901108), Memorando 600129.3/2026-EMPM (09/05/2026, indicação 199182, Pel MAmb Almenara, 58.000,00; arquivo em controle/referencias/normas/): executar TUDO em 2026 (empenho, liquidação, pagamento); anotar no empenho e no pagamento parlamentar, nº do memorando, nº da emenda e objeto; informar nº do empenho à PM4 em 2 dias úteis; pedir financeiro à DF1 por emenda (memorando, parlamentar, valor liquidado) e nunca pagar uma indicação com o financeiro de outra; saldo sem condição de execução → comunicar a PM6 (recolhe). Liquidado a pagar 4366·10.8 em 14/12/2026: 72.362,01 (39.21 13.200 · 39.22 46.800 · 449052.07 3.133,01 · .08 3.241 · .25 5.988) → é da SOFi pagar
- Pessoal: a partir de 15/12 SOFi dispensada de escalas operacionais; 28 a 31/12 plantão (Compras, SOFi)

## Pendências da SOFi

- [ ] Planilha de empenhos de juros/multas de ISS atrasado por prefeitura (pedido em 23/11/2026). Colunas: prefeitura · CNPJ · competência · nº guia/DAM · ISS principal · juros · multa · total · vencimento · fonte (da despesa original) · nº empenho de encargos · natureza (39.26? confirmar com DF) · OP/data de pagamento · origem (fornecedor/NF). Primeiro caso: Uberaba, DAM 2095157, comp. 05/2026, 90,36 + 4,93 + 18,07 = 113,36. Precedente BH: emp. 1943 (339039.26 fonte 73·1·0, credor PM Belo Horizonte CNPJ 18.715.383/0001-40) — empenho 13,85 + reforços 5,05 e 186,00; o reforço de 26/08 foi liquidado inteiro e é consumido por OPs pequenas (saldo liquidado a pagar 132,56 em 24/11) → natureza usada na prática = 39.26; sobra da liquidação anular (51›05) até 11/12. Prática da seção (suspeita do usuário, 24/11/2026): liquidar ANTES da guia existir p/ deixar "caixinha" de juros/multa (1943 BH 132,56; 3318 Formiga 2,03; 1942 Ipatinga 3,63; 2068 Unaí 1,92 — total PRF 140,14; SEMAD: 1641 BH 30,77; 2935 Gov. Valadares 0,46; DER: 1945 BH 1,47 e 561 BH 16,87 (natureza a confirmar) — total geral 189,71) — irregular (Lei 4.320 art. 63: liquidar só com dívida verificada). Correto: empenho ESTIMATIVO (art. 60 §2º) e liquidar guia a guia

- [x] (321 anulado em nov; 331 anulado em 03/12/2026 10:05, doc 237, 771,06 → crédito 4365 3390 60·2·0 = 835,44 a informar no ofício) Anular saldos (decidido em 23/11/2026): 321 (64,38) e 331 (771,06) — limpeza Tática fonte 60 sem movimento desde 29/04 e 31/08; 2446 (155,60), 2447 (23,37), 2448 (5,99), 2449 (14,15), 2450 (3,29) — diferenças de diária fonte 60 de 13/08, nunca liquidadas. Total 1.037,84. Anulação de empenho provavelmente na 5›03 (53), conferir. Em 02/12/2026 (95›04 4365) só o 331 (771,06) ainda tem saldo; 321 e 2446–2450 sumiram da lista (saldo zerado — confirmar se foram anulados)
- [ ] ISS retido da fonte 73 (PRF) em aberto em 03/12/2026: 924,15 (2.1.8.8.1.88, 10 prefeituras: Passos 373,17 · Gov. Valadares 300,35 · Teófilo Otoni 109,00 · Patos de Minas 78,88 · Pedra Azul 22,46 · Formiga 16,73 · Almenara 11,97 · Sete Lagoas 5,71 · BH 3,23 · Araçuaí 2,66; CNPJs em controle/prefeituras-iss-cnpj.csv) → recolher TODO até 29/12/2026 (12h), mesmo antes do vencimento, pois a fonte 73 fecha em 2026. Demais fontes: SEMAD 278,00 · DER 22,35 (no vencimento)
- [ ] Painel "Guias de ISS – CPE" (https://claude.ai/artifact/5Gj1PX9f7L8bVTT9m7zbwW, criado 03/12/2026; fonte em controle/painel-iss/; banco: coleção "prefeituras", doc id = CNPJ só dígitos): 38 prefeituras com cartão editável (como obter a guia, link, login, onde está a senha, e-mail, telefone, SOFi/UE mais próxima, observações) → preencher, começando pelas 10 com ISS em aberto. Planilha anterior (Sheets) https://claude.ai/artifact/PKGqGkwXCB4dRfEXUYjzZi ficou substituída pelo painel
- [ ] RPNP (e-mail DF-2 de 09/12/2026): cancelar de imediato 2025/3812 (SEMAD 3900522, 4.500,00) + 2025/5558 (fonte 10 3900101, 3.734,04) = 8.234,04 na UE 1250057 e 0,29 na UE 1250058; cobrar da seção o cancelamento de 2023/2568 e 2025/4028 (ainda no saldo da 6.3.1.1 em 09/12). Consulta: 95›07 "Saldo de RP por Ano Origem" (informar o ano) ou Módulo Contábil 6.3.1.1
- [ ] RP em 15/12/2026 (6.3.1.1 = 209.594,61 C, 9 RPs; 95›07 por ano origem confere): 2023: 2568 (4900731) 9.667,54 · 2024: 7133 (3900731) a liquidar 106.378,77 + a pagar 246.350,00 · 2025 (93.548,30): 172 (3900602) 339,46 · 3261 (3900832) 311,62 · 3812 (3900522) 4.500,00 · 4028 (3900731) 5.595,92 · 4029 (3900731) 65.698,65 · 5558 (3900101, credor Tática 16.955.645/0001-18) 3.734,04 · 5560 (3900731, TIM 339040.04) 13.368,61. Fonte 73 = 2568, 7133, 4028, 4029, 5560 (200.709,49 a liquidar). Cancelamentos da DF-2 (3812 e 5558) AINDA NÃO feitos em 15/12
- [ ] Empenhos a tratar no fechamento (sem diárias; posição 10/12/2026): ação 4374 = 104 empenhos, 4.451.049,80, lista completa em controle/encerramento-2026/pendentes-4374-10-12-2026-sem-diarias.csv (fonte 73: 52 empenhos 2.197.681,92, capital 73 sem nenhuma liquidação, fecha 29/12 12h). Outras ações (10/12, sem diárias; CSVs empenhos-4365/4366/2060-10-12-2026.csv): 4365 = 5 empenhos 178.487,10 (3473, 3834, 3902, 3903, 4024) · 4366 emenda fonte 10.8 = 7 empenhos 65.311,55 (2938, 3116, 3117, 3635, 3900, 3901, 4388) · 2060 = 6 empenhos 7.698,32 (318, 2456–2460). Total geral sem diárias 10/12: 122 empenhos, 4.702.546,77. Credores já identificados: controle/encerramento-2026/credores-empenhos-pendentes.csv (+ em 10/12: 3899 Embratop Geo Tecnologias 03.497.158/0001-07, 449052.01, 622.080,00, emitido __/11, sem liquidação · 3965 Lukauto Pneumáticos e Peças 13.545.473/0001-16, 339030.23, 94.838,00 + reforço 22.414,60 · 886 Master Clean 30.142.119/0001-60 (339037.01; empenhado+reforço 556.441,80; liquidado bruto 490.232,03) · 984 Tática 16.955.645/0001-18 (339037.01; liquidado bruto 28.645,82; saldo 39.062,51) · 1339 Agência de Integração Empresa Escola 01.406.617/0001-74 (339039.52; empenhado líquido 228.519,98 após anulação de 30.000; liquidado 195.942,72) · 4039 Tech Master 49.835.498/0001-00, 449052.10, emitido 19/11 = contrato 9525645, e 4038 (16.339,17) provável parte de custeio do mesmo contrato; 4037 = contrato Epinet 9525660). Controle: painel e planilha em controle/painel-fechamento/ (3898 Aliança Militar 15.136.883/0001-39; 716 Ticket 08.273.364/0001-57, saldo 650.000,00 sem liquidação, candidato a anular). Decidir por empenho: anular (até 11/12) · liquidar até 31/12 (OP até 29/12 12h na fonte 73) · RPNP justificado
- [ ] Fonte 73 em 15/12/2026 (95›04 GC44, ação 4374, conferida: 72 empenhos, empenhado 5.062.098,56, saldo 2.130.169,06; sem diárias 54 empenhos 2.108.107,38; diárias 15.01 18 empenhos 22.061,68; lista em controle/encerramento-2026/empenhos-fonte73-15-12-2026.csv e documento empenhos-abertos-fonte-73-15-12-2026.docx). Mudanças desde 10/12: 886 saldo 23.926,51 · 1339 31.514,10 · 1879 25.197,30 · 4442 34.000,00 (era 51.000) · 1804 LIQUIDADO por inteiro em 14/12 (liq. 3 de 69.989,63, extrato 95›01 de 15/12; empenhado 104.490,00 + reforços 8.038,08 = liquidado 112.528,08; saldo 0) → liquidado a pagar, OP até 29/12 12h · 2936 Elevtech (elevadores 39.21, parcela mensal 202,90; liq. 17/09, 08/10, 10/11; reforço de 199,97 em 14/12 p/ a parcela de dezembro; saldo 202,90 = liquidar com NF de dezembro, não anular) · novos 4567 (30.18, 7.987,68) e 4691 (30.99, 6.200,00)
- [ ] Posição 28/12/2026 08:44 (95›04, já recebida — não pedir de novo): ação 4374 = 155 empenhos, saldo 3.699.551,51 (controle/encerramento-2026/empenhos-4374-28-12-2026.csv, com data, GMIFP, empenhado e saldo); ação 4365 = 4 empenhos, 150.300,40 (empenhos-4365-28-12-2026.csv); ação 2060 = 1 empenho, 318 Simpress 39.19 fonte 60.2, saldo 1.063,74 (empenhos-2060-28-12-2026.csv); ação 4366 = 5 empenhos 10.8, 19.836,90 (empenhos-4366-28-12-2026.csv). Total geral 3.870.752,55 (sem diárias 3.756.889,26). Abaixo de R$ 100: os mesmos 11 empenhos 39.26 de 23/12 (183,33). Fonte 73 sem diárias: 11 empenhos 542.167,49 (inclui 4566 capital 9.000,00); diárias 73: 4799–4807 (7.978,04)
- [ ] Reforçar emp. 320 (Tática fonte 60) em ~2.230,77 para a parcela de dezembro; pedir repasse à DF da liq. de 09/11 (3.447,25 líquido)

## Regras
- Análise de saldos de empenho para o fechamento (anulação/RPNP): NÃO incluir diárias (orientação do usuário, 02/12/2026)
- Dispensa por valor 2026 (Lei 14.133 art. 75, valores do Dec. federal 12.807/2025, vigentes desde 01/01/2026, conferir texto oficial): I obras/serviços de engenharia e manutenção de veículos R$ 130.984,20 · II demais compras/serviços R$ 65.492,11. Limite somado no exercício por unidade gestora e mesmo ramo de atividade (§1º, fracionamento); §7º: manutenção de veículos do órgão até R$ 10.478,74 (com peças) fica fora dessa soma

- Empenho 90 dias sem movimento é anulado (Dec. 37.924/96)
- Sempre que citar conta contábil (respostas e quizzes), trazer número + nome (ex.: 2.1.8.8.1.03 – INSS retido)
- Quizzes: só conteúdo FIXO e do uso da SOFi (o que o usuário pergunta ou envia): (1) códigos da dotação (elemento, item, fonte, IPU, IPE, ações); (2) códigos fixos de empenho/liquidação/pagamento (navegações, unid. financiadora, convênio, títulos, GMIFP, contas bancárias); (3) contas contábeis número + nome, o que se acha nelas e o fluxo entre elas. Nunca perguntar saldos ou valores que mudam
- Nomes de militares: o usuário autorizou (17/12/2026) citar nomes nas respostas quando pedir ou quando ajudar a conferir; NÃO gravar nomes, CPF ou contas bancárias em arquivos versionados no git nem em commits
- Simulador de treino: senha sempre "TREINO"; nunca pedir senha real
- Senhas de contas (e-mail, portais, prefeituras): o usuário AUTORIZOU guardar (18/12/2026), para ter acesso fácil. Guardar FORA do git (repositório vai para o GitHub), no local escolhido pelo usuário; aqui só registrar ONDE está cada senha. Claude não usa senha para entrar em conta
- CNPJ, CPF e números de conta: citar SEMPRE só com dígitos, sem pontos, barras e traços (pedido do usuário, 17/12/2026), ex.: 18715383000140
- Faltou informação necessária (nº do empenho, fonte/dotação fora da foto, e-mail do fornecedor etc.): PERGUNTAR antes, em uma linha, e só depois montar o e-mail/roteiro/histórico. Não entregar com "[nº]" nem com fonte presumida (pedido do usuário, 21/12/2026)
- Conferências e reconciliações: responder SÓ com o que NÃO bate (divergência, pendência, o que falta). Não listar o que já confere (é óbvio) — ex.: na conferência de repasses de cota, citar só os repasses com problema, com data/hora e nº dos relatórios (RV) envolvidos (pedido do usuário, 18/12/2026)
