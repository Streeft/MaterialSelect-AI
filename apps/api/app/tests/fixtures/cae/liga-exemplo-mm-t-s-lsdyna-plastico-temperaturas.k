*KEYWORD
$ MaterialSelect AI - cartao de material para LS-DYNA por temperatura
$ (*MAT_ELASTIC_VISCOPLASTIC_THERMAL)
$
$ Cartao elastoplastico com uma tabela por temperatura para pre-processamento
$ CAE. O modulo de Young e a curva plastica de cada temperatura saem das curvas
$ cadastradas, convertidas por regra declarada no proprio arquivo. As demais
$ propriedades sao pontos representativos de catalogo, independentes de
$ temperatura. O arquivo nao interpola nem extrapola, e propriedade nao
$ cadastrada foi omitida, nunca preenchida com zero nem com valor padrao.
$ Confira cada valor e o sistema de unidades antes de usar o cartao num modelo.
$
$ Material: Liga Exemplo CAE-1 (id 901; classe Metais)
$ Designacoes: sem designacao cadastrada
$ Composicao quimica (% em massa): sem composicao cadastrada
$ Composicao e designacoes sao informativas: nenhum campo do cartao as le.
$ Sistema de unidades: SI mm-t-s (mm, t, s, N, MPa, K)
$ Unidades base: comprimento mm, massa t (tonelada), tempo s, forca N, tensao
$ MPa, temperatura K
$ Valores convertidos da unidade canonica do catalogo pelo Pint.
$
$ Propriedades (valor completo; um campo de largura fixa pode arredondar):
$ densidade [RO] = 7.85E-09 t*mm^-3; qualidade: ESTIMADO; fonte: Fonte de teste
$ CAE; licenca: Licenca de teste CAE
$ modulo de Young [E]: um por temperatura, nas curvas abaixo
$ coeficiente de Poisson [PR] = 0.3 adimensional; qualidade: ESTIMADO; fonte:
$ Fonte de teste CAE; licenca: Licenca de teste CAE
$ coeficiente de expansao termica [ALPHA] = 1.2E-05 K^-1; qualidade: ESTIMADO;
$ fonte: Fonte de teste CAE; licenca: Licenca de teste CAE
$ condutividade termica: cadastrado, mas fora deste cartao (fora do *MAT_106;
$ pertence a um material termico, nao exportado (formato lsdyna-thermal))
$ calor especifico: cadastrado, mas fora deste cartao (fora do *MAT_106;
$ pertence a um material termico, nao exportado (formato lsdyna-thermal))
$ modulo de cisalhamento = 80769.2307692 MPa; qualidade: ESTIMADO; derivado: G =
$ E/2(1+nu), solido isotropico, a partir do E e do nu representativos do
$ catalogo (informativo: o material isotropico deste cartao e definido por E e
$ nu, e o solver calcula G a partir deles)
$ modulo volumetrico = 175000. MPa; qualidade: ESTIMADO; derivado: K =
$ E/3(1-2nu), solido isotropico, a partir do E e do nu representativos do
$ catalogo (informativo: o material isotropico deste cartao e definido por E e
$ nu, e o solver calcula K a partir deles)
$ temperatura de fusao: nao cadastrado
$
$ Familia de temperaturas (2): 293.15 K = 20. degC = 68. degF, 573.15 K = 300.
$ degC = 572. degF.
$ Temperatura no cartao em K. O campo de temperatura do seu modelo tem de usar a
$ mesma unidade.
$ Entre duas temperaturas quem interpola e o solver, nao este arquivo.
$
$ Curva plastica (D-119):
$ Curva tensao-deformacao: curva id 41 "Tracao CAE-1 (engenharia)"; qualidade:
$ ESTIMADO; fonte: Fonte de teste CAE; licenca: Licenca de teste CAE; citacao:
$ Curva inventada para teste nao e ensaio.
$ Serie exportada: posicao 0; condicoes declaradas: Tracao uniaxial, 20 C.
$ Temperatura da serie: 293.15 K = 20. degC = 68. degF. A tabela abaixo vale
$ nela.
$ Medida declarada pela fonte: engenharia (tensao e deformacao nominais).
$ Modulo de Young na temperatura da serie (ponto exato, sem interpolacao): curva
$ id 42 "Modulo de Young temperatura CAE-1"; qualidade: ESTIMADO; fonte: Fonte
$ de teste CAE; licenca: Licenca de teste CAE; citacao: Curva inventada para
$ teste nao e ensaio.
$ Modulo de Young representativo do catalogo (210000. MPa) NAO usado: o cartao
$ usa o E da temperatura da serie, o mesmo que separa a deformacao plastica.
$ Conversao engenharia -> verdadeira: sigma_t = sigma*(1+eps), eps_t =
$ ln(1+eps), valida so ate a tensao maxima de engenharia (estriccao).
$ Pontos depois da tensao maxima de engenharia descartados: 1.
$ Deformacao plastica: eps_p = eps_t - sigma_t/E, com o E acima.
$ Pontos do trecho elastico antes do limite elastico descartados: 1.
$ Limite elastico (ponto 2 da serie) ancorado em eps_p = 0; eps_p calculado
$ antes da ancoragem: -2.3431E-06.
$ Pontos depois do escoamento com eps_p < 0 descartados: 0.
$ Tabela plastica (4 pontos; tensao verdadeira em MPa, deformacao plastica
$ adimensional):
$ ponto 2 da serie: eps_p = 0.; sigma_t = 250.3125 MPa
$ ponto 3 da serie: eps_p = 0.00843533085317; sigma_t = 303. MPa
$ ponto 4 da serie: eps_p = 0.0467951641694; sigma_t = 399. MPa
$ ponto 5 da serie: eps_p = 0.110976685307; sigma_t = 470.4 MPa
$
$ Curva plastica (D-119):
$ Curva tensao-deformacao: curva id 41 "Tracao CAE-1 (engenharia)"; qualidade:
$ ESTIMADO; fonte: Fonte de teste CAE; licenca: Licenca de teste CAE; citacao:
$ Curva inventada para teste nao e ensaio.
$ Serie exportada: posicao 1; condicoes declaradas: Tracao uniaxial, 20 C.
$ Temperatura da serie: 573.15 K = 300. degC = 572. degF. A tabela abaixo vale
$ nela.
$ Medida declarada pela fonte: engenharia (tensao e deformacao nominais).
$ Modulo de Young na temperatura da serie (ponto exato, sem interpolacao): curva
$ id 42 "Modulo de Young temperatura CAE-1"; qualidade: ESTIMADO; fonte: Fonte
$ de teste CAE; licenca: Licenca de teste CAE; citacao: Curva inventada para
$ teste nao e ensaio.
$ Modulo de Young representativo do catalogo (210000. MPa) NAO usado: o cartao
$ usa o E da temperatura da serie, o mesmo que separa a deformacao plastica.
$ Conversao engenharia -> verdadeira: sigma_t = sigma*(1+eps), eps_t =
$ ln(1+eps), valida so ate a tensao maxima de engenharia (estriccao).
$ Pontos depois da tensao maxima de engenharia descartados: 0.
$ Deformacao plastica: eps_p = eps_t - sigma_t/E, com o E acima.
$ Pontos do trecho elastico antes do limite elastico descartados: 1.
$ Limite elastico (ponto 2 da serie) ancorado em eps_p = 0; eps_p calculado
$ antes da ancoragem: -1.49967E-06.
$ Pontos depois do escoamento com eps_p < 0 descartados: 0.
$ Tabela plastica (3 pontos; tensao verdadeira em MPa, deformacao plastica
$ adimensional):
$ ponto 2 da serie: eps_p = 0.; sigma_t = 180.18 MPa
$ ponto 3 da serie: eps_p = 0.0185559606295; sigma_t = 224.4 MPa
$ ponto 4 da serie: eps_p = 0.0752810411361; sigma_t = 302.4 MPa
$
$ MID = 1, tabela 1 e curvas 2 a 4: troque se os numeros ja estiverem em uso no
$ seu modelo.
$ LCSS = tabela 1: uma curva por temperatura. Fora delas o solver usa a da ponta
$ mais proxima. O cartao 2 fica em branco: e ignorado com esta opcao.
$ LCE = curva 2: E por temperatura. O E do cartao 1 e ignorado.
$ C, P e as curvas de escala em branco: sem dependencia da taxa (o catalogo nao
$ a tem).
$ SIGY = escoamento da temperatura mais baixa; com LCSS vale a curva.
$ O manual exige que as curvas de uma tabela terminem na mesma deformacao. Todas
$ foram cortadas em eps_p = 0.075281041, a menor das ultimas deformacoes. O
$ ponto do corte fica na reta entre dois pontos cadastrados. Depois dele vale a
$ extrapolacao do solver.
$ 293.15 K = 20. degC = 68. degF: 1 pontos descartados no corte, 4 escritos.
$ 573.15 K = 300. degC = 572. degF: 0 pontos descartados no corte, 3 escritos.
*MAT_ELASTIC_VISCOPLASTIC_THERMAL_TITLE
Liga Exemplo CAE-1
$#     mid        ro         e        pr      sigy     alpha      lcss
         1  7.85E-09   200000.       0.3  250.3125   1.2E-05         1
$#     qr1       cr1       qr2       cr2       qx1       cx1       qx2       cx2

$#       c         p       lce      lcpr    lcsigy       lcr       lcx    lcalph
                             2
$#     lcc       lcp

$ Curva LCE: temperatura x modulo de Young
*DEFINE_CURVE
$#    lcid      sidr       sfa       sfo      offa      offo    dattyp
         2
$#                a1                  o1
              293.15             200000.
              573.15             180000.
$ Tabela LCSS: uma temperatura por cartao, em ordem crescente
*DEFINE_TABLE
$#    tbid
         1
$#             value
              293.15
              573.15
*DEFINE_CURVE
$#    lcid      sidr       sfa       sfo      offa      offo    dattyp
         3
$#                a1                  o1
                  0.            250.3125
    0.00843533085317                303.
     0.0467951641694                399.
     0.0752810411361       430.689676084
*DEFINE_CURVE
$#    lcid      sidr       sfa       sfo      offa      offo    dattyp
         4
$#                a1                  o1
                  0.              180.18
     0.0185559606295               224.4
     0.0752810411361               302.4
*END
