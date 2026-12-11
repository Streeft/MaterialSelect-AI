"""Seed the database with synthetic demonstration data.

The five materials below are FICTITIOUS. Their property values are invented to
exercise the system's features — unit conversion, intervals, missing data and
uncertainty — not to describe any real material. Running this module is
idempotent: it will not duplicate rows on repeated runs.

Run with::

    python -m app.db.seed
"""

from __future__ import annotations

import os
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db.base import Base, SessionLocal, engine
from app.db.link_demo_processes import sync_demo_process_links
from app.db.process_catalog_ashby import (
    ASHBY_PROCESS_ATTRIBUTE_VALUES,
    ASHBY_PROCESS_CLASSES,
    ASHBY_PROCESSES,
)
from app.db.property_catalog_extended import EXTENDED_PROPERTIES, ROCKWELL_PROPERTIES
from app.db.seed_demo_cae import seed_demo_cae_values
from app.domain.composition import build_composition_entry, validate_composition
from app.domain.curves import PointInput, SeriesInput, build_curve
from app.domain.data_quality import (
    build_interval_value,
    build_scalar_value,
    missing_value,
)
from app.domain.session_token import hash_session_token
from app.models.battery_chemistry import BatteryChemistry
from app.models.enums import (
    BetterDirection,
    CurveKind,
    DataQuality,
    DesignationSystem,
    ProcessAttributeKind,
    PropertyCategory,
)
from app.models.material import Material
from app.models.material_class import MaterialClass
from app.models.material_composition import MaterialCompositionEntry
from app.models.material_curve import MaterialCurve
from app.models.material_designation import MaterialDesignation
from app.models.material_property_value import MaterialPropertyValue
from app.models.performance_index import PerformanceIndex
from app.models.process import MaterialProcess, Process, ProcessClass
from app.models.process_attribute import ProcessAttributeDefinition, ProcessAttributeValue
from app.models.project import Project
from app.models.property_definition import PropertyDefinition
from app.models.source import Source
from app.models.transport_mode import TransportMode
from app.models.user import User, UserSession
from app.repositories.curve_repository import curve_rows
from app.repositories.material_repository import MaterialRepository
from app.repositories.subscription_repository import SubscriptionRepository

DEMO_SOURCE_REFERENCE = "Conjunto de dados de exemplo do MaterialSelect."

# Stable, fictitious Google `sub` for the E2E fixture user — never a real
# Google identity, since this row is never reached through the OAuth flow.
E2E_USER_GOOGLE_SUB = "e2e-fixture-user"

# Fictitious Stripe ids for the same fixture user. No Stripe account ever sees
# them: the subscription gate reads only the local `status` column, so an
# invented customer id is enough to make the E2E browser a paying user.
E2E_STRIPE_CUSTOMER_ID = "cus_e2e_seed"
E2E_STRIPE_SUBSCRIPTION_ID = "sub_e2e_seed"

# --- Taxonomy -------------------------------------------------------------
#
# O texto de família (P1-4) tem o mesmo estatuto dos **nomes** de processo mais
# abaixo: é caracterização corrente de engenharia de materiais — o vocabulário
# com que qualquer curso apresenta as cinco famílias —, escrita aqui com
# palavras próprias, e não dado medido nem transcrição de catálogo de terceiro.
# Nada nestes campos é comparado, convertido, ranqueado ou plotado; eles não são
# valor de propriedade, e é por isso que não caem sob o princípio 1.
#
# `elastomeros` fica **sem texto de propósito**, como `condutividade_termica`
# fica sem valor: é o estado "ninguém escreveu", e a demonstração precisa
# mostrá-lo com rótulo escrito (D-24) em vez de um painel vazio que o leitor
# teria de interpretar.
CLASSES = [
    {
        "name": "Metais",
        "slug": "metais",
        "characteristics": (
            "Ligas cristalinas: módulo e densidade altos, dúcteis, condutoras de "
            "calor e eletricidade, e tolerantes a dano — deformam antes de romper."
        ),
        "applications": (
            "Estrutura e componentes que carregam carga: peças de máquina, "
            "perfis, fixadores, trocadores de calor."
        ),
    },
    {
        "name": "Polímeros",
        "slug": "polimeros",
        "characteristics": (
            "Cadeias longas: densidade e módulo baixos, isolantes, moldáveis em "
            "forma complexa a baixo custo por peça, com temperatura de serviço limitada."
        ),
        "applications": (
            "Carcaças, embalagem, isolamento elétrico e térmico, componentes de "
            "grande série em que a forma importa mais que a rigidez."
        ),
    },
    {
        "name": "Cerâmicas",
        "slug": "ceramicas",
        "characteristics": (
            "Ligações fortes e direcionais: módulo e dureza altos, refratárias e "
            "resistentes a desgaste — e frágeis, porque não têm mecanismo de escoamento."
        ),
        "applications": (
            "Revestimento refratário, ferramenta de corte, isolante elétrico de "
            "alta temperatura, superfície sujeita a desgaste."
        ),
    },
    {
        "name": "Compósitos",
        "slug": "compositos",
        "characteristics": (
            "Reforço numa matriz: rigidez e resistência específicas altas, "
            "propriedades anisotrópicas, e desempenho que depende da direção da fibra."
        ),
        "applications": (
            "Estrutura em que massa é penalizada: aeronáutica, esportivo, " "vasos de pressão, pás."
        ),
    },
    # Sem texto de propósito — ver a nota acima.
    {"name": "Elastômeros", "slug": "elastomeros"},
]

# --- Property catalogue ---------------------------------------------------
# canonical_unit uses Pint-parsable unit strings.
PROPERTIES = [
    {
        "slug": "densidade",
        "name": "Densidade",
        "symbol": "ρ",
        "category": PropertyCategory.FISICA,
        "physical_dimension": "[mass] / [length] ** 3",
        "canonical_unit": "kg/m**3",
        "accepted_units": ["kg/m**3", "g/cm**3"],
        "display_unit": "g/cm**3",
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    {
        "slug": "modulo_young",
        "name": "Módulo de Young",
        "symbol": "E",
        "category": PropertyCategory.MECANICA,
        "physical_dimension": "[mass] / [length] / [time] ** 2",
        "canonical_unit": "Pa",
        "accepted_units": ["Pa", "MPa", "GPa"],
        "display_unit": "GPa",
        "is_interval": False,
        "better_direction": BetterDirection.HIGHER,
    },
    {
        "slug": "limite_escoamento",
        "name": "Limite de escoamento",
        "symbol": "σy",
        "category": PropertyCategory.MECANICA,
        "physical_dimension": "[mass] / [length] / [time] ** 2",
        "canonical_unit": "Pa",
        "accepted_units": ["Pa", "MPa", "GPa"],
        "display_unit": "MPa",
        "is_interval": True,
        "better_direction": BetterDirection.HIGHER,
    },
    {
        "slug": "resistencia_tracao",
        "name": "Resistência à tração",
        "symbol": "σu",
        "category": PropertyCategory.MECANICA,
        "physical_dimension": "[mass] / [length] / [time] ** 2",
        "canonical_unit": "Pa",
        "accepted_units": ["Pa", "MPa", "GPa"],
        "display_unit": "MPa",
        "is_interval": False,
        "better_direction": BetterDirection.HIGHER,
    },
    {
        "slug": "dureza",
        "name": "Dureza (Vickers)",
        "symbol": "HV",
        "category": PropertyCategory.MECANICA,
        "physical_dimension": "",  # HV is treated as dimensionless here
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "is_interval": False,
        "better_direction": BetterDirection.HIGHER,
    },
    {
        "slug": "temp_max_servico",
        "name": "Temperatura máxima de serviço",
        "symbol": "Tmax",
        "category": PropertyCategory.TERMICA,
        "physical_dimension": "[temperature]",
        "canonical_unit": "kelvin",
        "accepted_units": ["kelvin", "degC"],
        "display_unit": "degC",
        "is_interval": False,
        "better_direction": BetterDirection.HIGHER,
    },
    {
        "slug": "condutividade_termica",
        "name": "Condutividade térmica",
        "symbol": "k",
        "category": PropertyCategory.TERMICA,
        "physical_dimension": "[mass] * [length] / [time] ** 3 / [temperature]",
        "canonical_unit": "W/(m*K)",
        "accepted_units": ["W/(m*K)"],
        "is_interval": False,
        "better_direction": BetterDirection.NEUTRAL,
    },
    {
        "slug": "custo_massa",
        "name": "Custo por massa",
        "symbol": "Cm",
        "category": PropertyCategory.ECONOMICA,
        "physical_dimension": "",  # currency per mass; treated as dimensionless proxy
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    # --- environmental (P3, Eco Audit) ------------------------------------
    #
    # Energy is a dimension Pint knows, so MJ/kg is audited like any other
    # derived unit. A CO₂ footprint is kilograms of one substance per kilogram
    # of another, and Pint has no notion of substance — it flattens the ratio to
    # dimensionless, exactly as it does for money. So these two follow
    # `custo_massa`: dimensionless in the catalogue, "kg de CO₂" in words on
    # every surface that prints them.
    {
        "slug": "energia_incorporada",
        "name": "Energia incorporada (produção primária)",
        "symbol": "Hm",
        "category": PropertyCategory.AMBIENTAL,
        "physical_dimension": "[length] ** 2 / [time] ** 2",
        "canonical_unit": "MJ/kg",
        "accepted_units": ["MJ/kg", "kJ/kg"],
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    {
        "slug": "pegada_co2",
        "name": "Pegada de CO₂ (produção primária)",
        "symbol": "CO₂m",
        "category": PropertyCategory.AMBIENTAL,
        "physical_dimension": "",  # kg de CO₂ por kg de material; ver nota acima
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    {
        "slug": "energia_reciclagem",
        "name": "Energia de reciclagem",
        "symbol": "Hr",
        "category": PropertyCategory.AMBIENTAL,
        "physical_dimension": "[length] ** 2 / [time] ** 2",
        "canonical_unit": "MJ/kg",
        "accepted_units": ["MJ/kg", "kJ/kg"],
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    {
        "slug": "co2_reciclagem",
        "name": "Pegada de CO₂ da reciclagem",
        "symbol": "CO₂r",
        "category": PropertyCategory.AMBIENTAL,
        "physical_dimension": "",  # kg de CO₂ por kg de material; ver nota acima
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "is_interval": False,
        "better_direction": BetterDirection.LOWER,
    },
    # --- CAE card (D-104, TM5-a, D-124) ----------------------------------
    #
    # The three slugs `app/exporters/cae/quantities.py` reads and nothing
    # defined until D-124. Only the *definition* is reference data; no real
    # value is written anywhere. The demo catalogue fills all three for every
    # demo material (`app.db.seed_demo_cae`), so none sits at ~0 % on the
    # dashboard — the D-69 objection to an empty definition. The canonical
    # units are the ones the official bundle must declare too: the importer
    # refuses a bundle whose canonical unit differs (D-102).
    {
        "slug": "coef_poisson",
        "name": "Coeficiente de Poisson",
        "symbol": "ν",
        "category": PropertyCategory.MECANICA,
        "physical_dimension": "",
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "is_interval": False,
        "better_direction": BetterDirection.NEUTRAL,
        "allows_log_scale": False,
    },
    {
        "slug": "coef_expansao_termica",
        "name": "Coeficiente de expansão térmica",
        "symbol": "α",
        "category": PropertyCategory.TERMICA,
        "physical_dimension": "1 / [temperature]",
        "canonical_unit": "1/K",
        "accepted_units": ["1/K"],
        "is_interval": False,
        "better_direction": BetterDirection.NEUTRAL,
    },
    {
        "slug": "calor_especifico",
        "name": "Calor específico",
        "symbol": "cp",
        "category": PropertyCategory.TERMICA,
        "physical_dimension": "[length] ** 2 / [time] ** 2 / [temperature]",
        "canonical_unit": "J/(kg*K)",
        "accepted_units": ["J/(kg*K)", "kJ/(kg*K)"],
        "is_interval": False,
        "better_direction": BetterDirection.NEUTRAL,
    },
]

#: As 15 de sempre (D-188): o núcleo que cada material dos lotes JSON do D-185
#: traz completo. As 33 do catálogo ampliado vêm depois, de módulo próprio.
CORE_SLUGS: frozenset[str] = frozenset(spec["slug"] for spec in PROPERTIES)
PROPERTIES = [*PROPERTIES, *EXTENDED_PROPERTIES, *ROCKWELL_PROPERTIES]  # D-188, D-255

#: Rótulo da fonte fictícia de demonstração, nomeado para o seeder não repetir
#: a string (o mesmo motivo de `BATTERY_SOURCE_LABEL` logo abaixo).
DEMO_SOURCE_LABEL = "Dataset Demo MaterialSelect"

# --- Sources --------------------------------------------------------------
SOURCES = [
    {
        "label": DEMO_SOURCE_LABEL,
        "reference": DEMO_SOURCE_REFERENCE,
        "is_demo": True,
        "license_label": "Conjunto de exemplo próprio do MaterialSelect — não é conteúdo de terceiro",
    },
    {
        # Diferente do conjunto acima: estes números **não** são fictícios, são
        # de literatura pública. Por isso a fonte é própria e a licença diz o
        # que é — o compromisso do M1 é registrar a procedência, e um número
        # real escondido sob o rótulo "fictício" seria o oposto disso.
        "label": "Literatura de baterias (compilação)",
        "reference": (
            "Valores de célula compilados de literatura técnica pública. A "
            "citação específica de cada química fica na própria linha, em "
            "`battery_chemistry.citation`."
        ),
        "is_demo": False,
        "license_label": (
            "Valores factuais de literatura publicada, citados por linha; "
            "nenhum texto, tabela ou base de dados de terceiro é reproduzido"
        ),
    },
]

#: Rótulo da fonte acima, nomeado para o seeder não repetir a string.
BATTERY_SOURCE_LABEL = "Literatura de baterias (compilação)"

# --- Battery cell chemistries (P4, D-69) ----------------------------------
# Números de literatura padrão, compilados como conjunto de demonstração. Cada
# linha guarda a **sua** citação: as nove não saíram do mesmo lugar, e achatá-las
# num rótulo único tiraria a única informação que permite conferir um valor.
#
# Unidades canônicas, fixadas aqui e não escolhidas no ponto de uso:
#   nominal_voltage V | specific_energy Wh/kg | energy_density Wh/L
#   specific_power W/kg | cell_cost_per_kwh (moeda da fonte: USD)
#   thermal_runaway_temp_c / operating_temp_*_c °C | c-rates em C
BATTERY_CHEMISTRIES = [
    {
        "slug": "lfp",
        "name": "Fosfato de Ferro-Lítio (LFP)",
        "formula": "LiFePO4",
        "nominal_voltage": 3.2,
        "specific_energy": 160.0,
        "energy_density": 350.0,
        "specific_power": 1500.0,
        "cycle_efficiency": 0.95,
        "cycle_life": 3500,
        "cell_cost_per_kwh": 75.0,
        "thermal_safety": "ALTA",
        "thermal_runaway_temp_c": 270.0,
        "operating_temp_min_c": -20.0,
        "operating_temp_max_c": 60.0,
        "max_continuous_c_rate": 3.0,
        "peak_c_rate": 5.0,
        "description": "Química de cátodo de olivina com ligação P-O covalente de altíssima estabilidade térmica. Livre de cobalto e níquel, oferece excepcional segurança contra fuga térmica e ciclo de vida estendido.",
        "advantages": [
            "Excepcional estabilidade térmica e resistência à fuga térmica",
            "Ciclo de vida longo (3000-5000 ciclos)",
            "Livre de níquel e cobalto (menor risco na cadeia de suprimentos)",
            "Excelente custo por ciclo e tolerância a sobrecarga",
        ],
        "limitations": [
            "Menor energia específica que NMC/NCA (~160 Wh/kg)",
            "Curva de tensão muito plana (dificulta estimativa de SoC)",
            "Desempenho degradado em temperaturas abaixo de 0 °C",
        ],
        "typical_applications": [
            "Veículos elétricos urbanos e comerciais",
            "Armazenamento estacionário residencial e em rede (BESS)",
            "Ferramentas elétricas industriais",
        ],
        "citation": "Linden's Handbook of Batteries (4th Ed.); Tarascon & Armand (Nature 2001)",
        "display_order": 1,
    },
    {
        "slug": "nmc_622",
        "name": "Níquel-Manganês-Cobalto 6:2:2 (NMC-622)",
        "formula": "LiNi0.6Mn0.2Co0.2O2",
        "nominal_voltage": 3.65,
        "specific_energy": 230.0,
        "energy_density": 580.0,
        "specific_power": 1800.0,
        "cycle_efficiency": 0.95,
        "cycle_life": 1800,
        "cell_cost_per_kwh": 100.0,
        "thermal_safety": "MEDIA",
        "thermal_runaway_temp_c": 210.0,
        "operating_temp_min_c": -20.0,
        "operating_temp_max_c": 55.0,
        "max_continuous_c_rate": 2.5,
        "peak_c_rate": 4.0,
        "description": "Equilíbrio clássico da indústria automotiva combinando alto teor de níquel (energia), manganês (estabilidade estrutural) e cobalto (condutividade).",
        "advantages": [
            "Excelente balanço entre densidade energética, potência e vida útil",
            "Curva de descarga inclinada facilitando medição precisa de SoC",
            "Cadeia de produção e reciclagem madura globalmente",
        ],
        "limitations": [
            "Requer cobalto e níquel em teores consideráveis",
            "Temperatura de fuga térmica moderada (~210 °C)",
            "Exige sistema ativo de gerenciamento térmico (BTMS)",
        ],
        "typical_applications": [
            "Veículos elétricos de passeio (médio/longo alcance)",
            "Drones industriais e aeroespacial leve",
            "Eletrônicos portáteis de alta performance",
        ],
        "citation": "Reddy, Linden's Handbook of Batteries (2011); BloombergNEF Battery Survey",
        "display_order": 2,
    },
    {
        "slug": "nmc_811",
        "name": "Níquel-Manganês-Cobalto 8:1:1 (NMC-811)",
        "formula": "LiNi0.8Mn0.1Co0.1O2",
        "nominal_voltage": 3.7,
        "specific_energy": 265.0,
        "energy_density": 660.0,
        "specific_power": 2100.0,
        "cycle_efficiency": 0.95,
        "cycle_life": 1300,
        "cell_cost_per_kwh": 110.0,
        "thermal_safety": "MODERADA",
        "thermal_runaway_temp_c": 195.0,
        "operating_temp_min_c": -15.0,
        "operating_temp_max_c": 50.0,
        "max_continuous_c_rate": 3.0,
        "peak_c_rate": 5.0,
        "description": "Formulação rica em níquel para maximizar a densidade de energia e reduzir o conteúdo de cobalto a 10%. Padrão moderno em VEs premium.",
        "advantages": [
            "Altíssima densidade energética gravimétrica e volumétrica",
            "Menor dependência de cobalto em comparação com NMC-111 e LCO",
            "Reduz significativamente a massa do pack veicular",
        ],
        "limitations": [
            "Sensibilidade térmica aumentada e menor temperatura de decomposição",
            "Degradação de ciclo mais acelerada sob alta temperatura e 100% SoC",
            "Exige arquiteturas rigorosas de isolamento celular contra propagação",
        ],
        "typical_applications": [
            "Veículos elétricos de alta autonomia (>500 km)",
            "Aeronaves elétricas leves (eVTOL)",
            "Drones de longa permanência",
        ],
        "citation": "Doeff et al. (Chem. Rev. 2020); BloombergNEF Technology Outlook",
        "display_order": 3,
    },
    {
        "slug": "nca",
        "name": "Níquel-Cobalto-Alumínio (NCA)",
        "formula": "LiNiCoAlO2",
        "nominal_voltage": 3.65,
        "specific_energy": 255.0,
        "energy_density": 630.0,
        "specific_power": 2300.0,
        "cycle_efficiency": 0.94,
        "cycle_life": 1200,
        "cell_cost_per_kwh": 112.0,
        "thermal_safety": "MODERADA",
        "thermal_runaway_temp_c": 190.0,
        "operating_temp_min_c": -20.0,
        "operating_temp_max_c": 50.0,
        "max_continuous_c_rate": 3.5,
        "peak_c_rate": 6.0,
        "description": "Substitui o manganês por alumínio para estabilizar o cátodo de alto níquel. Combina densidade energética extrema com alta potência específica.",
        "advantages": [
            "Excelente potência específica de aceleração",
            "Densidade de energia comparável ao NMC-811",
            "Ampla base de validação em veículos esportivos e de ponta",
        ],
        "limitations": [
            "Vulnerável a superaquecimento se o BMS falhar",
            "Custo elevado e reciclabilidade complexa",
            "Ciclo de vida ligeiramente inferior ao LFP e NMC-622",
        ],
        "typical_applications": [
            "Veículos elétricos de alta aceleração/performance",
            "Ferramentas sem fio de alto torque",
            "Aplicações militares e aeroespaciais",
        ],
        "citation": "Whittingham (Chem. Rev. 2004); Linden's Handbook of Batteries",
        "display_order": 4,
    },
    {
        "slug": "lco",
        "name": "Óxido de Cobalto-Lítio (LCO)",
        "formula": "LiCoO2",
        "nominal_voltage": 3.7,
        "specific_energy": 200.0,
        "energy_density": 550.0,
        "specific_power": 900.0,
        "cycle_efficiency": 0.92,
        "cycle_life": 800,
        "cell_cost_per_kwh": 135.0,
        "thermal_safety": "BAIXA",
        "thermal_runaway_temp_c": 150.0,
        "operating_temp_min_c": -10.0,
        "operating_temp_max_c": 45.0,
        "max_continuous_c_rate": 1.0,
        "peak_c_rate": 2.0,
        "description": "A química pioneira do íon-lítio (Goodenough, 1980). Cátodo estratificado com 60% de cobalto em massa. Excelente densidade volumétrica em pequenos formatos, mas baixa tolerância a sobreaquecimento.",
        "advantages": [
            "Densidade volumétrica compacta para gadgets",
            "Baixa autodescarga (<2% ao mês)",
            "Maturação fabril de mais de 30 anos",
        ],
        "limitations": [
            "Custo muito elevado devido ao teor maciço de cobalto",
            "Baixa segurança térmica (~150 °C fuga térmica)",
            "Vida útil reduzida e inadequada para tração pesada",
        ],
        "typical_applications": [
            "Smartphones e tablets",
            "Notebooks ultrafinos",
            "Câmeras e dispositivos médicos portáteis",
        ],
        "citation": "Goodenough & Park (JACS 2013); Linden's Handbook (4th Ed.)",
        "display_order": 5,
    },
    {
        "slug": "lto",
        "name": "Titanato de Lítio (LTO)",
        "formula": "Li4Ti5O12",
        "nominal_voltage": 2.4,
        "specific_energy": 85.0,
        "energy_density": 180.0,
        "specific_power": 4000.0,
        "cycle_efficiency": 0.97,
        "cycle_life": 18000,
        "cell_cost_per_kwh": 280.0,
        "thermal_safety": "MUITO_ALTA",
        "thermal_runaway_temp_c": 350.0,
        "operating_temp_min_c": -35.0,
        "operating_temp_max_c": 65.0,
        "max_continuous_c_rate": 10.0,
        "peak_c_rate": 20.0,
        "description": "Substitui o ânodo de grafite por titanato de lítio (estrutura espinélio com variação volumétrica nula / zero-strain). Elimina a formação de dendritos de lítio e possibilita recarga em menos de 10 minutos com vida quase ilimitada.",
        "advantages": [
            "Ciclo de vida imenso (15.000 a 25.000 ciclos)",
            "Recarga ultrarrápida (10C a 20C sem degradação)",
            "Operação excelente em frio extremo até -35 °C",
            "Segurança intrínseca absoluta (não forma dendritos)",
        ],
        "limitations": [
            "Baixa tensão nominal (2.4 V) e baixa energia específica (~85 Wh/kg)",
            "Custo de aquisição inicial significativamente superior",
            "Pack fica volumoso e pesado para veículos leves de longa autonomia",
        ],
        "typical_applications": [
            "Ônibus elétricos com recarga de oportunidade em paradas (flash charging)",
            "Estabilização de frequência em redes elétricas (grid regulation)",
            "Trens elétricos e empilhadeiras de ciclo contínuo 24/7",
        ],
        "citation": "Zaghib et al. (J. Power Sources 2013); Ashby Energy Storage Profiles",
        "display_order": 6,
    },
    {
        "slug": "sodio_ion",
        "name": "Íon de Sódio (Na-ion)",
        "formula": "Na-ion",
        "nominal_voltage": 3.1,
        "specific_energy": 145.0,
        "energy_density": 285.0,
        "specific_power": 1600.0,
        "cycle_efficiency": 0.92,
        "cycle_life": 2600,
        "cell_cost_per_kwh": 60.0,
        "thermal_safety": "ALTA",
        "thermal_runaway_temp_c": 260.0,
        "operating_temp_min_c": -25.0,
        "operating_temp_max_c": 55.0,
        "max_continuous_c_rate": 3.0,
        "peak_c_rate": 5.0,
        "description": "Tecnologia sustentável que emprega sódio abundante na crosta terrestre em vez de lítio, e folha de alumínio em ambos os eletrodos (sem cobre). Pode ser descarregada a 0 V sem danos estruturais, simplificando o frete aéreo.",
        "advantages": [
            "Custo de matérias-primas muito inferior (abundância de sódio)",
            "Elimina folha de cobre (usa alumínio no ânodo e cátodo)",
            "Pode ser transportada a 0 V com risco de incêndio nulo em trânsito",
            "Excelente retenção de capacidade em baixas temperaturas (-20 °C)",
        ],
        "limitations": [
            "Densidade energética intermediária (~145 Wh/kg, abaixo de NMC)",
            "Raio iônico do sódio maior que o lítio (maior expansão mecânica)",
            "Indústria de produção em estágio inicial de escalonamento",
        ],
        "typical_applications": [
            "Sistemas BESS de armazenamento de energia renovável",
            "Veículos elétricos de baixo custo e micro-mobilidade",
            "Sistemas de no-break (UPS) telecom",
        ],
        "citation": "Barker et al. (Nat. Energy 2020); CATL Sodium-ion Whitepaper 2023",
        "display_order": 7,
    },
    {
        "slug": "chumbo_acido",
        "name": "Chumbo-Ácido Selada (VRLA/AGM)",
        "formula": "Pb-Acid",
        "nominal_voltage": 2.0,
        "specific_energy": 38.0,
        "energy_density": 75.0,
        "specific_power": 260.0,
        "cycle_efficiency": 0.8,
        "cycle_life": 450,
        "cell_cost_per_kwh": 65.0,
        "thermal_safety": "ALTA",
        "thermal_runaway_temp_c": 300.0,
        "operating_temp_min_c": -20.0,
        "operating_temp_max_c": 50.0,
        "max_continuous_c_rate": 0.5,
        "peak_c_rate": 2.0,
        "description": "A química eletroquímica secundária mais antiga (Planté, 1859). Robusta e com reciclagem em circuito fechado próxima de 99%, porém extremamente pesada e com ciclo de vida restrito.",
        "advantages": [
            "Custo de aquisição inicial acessível",
            "Infraestrutura de reciclagem universalmente estabelecida (>98%)",
            "Comportamento confiável e tolerância a flutuação de tensão",
        ],
        "limitations": [
            "Densidade de energia gravimétrica muito baixa (35-40 Wh/kg)",
            "Ciclo de vida reduzido (300-500 ciclos sob 80% DoD)",
            "Massa proibitiva para tração de alta performance",
        ],
        "typical_applications": [
            "Partida de motores a combustão interna (baterias SLI 12V)",
            "No-breaks (UPS) estáticos convencionais",
            "Sistemas auxiliares de subestações",
        ],
        "citation": "Pavlov, Lead-Acid Batteries (Elsevier 2017); Ashby Materials and Energy",
        "display_order": 8,
    },
    {
        "slug": "nimh",
        "name": "Níquel-Hidreto Metálico (NiMH)",
        "formula": "NiMH",
        "nominal_voltage": 1.2,
        "specific_energy": 75.0,
        "energy_density": 170.0,
        "specific_power": 600.0,
        "cycle_efficiency": 0.78,
        "cycle_life": 850,
        "cell_cost_per_kwh": 130.0,
        "thermal_safety": "ALTA",
        "thermal_runaway_temp_c": 250.0,
        "operating_temp_min_c": -20.0,
        "operating_temp_max_c": 50.0,
        "max_continuous_c_rate": 1.5,
        "peak_c_rate": 3.0,
        "description": "Substituiu o níquel-cádmio eliminando o cádmio tóxico. Foi a espinha dorsal dos primeiros veículos híbridos comerciais (e.g. Toyota Prius gerações 1-3). Resistente a abusos, mas com taxa de autodescarga e custo relativamente altos.",
        "advantages": [
            "Livre de metais pesados tóxicos como cádmio ou chumbo",
            "Alta segurança intrínseca e tolerância mecânica",
            "Histórico comprovado em tração híbrida",
        ],
        "limitations": [
            "Tensão de célula muito baixa (1.2 V, exige muitas células em série)",
            "Autodescarga moderada a alta",
            "Eficiência de ciclo inferior às de lítio (~78%)",
        ],
        "typical_applications": [
            "Veículos híbridos convencionais (HEV)",
            "Equipamentos médicos portáteis",
            "Eletrônicos e brinquedos recarregáveis (substituição de pilhas AA)",
        ],
        "citation": "Ovshinsky et al. (Science 1993); Ashby Selection Guidelines",
        "display_order": 9,
    },
]


# --- Performance indices (classic Ashby merit indices) --------------------
# Expressions reference property slugs; the safe parser validates them.
PERFORMANCE_INDICES = [
    {
        "name": "Rigidez específica",
        "slug": "rigidez-especifica",
        "expression": "modulo_young / densidade",
        "goal": "maximize",
        "description": "Módulo de Young por unidade de massa (E/ρ).",
        "assumptions": {
            "funcao": "Componente sob rigidez",
            "geometria": "Livre",
            "objetivo": "Minimizar massa",
            "restricao": "Rigidez especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Resistência específica",
        "slug": "resistencia-especifica",
        "expression": "resistencia_tracao / densidade",
        "goal": "maximize",
        "description": "Resistência à tração por unidade de massa (σ/ρ).",
        "assumptions": {
            "funcao": "Tirante sob tração",
            "geometria": "Área livre",
            "objetivo": "Minimizar massa",
            "restricao": "Resistência especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Viga leve limitada por rigidez",
        "slug": "viga-leve-rigidez",
        "expression": "sqrt(modulo_young) / densidade",
        "goal": "maximize",
        "description": "Índice E^(1/2)/ρ para vigas leves e rígidas.",
        "assumptions": {
            "funcao": "Viga em flexão",
            "geometria": "Seção livre, comprimento fixo",
            "objetivo": "Minimizar massa",
            "restricao": "Rigidez à flexão especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Viga leve limitada por resistência",
        "slug": "viga-leve-resistencia",
        "expression": "limite_escoamento ** (2 / 3) / densidade",
        "goal": "maximize",
        "description": "Índice σy^(2/3)/ρ para vigas leves que não podem escoar.",
        "assumptions": {
            "funcao": "Viga em flexão",
            "geometria": "Seção livre, comprimento fixo",
            "objetivo": "Minimizar massa",
            "restricao": "Momento fletor especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Placa leve limitada por rigidez",
        "slug": "placa-leve-rigidez",
        "expression": "cbrt(modulo_young) / densidade",
        "goal": "maximize",
        "description": "Índice E^(1/3)/ρ para placas leves e rígidas.",
        "assumptions": {
            "funcao": "Placa em flexão",
            "geometria": "Espessura livre, área fixa",
            "objetivo": "Minimizar massa",
            "restricao": "Rigidez à flexão especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    # --- cost twins (P3, D-65) --------------------------------------------
    #
    # Every index above minimises **mass**. Swap ρ for ρ·Cm in the material
    # grouping and the same derivation minimises the **material cost of the
    # part** instead — the structural factor does not change at all, which is
    # why the load cases can offer both objectives without a second derivation.
    #
    # `custo_massa` is dimensionless (money is not a physical quantity), so a
    # cost index has the *same dimension* as its mass twin. The tool therefore
    # cannot tell them apart dimensionally and says so in words instead.
    {
        "name": "Rigidez por custo",
        "slug": "rigidez-especifica-custo",
        "expression": "modulo_young / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Módulo de Young por unidade de custo (E/ρCm).",
        "assumptions": {
            "funcao": "Componente sob rigidez",
            "geometria": "Livre",
            "objetivo": "Minimizar custo de material",
            "restricao": "Rigidez especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Resistência por custo",
        "slug": "resistencia-especifica-custo",
        "expression": "resistencia_tracao / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Resistência à tração por unidade de custo (σu/ρCm).",
        "assumptions": {
            "funcao": "Tirante sob tração",
            "geometria": "Área livre",
            "objetivo": "Minimizar custo de material",
            "restricao": "Resistência especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Escoamento por custo",
        "slug": "componente-leve-escoamento-custo",
        "expression": "limite_escoamento / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Limite de escoamento por unidade de custo (σy/ρCm).",
        "assumptions": {
            "funcao": "Componente sob carga axial",
            "geometria": "Área livre",
            "objetivo": "Minimizar custo de material",
            "restricao": "Escoamento especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Viga barata limitada por rigidez",
        "slug": "viga-leve-rigidez-custo",
        "expression": "sqrt(modulo_young) / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice E^(1/2)/(ρCm) para vigas baratas e rígidas.",
        "assumptions": {
            "funcao": "Viga em flexão",
            "geometria": "Seção livre, comprimento fixo",
            "objetivo": "Minimizar custo de material",
            "restricao": "Rigidez à flexão especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Viga barata limitada por resistência",
        "slug": "viga-leve-resistencia-custo",
        "expression": "limite_escoamento ** (2 / 3) / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice σy^(2/3)/(ρCm) para vigas baratas que não escoam.",
        "assumptions": {
            "funcao": "Viga em flexão",
            "geometria": "Seção livre, comprimento fixo",
            "objetivo": "Minimizar custo de material",
            "restricao": "Momento fletor especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Placa barata limitada por rigidez",
        "slug": "placa-leve-rigidez-custo",
        "expression": "cbrt(modulo_young) / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice E^(1/3)/(ρCm) para placas baratas e rígidas.",
        "assumptions": {
            "funcao": "Placa em flexão",
            "geometria": "Espessura livre, área fixa",
            "objetivo": "Minimizar custo de material",
            "restricao": "Rigidez à flexão especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    # --- D-271 (Bloco 7 do agente): índices que as formulações novas leem ---
    #
    # Placa por resistência, mola e eixo em torção minimizam massa e têm caso de
    # carga (``load_cases.py``) e gêmeo de custo; vaso de pressão e os térmicos
    # não minimizam massa (são critérios de projeto), entram só como formulação
    # (``study_templates.py``) e não têm gêmeo de custo.
    {
        "name": "Placa leve limitada por resistência",
        "slug": "placa-leve-resistencia",
        "expression": "sqrt(limite_escoamento) / densidade",
        "goal": "maximize",
        "description": "Índice σy^(1/2)/ρ para placas leves que não podem escoar.",
        "assumptions": {
            "funcao": "Placa em flexão",
            "geometria": "Espessura livre, área fixa",
            "objetivo": "Minimizar massa",
            "restricao": "Momento fletor especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Placa barata limitada por resistência",
        "slug": "placa-leve-resistencia-custo",
        "expression": "sqrt(limite_escoamento) / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice σy^(1/2)/(ρCm) para placas baratas que não escoam.",
        "assumptions": {
            "funcao": "Placa em flexão",
            "geometria": "Espessura livre, área fixa",
            "objetivo": "Minimizar custo de material",
            "restricao": "Momento fletor especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Mola leve",
        "slug": "mola-leve",
        "expression": "limite_escoamento ** 2 / (modulo_young * densidade)",
        "goal": "maximize",
        "description": "Índice σy²/(Eρ): energia elástica armazenada por unidade de massa.",
        "assumptions": {
            "funcao": "Mola (armazenar energia elástica)",
            "geometria": "Volume livre",
            "objetivo": "Minimizar massa",
            "restricao": "Energia armazenada especificada, sem escoar",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Mola barata",
        "slug": "mola-leve-custo",
        "expression": "limite_escoamento ** 2 / (modulo_young * densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice σy²/(EρCm): energia elástica armazenada por unidade de custo.",
        "assumptions": {
            "funcao": "Mola (armazenar energia elástica)",
            "geometria": "Volume livre",
            "objetivo": "Minimizar custo de material",
            "restricao": "Energia armazenada especificada, sem escoar",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Mola compacta",
        "slug": "mola-volume",
        "expression": "limite_escoamento ** 2 / modulo_young",
        "goal": "maximize",
        "description": "Índice σy²/E: energia elástica armazenada por unidade de volume.",
        "assumptions": {
            "funcao": "Mola (armazenar energia elástica)",
            "geometria": "Volume livre",
            "objetivo": "Minimizar volume",
            "restricao": "Energia armazenada especificada, sem escoar",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Eixo leve limitado por rigidez à torção",
        "slug": "eixo-leve-torcao",
        "expression": "sqrt(modulo_cisalhamento) / densidade",
        "goal": "maximize",
        "description": "Índice G^(1/2)/ρ para eixos maciços leves e rígidos à torção.",
        "assumptions": {
            "funcao": "Eixo em torção",
            "geometria": "Raio livre, comprimento fixo",
            "objetivo": "Minimizar massa",
            "restricao": "Rigidez à torção especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Eixo barato limitado por rigidez à torção",
        "slug": "eixo-leve-torcao-custo",
        "expression": "sqrt(modulo_cisalhamento) / (densidade * custo_massa)",
        "goal": "maximize",
        "description": "Índice G^(1/2)/(ρCm) para eixos maciços baratos e rígidos à torção.",
        "assumptions": {
            "funcao": "Eixo em torção",
            "geometria": "Raio livre, comprimento fixo",
            "objetivo": "Minimizar custo de material",
            "restricao": "Rigidez à torção especificada",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Vaso de pressão: escoar antes de fraturar",
        "slug": "vaso-escoamento-antes-fratura",
        "expression": "tenacidade_fratura / limite_escoamento",
        "goal": "maximize",
        "description": "Índice KIc/σy: a maior trinca que o vaso tolera escoando antes de fraturar.",
        "assumptions": {
            "funcao": "Vaso de pressão",
            "geometria": "Raio e espessura dados",
            "objetivo": "Maximizar a trinca tolerada",
            "restricao": "Escoar antes de fraturar",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Vaso de pressão: vazar antes de romper",
        "slug": "vaso-vazamento-antes-ruptura",
        "expression": "tenacidade_fratura ** 2 / limite_escoamento",
        "goal": "maximize",
        "description": "Índice KIc²/σy: a trinca atravessa a parede e vaza antes de o vaso romper.",
        "assumptions": {
            "funcao": "Vaso de pressão",
            "geometria": "Raio dado, espessura livre",
            "objetivo": "Maximizar a margem de vazamento",
            "restricao": "Vazar antes de romper",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Trocador de calor",
        "slug": "trocador-calor",
        "expression": "condutividade_termica * limite_escoamento",
        "goal": "maximize",
        "description": "Índice λσy: fluxo de calor por área numa parede que suporta a diferença de pressão.",
        "assumptions": {
            "funcao": "Parede de trocador de calor",
            "geometria": "Espessura livre",
            "objetivo": "Maximizar o fluxo de calor",
            "restricao": "Diferença de pressão suportada sem escoar",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Distorção térmica",
        "slug": "distorcao-termica",
        "expression": "condutividade_termica / coef_expansao_termica",
        "goal": "maximize",
        "description": "Índice λ/α: a peça empena pouco sob fluxo de calor.",
        "assumptions": {
            "funcao": "Peça sob fluxo de calor",
            "geometria": "Livre",
            "objetivo": "Minimizar a distorção térmica",
            "restricao": "Fluxo de calor especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Isolamento em regime permanente",
        "slug": "isolamento-regime",
        "expression": "condutividade_termica",
        "goal": "minimize",
        "description": "Condutividade λ: o menor fluxo de calor por espessura, em regime permanente.",
        "assumptions": {
            "funcao": "Parede isolante",
            "geometria": "Espessura dada",
            "objetivo": "Minimizar o fluxo de calor",
            "restricao": "Regime permanente",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Isolamento por pouco tempo",
        "slug": "isolamento-transitorio",
        "expression": "difusividade_termica",
        "goal": "minimize",
        "description": "Difusividade a: o calor demora mais a atravessar a parede (x ≈ √(2at)).",
        "assumptions": {
            "funcao": "Parede isolante",
            "geometria": "Espessura dada",
            "objetivo": "Maximizar o tempo até o calor atravessar",
            "restricao": "Regime transitório",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
    {
        "name": "Componente leve limitado por escoamento",
        "slug": "componente-leve-escoamento",
        "expression": "limite_escoamento / densidade",
        "goal": "maximize",
        "description": "Limite de escoamento por unidade de massa (σy/ρ).",
        "assumptions": {
            "funcao": "Componente sob carga axial",
            "geometria": "Área livre",
            "objetivo": "Minimizar massa",
            "restricao": "Escoamento especificado",
            "referencia": "Ashby, Material Selection in Mechanical Design",
        },
    },
]


def _property_condition(measurement_condition: str | None = None) -> str | None:
    return measurement_condition


# Each material lists property values. Value builders convert to canonical units
# and record the conversion trail. A deliberately varied set exercises:
#   * unit conversion from a non-SI unit (g/cm**3, GPa, degC);
#   * an interval value (limite_escoamento on the polymer);
#   * an explicitly missing value (condutividade_termica on the ceramic);
#   * a value carrying uncertainty (custo_massa on the composite).
DEMO_MATERIALS = [
    {
        "name": "Liga Alumínio Demo A",
        "class_slug": "metais",
        "subclass": "Liga leve",
        "description": "Liga de alumínio sintética para demonstração.",
        "keywords": ["leve", "aeroespacial", "demo"],
        "values": [
            # densidade given in g/cm**3 -> converts to kg/m**3
            {
                "slug": "densidade",
                "kind": "scalar",
                "value": 2.70,
                "unit": "g/cm**3",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "modulo_young",
                "kind": "scalar",
                "value": 69.0,
                "unit": "GPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "limite_escoamento",
                "kind": "interval",
                "min": 240.0,
                "max": 300.0,
                "unit": "MPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "temp_max_servico",
                "kind": "scalar",
                "value": 150.0,
                "unit": "degC",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "custo_massa",
                "kind": "scalar",
                "value": 3.5,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            # --- ambiental (P3, Eco Audit) ---
            {
                "slug": "energia_incorporada",
                "kind": "scalar",
                "value": 210.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "pegada_co2",
                "kind": "scalar",
                "value": 12.5,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "energia_reciclagem",
                "kind": "scalar",
                "value": 24.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "co2_reciclagem",
                "kind": "scalar",
                "value": 1.6,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
        ],
    },
    {
        "name": "Aço Demo B",
        "class_slug": "metais",
        "subclass": "Aço estrutural",
        "description": "Aço sintético de alta rigidez para demonstração.",
        "keywords": ["estrutural", "rígido", "demo"],
        "values": [
            {
                "slug": "densidade",
                "kind": "scalar",
                "value": 7850.0,
                "unit": "kg/m**3",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "modulo_young",
                "kind": "scalar",
                "value": 210.0,
                "unit": "GPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "resistencia_tracao",
                "kind": "scalar",
                "value": 500.0,
                "unit": "MPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "dureza",
                "kind": "scalar",
                "value": 200.0,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "temp_max_servico",
                "kind": "scalar",
                "value": 450.0,
                "unit": "degC",
                "quality": DataQuality.ESTIMADO,
            },
            # --- ambiental (P3, Eco Audit) ---
            {
                "slug": "energia_incorporada",
                "kind": "scalar",
                "value": 32.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "pegada_co2",
                "kind": "scalar",
                "value": 2.2,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "energia_reciclagem",
                "kind": "scalar",
                "value": 11.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "co2_reciclagem",
                "kind": "scalar",
                "value": 0.8,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
        ],
    },
    {
        "name": "Polímero Demo C",
        "class_slug": "polimeros",
        "subclass": "Termoplástico",
        "description": "Polímero sintético com faixa de escoamento para demonstração.",
        "keywords": ["leve", "isolante", "demo"],
        "values": [
            {
                "slug": "densidade",
                "kind": "scalar",
                "value": 1.05,
                "unit": "g/cm**3",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "modulo_young",
                "kind": "scalar",
                "value": 2.5,
                "unit": "GPa",
                "quality": DataQuality.ESTIMADO,
            },
            # interval value with explicit typical inside the range
            {
                "slug": "limite_escoamento",
                "kind": "interval",
                "min": 40.0,
                "max": 60.0,
                "typical": 48.0,
                "unit": "MPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "temp_max_servico",
                "kind": "scalar",
                "value": 90.0,
                "unit": "degC",
                "quality": DataQuality.ESTIMADO,
            },
            # --- ambiental (P3, Eco Audit) ---
            {
                "slug": "energia_incorporada",
                "kind": "scalar",
                "value": 95.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "pegada_co2",
                "kind": "scalar",
                "value": 3.1,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "energia_reciclagem",
                "kind": "scalar",
                "value": 32.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "co2_reciclagem",
                "kind": "scalar",
                "value": 1.2,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
        ],
    },
    {
        "name": "Cerâmica Demo D",
        "class_slug": "ceramicas",
        "subclass": "Óxido técnico",
        "description": "Cerâmica sintética; condutividade térmica não disponível (demo de dado ausente).",
        "keywords": ["rígido", "refratário", "demo"],
        "values": [
            {
                "slug": "densidade",
                "kind": "scalar",
                "value": 3.9,
                "unit": "g/cm**3",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "modulo_young",
                "kind": "scalar",
                "value": 380.0,
                "unit": "GPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "dureza",
                "kind": "scalar",
                "value": 1500.0,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "temp_max_servico",
                "kind": "scalar",
                "value": 1600.0,
                "unit": "degC",
                "quality": DataQuality.ESTIMADO,
            },
            # explicitly missing — must render as "ausente", never 0
            {
                "slug": "condutividade_termica",
                "kind": "missing",
                "notes": "Não disponível no dataset demo.",
            },
            # --- ambiental (P3, Eco Audit) ---
            {
                "slug": "energia_incorporada",
                "kind": "scalar",
                "value": 78.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "pegada_co2",
                "kind": "scalar",
                "value": 4.5,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "energia_reciclagem",
                "kind": "missing",
                "notes": "Rota de reciclagem não estabelecida para esta cerâmica.",
            },
            {
                "slug": "co2_reciclagem",
                "kind": "missing",
                "notes": "Rota de reciclagem não estabelecida para esta cerâmica.",
            },
        ],
    },
    {
        "name": "Compósito Demo E",
        "class_slug": "compositos",
        "subclass": "Laminado",
        "description": "Compósito sintético com custo incerto para demonstração.",
        "keywords": ["leve", "anisotrópico", "alto desempenho", "demo"],
        "values": [
            {
                "slug": "densidade",
                "kind": "scalar",
                "value": 1.6,
                "unit": "g/cm**3",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "modulo_young",
                "kind": "scalar",
                "value": 120.0,
                "unit": "GPa",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "resistencia_tracao",
                "kind": "scalar",
                "value": 1500.0,
                "unit": "MPa",
                "quality": DataQuality.ESTIMADO,
            },
            # value carrying uncertainty
            {
                "slug": "custo_massa",
                "kind": "scalar",
                "value": 40.0,
                "unit": "dimensionless",
                "uncertainty": 8.0,
                "quality": DataQuality.ESTIMADO,
            },
            # --- ambiental (P3, Eco Audit) ---
            {
                "slug": "energia_incorporada",
                "kind": "scalar",
                "value": 300.0,
                "unit": "MJ/kg",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "pegada_co2",
                "kind": "scalar",
                "value": 18.0,
                "unit": "dimensionless",
                "quality": DataQuality.ESTIMADO,
            },
            {
                "slug": "energia_reciclagem",
                "kind": "missing",
                "notes": "Reciclagem de compósito de fibra não estabelecida no dataset demo.",
            },
            {
                "slug": "co2_reciclagem",
                "kind": "missing",
                "notes": "Reciclagem de compósito de fibra não estabelecida no dataset demo.",
            },
        ],
    },
]


# --- Process universe (P0-2) ----------------------------------------------
#
# ⚠️  Também demonstrativo. Os nomes dos processos são vocabulário corrente de
# engenharia de manufatura (domínio público da metodologia de Ashby); o que é
# fictício é a **compatibilidade** afirmada abaixo, escolhida para exercitar a
# junção material↔processo e nada mais. Nenhum processo real deve ser escolhido
# a partir desta tabela.
#
# As três famílias são as raízes da taxonomia, e não uma coluna enum: é dado
# semeado, então um operador acrescenta família sem migração, e a pasta com
# descendentes do estágio de processo funciona sem uma linha de código nova.
# O texto de família aqui tem o mesmo estatuto do das classes de material: é a
# caracterização corrente com que a metodologia apresenta cada família de
# processo. As subfamílias de conformação ficam **sem texto**, porque o nome
# delas já diz o que a família é — e porque um galho sem prosa é o caso que a
# tela tem de mostrar com rótulo escrito em vez de painel vazio.
PROCESS_CLASSES = [
    {
        "name": "Conformação",
        "slug": "conformacao",
        "parent": None,
        "characteristics": (
            "Dá forma à peça a partir de matéria-prima bruta, sem remover "
            "material: o custo é dominado pelo ferramental, então o lote econômico é alto."
        ),
        "applications": (
            "Produção em série da forma primária da peça, antes de acabamento e união."
        ),
    },
    {
        "name": "Conformação em estado líquido",
        "slug": "conformacao-liquido",
        "parent": "conformacao",
    },
    {
        "name": "Conformação em estado sólido",
        "slug": "conformacao-solido",
        "parent": "conformacao",
    },
    {
        "name": "Conformação de particulados",
        "slug": "conformacao-particulados",
        "parent": "conformacao",
    },
    {
        "name": "Remoção de material",
        "slug": "remocao-material",
        "parent": "conformacao",
        "characteristics": (
            "Chega à forma tirando material: alcança tolerância e acabamento que "
            "a conformação não alcança, com custo por peça que cresce com o volume removido."
        ),
        "applications": (
            "Acabamento de superfície funcional, furos e ajustes dimensionais "
            "sobre uma peça já conformada."
        ),
    },
    {
        "name": "União",
        "slug": "uniao",
        "parent": None,
        "characteristics": (
            "Junta peças já conformadas. A junta é descontinuidade de "
            "propriedade, e é onde a montagem costuma falhar."
        ),
        "applications": "Montagem de estrutura e de conjunto a partir de componentes.",
    },
    {
        "name": "Tratamento de superfície",
        "slug": "tratamento-superficie",
        "parent": None,
        "characteristics": (
            "Muda a superfície e não o volume: age sobre desgaste, corrosão e "
            "aparência, sem alterar as propriedades de massa da peça."
        ),
        "applications": "Proteção contra corrosão, resistência a desgaste, acabamento.",
    },
]

PROCESSES = [
    {
        "name": "Fundição em areia",
        "slug": "fundicao-areia",
        "class_slug": "conformacao-liquido",
        "description": "Metal líquido vazado em molde de areia aglomerada.",
    },
    {
        "name": "Moldagem por injeção",
        "slug": "moldagem-injecao",
        "class_slug": "conformacao-liquido",
        "description": "Polímero fundido injetado sob pressão em molde fechado.",
    },
    {
        "name": "Forjamento",
        "slug": "forjamento",
        "class_slug": "conformacao-solido",
        "description": "Deformação plástica por compressão entre matrizes.",
    },
    {
        "name": "Extrusão",
        "slug": "extrusao",
        "class_slug": "conformacao-solido",
        "description": "Material forçado através de uma matriz de seção constante.",
    },
    {
        "name": "Moldagem por compressão",
        "slug": "moldagem-compressao",
        "class_slug": "conformacao-solido",
        "description": "Carga prensada em molde aquecido até a cura.",
    },
    {
        "name": "Prensagem e sinterização",
        "slug": "prensagem-sinterizacao",
        "class_slug": "conformacao-particulados",
        "description": "Pó compactado e depois consolidado por tratamento térmico.",
    },
    {
        "name": "Usinagem convencional",
        "slug": "usinagem-convencional",
        "class_slug": "remocao-material",
        "description": "Remoção de cavaco por ferramenta de geometria definida.",
    },
    {
        "name": "Retificação",
        "slug": "retificacao",
        "class_slug": "remocao-material",
        "description": "Acabamento por abrasão com ferramenta de geometria não definida.",
    },
    {
        "name": "Solda MIG",
        "slug": "solda-mig",
        "class_slug": "uniao",
        "description": "União por fusão com eletrodo consumível e gás de proteção.",
    },
    {
        "name": "Adesivagem",
        "slug": "adesivagem",
        "class_slug": "uniao",
        "description": "União por adesivo estrutural, sem aporte térmico.",
    },
    {
        "name": "Parafusamento",
        "slug": "parafusamento",
        "class_slug": "uniao",
        "description": "União mecânica desmontável por elemento roscado.",
    },
    {
        "name": "Pintura",
        "slug": "pintura",
        "class_slug": "tratamento-superficie",
        "description": "Camada orgânica aplicada para proteção e acabamento.",
    },
    {
        "name": "Anodização",
        "slug": "anodizacao",
        "class_slug": "tratamento-superficie",
        "description": "Crescimento eletrolítico de óxido na superfície do metal.",
    },
]

# --- Process attributes (P0-4) --------------------------------------------
#
# The five attributes of the manual's exercise 11, step 2, in an open
# implementation: what a process can shape, how heavy, how thin, what it does to
# the material, and from what batch size it pays off.
#
# ⚠️  Every number and every label below is FICTITIOUS, exactly like the demo
# materials' property values, and lands with `DataQuality.ESTIMADO` under the
# demo source. They exist to exercise the two shapes of value the engine gained
# — a capability envelope and a discrete vocabulary — never to describe what a
# real foundry or press can do. No third party's dataset is reproduced here: the
# *questions* are the public methodology's, the answers are made up.
PROCESS_ATTRIBUTES = [
    {
        "slug": "faixa-massa",
        "name": "Faixa de massa",
        "symbol": "m",
        "kind": ProcessAttributeKind.ENVELOPE,
        "physical_dimension": "[mass]",
        "canonical_unit": "kg",
        "accepted_units": ["kg", "g", "t"],
        "better_direction": BetterDirection.NEUTRAL,
        "description": "Massa de peça que o processo consegue produzir.",
    },
    {
        "slug": "espessura-secao",
        "name": "Faixa de espessura de seção",
        "symbol": "t",
        "kind": ProcessAttributeKind.ENVELOPE,
        "physical_dimension": "[length]",
        "canonical_unit": "m",
        "accepted_units": ["m", "mm", "cm"],
        "better_direction": BetterDirection.NEUTRAL,
        "description": "Espessura de parede ou de seção que o processo alcança.",
    },
    {
        "slug": "lote-economico",
        "name": "Lote econômico mínimo",
        "symbol": "n",
        "kind": ProcessAttributeKind.ESCALAR,
        # A count has no dimension, and pretending otherwise would put it in a
        # unit system it does not belong to — same treatment `custo_massa` gets.
        "physical_dimension": "",
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "better_direction": BetterDirection.LOWER,
        "description": "Número de peças a partir do qual o processo se paga.",
    },
    {
        "slug": "forma",
        "name": "Forma",
        "kind": ProcessAttributeKind.DISCRETO,
        "allowed_labels": [
            "Maciço 3D",
            "Oco 3D",
            "Chapa plana",
            "Chapa conformada",
            "Perfil de seção constante",
        ],
        "description": "Geometrias que o processo produz.",
    },
    {
        "slug": "caracteristica-processo",
        "name": "Característica do processo",
        "kind": ProcessAttributeKind.DISCRETO,
        "allowed_labels": [
            "Conformação primária",
            "Conformação secundária",
            "Remoção de material",
            "União",
            "Tratamento de superfície",
        ],
        "description": "O que o processo faz ao material.",
    },
    # --- economics, for the Part Cost Estimator (P3) ----------------------
    #
    # Money is not a physical quantity, and this catalogue does not pretend
    # otherwise: `custo_massa` is already dimensionless for that reason. The
    # consequence shows up twice below — a cost per hour and a rate of parts per
    # hour end up with the **same** dimension (1/[time]), because both
    # numerators are dimensionless. That is not a modelling slip: it is what
    # happens when one of the two quantities lives outside the unit system, and
    # naming it here is cheaper than discovering it in a dimension check later.
    {
        "slug": "custo-ferramental",
        "name": "Custo de ferramental dedicado",
        "symbol": "C_t",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "",
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Matriz, molde ou dispositivo feito só para esta peça, em unidade "
            "monetária não especificada. É este custo que o lote dilui."
        ),
    },
    {
        "slug": "taxa-producao",
        "name": "Taxa de produção",
        "symbol": "ṅ",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "1 / [time]",
        "canonical_unit": "1/hour",
        "accepted_units": ["1/hour", "1/minute", "1/second"],
        "better_direction": BetterDirection.HIGHER,
        "description": "Peças por hora que o processo entrega em regime.",
    },
    {
        "slug": "custo-capital",
        "name": "Custo de capital do equipamento",
        "symbol": "C_c",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "",
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Máquina e instalação, em unidade monetária não especificada, "
            "amortizados no horizonte que a oficina declara."
        ),
    },
    {
        "slug": "custo-hora-operacao",
        "name": "Custo de operação por hora",
        "symbol": "Ċ_oh",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "1 / [time]",
        "canonical_unit": "1/hour",
        "accepted_units": ["1/hour"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Mão de obra, energia e rateio por hora de operação, em unidade "
            "monetária não especificada."
        ),
    },
    {
        "slug": "fracao-refugo",
        "name": "Fração de refugo",
        "symbol": "f",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "",
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Parte do material que não vira peça, entre 0 e 1. Encarece só o "
            "termo de material, e é por isso que aparece no denominador dele."
        ),
    },
    # --- environmental (P3, Eco Audit) ------------------------------------
    #
    # The third reader of this table, after the selection engine and the part
    # cost estimator. `fracao-refugo` is read by two of the three now, for
    # different reasons: there it decides what the foundry bills, here what it
    # had to smelt.
    {
        "slug": "energia-processo",
        "name": "Energia de processo por massa",
        "symbol": "Hp",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "[length] ** 2 / [time] ** 2",
        "canonical_unit": "MJ/kg",
        "accepted_units": ["MJ/kg", "kJ/kg"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Energia gasta para conformar um quilograma de material neste "
            "processo. Cobra-se sobre a massa comprada, não sobre a massa da "
            "peça: o refugo também passou pela máquina."
        ),
    },
    {
        "slug": "co2-processo",
        "name": "Pegada de CO₂ do processo por massa",
        "symbol": "CO₂p",
        "kind": ProcessAttributeKind.ESCALAR,
        "physical_dimension": "",  # kg de CO₂ por kg de material
        "canonical_unit": "dimensionless",
        "accepted_units": ["dimensionless"],
        "better_direction": BetterDirection.LOWER,
        "description": (
            "Quilogramas de CO₂ por quilograma conformado. Adimensional no "
            "catálogo porque o sistema de unidades não distingue substância; a "
            "unidade é dita em palavras onde o número aparece."
        ),
    },
]

#: Process slug → its attribute values. Fictitious, as the note above says.
#:
#: ``parafusamento`` and ``adesivagem`` deliberately carry **no** mass or
#: thickness envelope, and ``pintura`` carries an explicitly missing one: absence
#: is a state here as everywhere, and a limit stage over mass must reject all
#: three rather than wave them through — including the one whose row exists and
#: says nobody wrote the value down.
#:
#: The economic rows (P3) follow the same discipline and are just as invented.
#: Only the **shaping** processes carry them, and that is a statement rather than
#: an omission: a part-cost estimate prices *making the part*, so a surface
#: treatment or a joining operation is not a candidate for it — it is something
#: that happens to a part that already exists. ``retificacao`` is the deliberate
#: third case: it carries a tooling row that says nobody established the value,
#: so the estimator has to report it as uncosted rather than silently treat a
#: blank as zero, which would make it look like the cheapest process on the
#: list.
#:
#: The environmental rows (P3, Eco Audit) sit on exactly the same seven shaping
#: processes and for the same reason: an eco audit of a part is an audit of
#: *making* the part. ``retificacao`` keeps its economic gap and gains no
#: environmental row at all, so it demonstrates both shapes of absence — a row
#: that says "nobody wrote this down" and no row at all.
PROCESS_ATTRIBUTE_VALUES = {
    "fundicao-areia": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.2, "max": 400.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 3.0, "max": 120.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 20.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D", "Oco 3D"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Conformação primária"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 12000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 12.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 250000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 85.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.12, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 11.0, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 0.85, "unit": "dimensionless"},
    ],
    "moldagem-injecao": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.005, "max": 12.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 0.6, "max": 9.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 8000.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D", "Oco 3D"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Conformação primária"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 90000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 240.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 600000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 110.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.03, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 19.0, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 1.35, "unit": "dimensionless"},
    ],
    "forjamento": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.1, "max": 90.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 5.0, "max": 200.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 500.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D", "Chapa conformada"]},
        {
            "slug": "caracteristica-processo",
            "kind": "labels",
            "labels": ["Conformação secundária"],
        },
        {"slug": "custo-ferramental", "kind": "scalar", "value": 45000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 90.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 900000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 130.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.08, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 8.5, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 0.62, "unit": "dimensionless"},
    ],
    "extrusao": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.02, "max": 60.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 1.0, "max": 40.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 1200.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Perfil de seção constante"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Conformação primária"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 18000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 400.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 500000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 95.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.05, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 6.0, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 0.44, "unit": "dimensionless"},
    ],
    "moldagem-compressao": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.05, "max": 25.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 1.5, "max": 30.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 900.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Chapa conformada", "Maciço 3D"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Conformação primária"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 40000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 45.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 320000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 100.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.06, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 14.0, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 1.0, "unit": "dimensionless"},
    ],
    "prensagem-sinterizacao": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.001, "max": 4.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 1.0, "max": 25.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 3000.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Conformação primária"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 55000.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 150.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 700000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 140.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.02, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 26.0, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 1.9, "unit": "dimensionless"},
    ],
    "usinagem-convencional": [
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.002, "max": 300.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 0.5, "max": 500.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 1.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D", "Oco 3D", "Chapa plana"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Remoção de material"]},
        {"slug": "custo-ferramental", "kind": "scalar", "value": 1500.0, "unit": "dimensionless"},
        {"slug": "taxa-producao", "kind": "scalar", "value": 8.0, "unit": "1/hour"},
        {"slug": "custo-capital", "kind": "scalar", "value": 180000.0, "unit": "dimensionless"},
        {"slug": "custo-hora-operacao", "kind": "scalar", "value": 120.0, "unit": "1/hour"},
        {"slug": "fracao-refugo", "kind": "scalar", "value": 0.45, "unit": "dimensionless"},
        {"slug": "energia-processo", "kind": "scalar", "value": 4.5, "unit": "MJ/kg"},
        {"slug": "co2-processo", "kind": "scalar", "value": 0.33, "unit": "dimensionless"},
    ],
    "retificacao": [
        {"slug": "custo-ferramental", "kind": "missing"},
        {"slug": "faixa-massa", "kind": "envelope", "min": 0.002, "max": 80.0, "unit": "kg"},
        {"slug": "espessura-secao", "kind": "envelope", "min": 0.5, "max": 300.0, "unit": "mm"},
        {"slug": "lote-economico", "kind": "scalar", "value": 1.0, "unit": "dimensionless"},
        {"slug": "forma", "kind": "labels", "labels": ["Maciço 3D", "Chapa plana"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["Remoção de material"]},
    ],
    "solda-mig": [
        {"slug": "espessura-secao", "kind": "envelope", "min": 1.0, "max": 40.0, "unit": "mm"},
        {"slug": "forma", "kind": "labels", "labels": ["Chapa plana", "Perfil de seção constante"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["União"]},
    ],
    "adesivagem": [
        {"slug": "espessura-secao", "kind": "envelope", "min": 0.2, "max": 20.0, "unit": "mm"},
        {"slug": "forma", "kind": "labels", "labels": ["Chapa plana", "Chapa conformada"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["União"]},
    ],
    "parafusamento": [
        {"slug": "forma", "kind": "labels", "labels": ["Chapa plana", "Maciço 3D"]},
        {"slug": "caracteristica-processo", "kind": "labels", "labels": ["União"]},
    ],
    "pintura": [
        # The row exists and says the value was never established — a different
        # state from having no row, and both must read as "not selectable on".
        {"slug": "faixa-massa", "kind": "missing"},
        {
            "slug": "caracteristica-processo",
            "kind": "labels",
            "labels": ["Tratamento de superfície"],
        },
    ],
    "anodizacao": [
        {
            "slug": "caracteristica-processo",
            "kind": "labels",
            "labels": ["Tratamento de superfície"],
        },
    ],
}

# D-192: the rest of Ashby's range, from its own module. The 13 above stay as
# they are — several of their gaps are fixtures the suite tests.
PROCESS_CLASSES = [*PROCESS_CLASSES, *ASHBY_PROCESS_CLASSES]
PROCESSES = [*PROCESSES, *ASHBY_PROCESSES]
PROCESS_ATTRIBUTE_VALUES = {**PROCESS_ATTRIBUTE_VALUES, **ASHBY_PROCESS_ATTRIBUTE_VALUES}

#: Material name → the processes it is declared compatible with. Fictitious, as
#: the note above says. "Cerâmica Demo D" has no joining process on purpose:
#: absence is a state here too, and a process stage must reject a material
#: rather than wave it through for lack of data.
MATERIAL_PROCESS_LINKS = {
    "Liga Alumínio Demo A": [
        "fundicao-areia",
        "extrusao",
        "forjamento",
        "usinagem-convencional",
        "solda-mig",
        "anodizacao",
    ],
    "Aço Demo B": [
        "fundicao-areia",
        "forjamento",
        "usinagem-convencional",
        "solda-mig",
        "parafusamento",
        "pintura",
    ],
    "Polímero Demo C": ["moldagem-injecao", "extrusao", "adesivagem", "pintura"],
    "Cerâmica Demo D": ["prensagem-sinterizacao", "retificacao"],
    "Compósito Demo E": ["moldagem-compressao", "usinagem-convencional", "adesivagem", "pintura"],
}


def _get_or_create_class(
    db: Session,
    name: str,
    slug: str,
    applications: str | None = None,
    characteristics: str | None = None,
) -> MaterialClass:
    """The family prose defaults to None, which is the honest value for the
    fallback caller below: a class conjured from a material's ``class_slug`` has
    nobody to have written it."""
    existing = (
        db.execute(select(MaterialClass).where(MaterialClass.slug == slug)).scalars().one_or_none()
    )
    if existing:
        return existing
    obj = MaterialClass(
        name=name, slug=slug, applications=applications, characteristics=characteristics
    )
    db.add(obj)
    db.flush()
    return obj


def _get_or_create_process_class(db: Session, spec: dict, parent_id: int | None) -> ProcessClass:
    existing = (
        db.execute(select(ProcessClass).where(ProcessClass.slug == spec["slug"]))
        .scalars()
        .one_or_none()
    )
    if existing:
        return existing
    obj = ProcessClass(
        name=spec["name"],
        slug=spec["slug"],
        parent_id=parent_id,
        applications=spec.get("applications"),
        characteristics=spec.get("characteristics"),
    )
    db.add(obj)
    db.flush()
    return obj


def _get_or_create_process(db: Session, spec: dict, class_id: int) -> Process:
    existing = (
        db.execute(select(Process).where(Process.slug == spec["slug"])).scalars().one_or_none()
    )
    if existing:
        return existing
    obj = Process(
        name=spec["name"],
        slug=spec["slug"],
        class_id=class_id,
        description=spec.get("description"),
        is_demo=True,
    )
    db.add(obj)
    db.flush()
    return obj


def _seed_process_universe(db: Session) -> dict[str, int]:
    """The demo process universe and its links to the demo materials.

    Idempotent like the rest of the seed, link rows included: the composite
    primary key means a repeated run would raise instead of duplicating, so each
    pair is checked before it is inserted.
    """
    class_by_slug: dict[str, ProcessClass] = {}
    # Parents first — the list is ordered so a parent is always already present.
    for spec in PROCESS_CLASSES:
        parent = class_by_slug.get(spec["parent"]) if spec["parent"] else None
        class_by_slug[spec["slug"]] = _get_or_create_process_class(
            db, spec, parent.id if parent else None
        )

    process_by_slug: dict[str, Process] = {}
    for spec in PROCESSES:
        process_by_slug[spec["slug"]] = _get_or_create_process(
            db, spec, class_by_slug[spec["class_slug"]].id
        )
    db.flush()

    links_created = 0
    for material_name, process_slugs in MATERIAL_PROCESS_LINKS.items():
        material = (
            db.execute(select(Material).where(Material.name == material_name))
            .scalars()
            .one_or_none()
        )
        if material is None:  # pragma: no cover - only if a demo material is renamed
            continue
        for slug in process_slugs:
            process = process_by_slug[slug]
            already = db.execute(
                select(MaterialProcess).where(
                    MaterialProcess.material_id == material.id,
                    MaterialProcess.process_id == process.id,
                )
            ).one_or_none()
            if already:
                continue
            db.add(MaterialProcess(material_id=material.id, process_id=process.id))
            links_created += 1
    db.flush()

    # D-192: every demo material of the catalogue gets the processes its
    # subclass admits, and loses the demo links the class-only migration gave
    # it that it does not. Demo material × demo process only.
    synced = sync_demo_process_links(db, curated=MATERIAL_PROCESS_LINKS)

    attributes_created = _seed_process_attributes(db, process_by_slug)
    return {
        "process_classes": len(PROCESS_CLASSES),
        "processes": len(PROCESSES),
        "material_process_links": links_created + synced["demo_process_links_created"],
        "material_process_links_removed": synced["demo_process_links_removed"],
        "process_attributes": len(PROCESS_ATTRIBUTES),
        "process_attribute_values": attributes_created,
    }


def _seed_process_attributes(db: Session, process_by_slug: dict[str, Process]) -> int:
    """The attribute catalogue and its demonstration values (P0-4).

    Idempotent for the reason the pair is unique in the database: a repeated run
    would raise on the second insert rather than duplicate, so each (process,
    attribute) pair is checked before it is written.
    """
    source = _get_or_create_source(db, SOURCES[0])
    attribute_by_slug = {
        spec["slug"]: _get_or_create_process_attribute(db, spec) for spec in PROCESS_ATTRIBUTES
    }
    db.flush()

    created = 0
    for process_slug, value_specs in PROCESS_ATTRIBUTE_VALUES.items():
        process = process_by_slug[process_slug]
        for spec in value_specs:
            attribute = attribute_by_slug[spec["slug"]]
            already = db.execute(
                select(ProcessAttributeValue).where(
                    ProcessAttributeValue.process_id == process.id,
                    ProcessAttributeValue.attribute_id == attribute.id,
                )
            ).one_or_none()
            if already:
                continue
            row = _build_attribute_value_row(spec, attribute, source)
            row.process_id = process.id
            db.add(row)
            created += 1
    db.flush()
    return created


def _get_or_create_process_attribute(db: Session, spec: dict) -> ProcessAttributeDefinition:
    existing = (
        db.execute(
            select(ProcessAttributeDefinition).where(
                ProcessAttributeDefinition.slug == spec["slug"]
            )
        )
        .scalars()
        .one_or_none()
    )
    if existing:
        return existing
    obj = ProcessAttributeDefinition(
        slug=spec["slug"],
        name=spec["name"],
        symbol=spec.get("symbol"),
        description=spec.get("description"),
        kind=spec["kind"],
        physical_dimension=spec.get("physical_dimension", ""),
        # NULL exactly for a discrete attribute — the table's own check
        # constraint enforces it, so a typo here fails loudly at seed time
        # instead of producing a definition the engine cannot read.
        canonical_unit=spec.get("canonical_unit"),
        accepted_units=spec.get("accepted_units", []),
        allowed_labels=spec.get("allowed_labels", []),
        better_direction=spec.get("better_direction", BetterDirection.NEUTRAL),
    )
    db.add(obj)
    db.flush()
    return obj


def _build_attribute_value_row(
    spec: dict,
    attribute: ProcessAttributeDefinition,
    source: Source,
) -> ProcessAttributeValue:
    """One ProcessAttributeValue from a seed spec, through the domain builders.

    The numeric shapes go through `app.domain.data_quality` exactly as a material
    property value does — same conversion, same trail — which is the whole reason
    those builders were reused instead of copied. The envelope is the only one
    that also stores the converted **bounds**: in a capability range they are the
    criterion, and the typical is merely representative.
    """
    kind = spec["kind"]
    labels: list[str] = []
    if kind == "missing":
        nv = missing_value()
    elif kind == "labels":
        nv = missing_value()
        labels = list(spec["labels"])
    elif kind == "scalar":
        nv = build_scalar_value(spec["value"], spec["unit"], attribute.canonical_unit)
    elif kind == "envelope":
        nv = build_interval_value(
            spec["min"],
            spec["max"],
            spec["unit"],
            attribute.canonical_unit,
            value_typical=spec.get("typical"),
        )
    else:  # pragma: no cover - guarded by seed authoring
        raise ValueError(f"Tipo de valor desconhecido no seed: {kind!r}")

    return ProcessAttributeValue(
        attribute_id=attribute.id,
        value_scalar=nv.value_scalar,
        value_min=nv.value_min,
        value_max=nv.value_max,
        value_typical=nv.value_typical,
        labels=labels,
        original_unit=nv.original_unit,
        normalized_value=nv.normalized_value,
        normalized_min=nv.normalized_min,
        normalized_max=nv.normalized_max,
        canonical_unit=nv.canonical_unit,
        conversion_method=nv.conversion_method,
        notes=spec.get("notes"),
        source_id=source.id,
        data_quality=spec.get("quality", DataQuality.ESTIMADO),
        # A discrete value is *present* — it holds labels — so it is not missing,
        # even though it has no number. `missing_value()` above is only how the
        # numeric fields get their NULLs without inventing a zero.
        is_missing=nv.is_missing and kind != "labels",
    )


def _get_or_create_property(db: Session, spec: dict) -> PropertyDefinition:
    existing = (
        db.execute(select(PropertyDefinition).where(PropertyDefinition.slug == spec["slug"]))
        .scalars()
        .one_or_none()
    )
    if existing:
        return existing
    obj = PropertyDefinition(
        slug=spec["slug"],
        name=spec["name"],
        symbol=spec.get("symbol"),
        category=spec["category"],
        physical_dimension=spec.get("physical_dimension", ""),
        canonical_unit=spec["canonical_unit"],
        accepted_units=spec.get("accepted_units", []),
        display_unit=spec.get("display_unit"),
        is_interval=spec.get("is_interval", False),
        better_direction=spec.get("better_direction", BetterDirection.NEUTRAL),
        allows_log_scale=spec.get("allows_log_scale", True),
    )
    db.add(obj)
    db.flush()
    return obj


def _get_or_create_source(db: Session, spec: dict) -> Source:
    existing = (
        db.execute(select(Source).where(Source.label == spec["label"])).scalars().one_or_none()
    )
    if existing:
        return existing
    obj = Source(
        label=spec["label"],
        reference=spec.get("reference"),
        is_demo=spec.get("is_demo", False),
        license_label=spec.get("license_label"),
    )
    db.add(obj)
    db.flush()
    return obj


def _build_value_row(
    spec: dict,
    prop: PropertyDefinition,
    source: Source,
) -> MaterialPropertyValue:
    """Construct a MaterialPropertyValue from a seed spec via domain builders."""
    kind = spec["kind"]
    if kind == "missing":
        nv = missing_value()
    elif kind == "scalar":
        nv = build_scalar_value(spec["value"], spec["unit"], prop.canonical_unit)
    elif kind == "interval":
        nv = build_interval_value(
            spec["min"],
            spec["max"],
            spec["unit"],
            prop.canonical_unit,
            value_typical=spec.get("typical"),
        )
    else:  # pragma: no cover - guarded by seed authoring
        raise ValueError(f"Tipo de valor desconhecido no seed: {kind!r}")

    return MaterialPropertyValue(
        property_id=prop.id,
        value_scalar=nv.value_scalar,
        value_min=nv.value_min,
        value_max=nv.value_max,
        value_typical=nv.value_typical,
        original_unit=nv.original_unit,
        normalized_value=nv.normalized_value,
        canonical_unit=nv.canonical_unit,
        conversion_method=nv.conversion_method,
        uncertainty=spec.get("uncertainty"),
        measurement_condition=spec.get("measurement_condition"),
        notes=spec.get("notes"),
        source_id=source.id,
        data_quality=spec.get("quality", DataQuality.ESTIMADO),
        is_missing=nv.is_missing,
    )


def _get_or_create_index(db: Session, spec: dict, *, is_demo: bool = False) -> PerformanceIndex:
    existing = (
        db.execute(select(PerformanceIndex).where(PerformanceIndex.slug == spec["slug"]))
        .scalars()
        .one_or_none()
    )
    if existing:
        if existing.is_demo and not is_demo:
            existing.is_demo = False
            db.flush()
        return existing
    obj = PerformanceIndex(
        name=spec["name"],
        slug=spec["slug"],
        expression=spec["expression"],
        goal=spec.get("goal", "maximize"),
        description=spec.get("description"),
        assumptions=spec.get("assumptions"),
        is_demo=is_demo,
    )
    db.add(obj)
    db.flush()
    return obj


#: Transport modes (P3, Eco Audit). A closed, tiny vocabulary — see the model's
#: docstring for why it is neither a material nor a process, and why the two
#: intensities are plain columns instead of the provenance rail.
#:
#: The figures are fictitious like everything else here, but their **ordering**
#: is the teaching: a tonne-kilometre by sea costs a fraction of one by road,
#: and one by air costs an order of magnitude more than either. An audit whose
#: transport phase is invisible at 1500 km by sea and dominant at 1500 km by air
#: is showing the reader something true about the world, with invented numbers.
#:
#: ``ferroviario`` deliberately carries **no carbon intensity**: absence is a
#: state here as everywhere, so choosing it gives a transport phase with energy
#: and no carbon, and the carbon podium is refused while the energy one stands.
TRANSPORT_MODES = [
    {
        "slug": "maritimo",
        "name": "Marítimo (navio de carga)",
        "description": "Contêiner em navio de carga. O modal mais barato por tonelada-quilômetro.",
        "energy_intensity": 0.16,
        "carbon_intensity": 0.012,
        "display_order": 10,
    },
    {
        "slug": "ferroviario",
        "name": "Ferroviário",
        "description": "Vagão de carga. Intensidade de carbono não estabelecida no dataset demo.",
        "energy_intensity": 0.45,
        "carbon_intensity": None,
        "display_order": 20,
    },
    {
        "slug": "rodoviario",
        "name": "Rodoviário (caminhão 32 t)",
        "description": "Caminhão pesado em rodovia, carga cheia.",
        "energy_intensity": 0.9,
        "carbon_intensity": 0.068,
        "display_order": 30,
    },
    {
        "slug": "aereo",
        "name": "Aéreo (carga)",
        "description": "Porão de aeronave de carga. Uma ordem de grandeza acima dos demais.",
        "energy_intensity": 8.5,
        "carbon_intensity": 0.62,
        "display_order": 40,
    },
]


def _seed_transport_modes(db: Session, source: Source | None) -> int:
    """Write the transport catalogue. Idempotent, like every other block here."""
    created = 0
    for spec in TRANSPORT_MODES:
        existing = (
            db.execute(select(TransportMode).where(TransportMode.slug == spec["slug"]))
            .scalars()
            .one_or_none()
        )
        if existing is not None:
            continue
        db.add(
            TransportMode(
                slug=spec["slug"],
                name=spec["name"],
                description=spec["description"],
                energy_intensity=spec["energy_intensity"],
                carbon_intensity=spec["carbon_intensity"],
                display_order=spec["display_order"],
                is_active=True,
                is_demo=True,
                source_id=source.id if source else None,
            )
        )
        created += 1
    return created


def _seed_battery_chemistries(db: Session, source: Source | None) -> int:
    """Escreve o catálogo de químicas. Idempotente, como todo bloco daqui.

    A fonte é a da compilação de literatura, **não** a do dataset fictício: os
    números aqui são reais, e escondê-los sob o rótulo de demonstração diria ao
    leitor o contrário do que o M1 existe para dizer.
    """
    created = 0
    for spec in BATTERY_CHEMISTRIES:
        existing = (
            db.execute(select(BatteryChemistry).where(BatteryChemistry.slug == spec["slug"]))
            .scalars()
            .one_or_none()
        )
        if existing is not None:
            continue
        db.add(
            BatteryChemistry(
                slug=spec["slug"],
                name=spec["name"],
                formula=spec["formula"],
                description=spec["description"],
                nominal_voltage=spec["nominal_voltage"],
                specific_energy=spec["specific_energy"],
                energy_density=spec["energy_density"],
                specific_power=spec["specific_power"],
                cycle_efficiency=spec["cycle_efficiency"],
                cycle_life=spec["cycle_life"],
                cell_cost_per_kwh=spec["cell_cost_per_kwh"],
                thermal_safety=spec["thermal_safety"],
                thermal_runaway_temp_c=spec["thermal_runaway_temp_c"],
                operating_temp_min_c=spec["operating_temp_min_c"],
                operating_temp_max_c=spec["operating_temp_max_c"],
                max_continuous_c_rate=spec["max_continuous_c_rate"],
                peak_c_rate=spec["peak_c_rate"],
                advantages=list(spec["advantages"]),
                limitations=list(spec["limitations"]),
                typical_applications=list(spec["typical_applications"]),
                citation=spec["citation"],
                display_order=spec["display_order"],
                is_active=True,
                # Não é dado fictício: é literatura pública citada por linha.
                is_demo=False,
                source_id=source.id if source else None,
            )
        )
        created += 1
    return created


# --- Composition and designations (D-105, TM2) -------------------------------
#
# ⚠️  FICTÍCIOS, como os materiais a que se ligam. As faixas de composição foram
# escritas com a *forma* de uma especificação de liga — elemento controlado por
# faixa, por máximo, por valor nominal, um elemento declarado como resto e um
# declarado ausente — para exercitar a busca e a ficha; os números se inspiram
# de longe na ordem de grandeza de ligas padronizadas por norma pública e foram
# alterados de propósito. Não vêm de ASM, MatWeb, Total Materia nem do Granta.
#
# Os códigos de designação começam todos com "DEMO-": um código de formato real
# (S30400, 6061) colado num material fictício afirmaria que este registro *é*
# aquela liga, com propriedades inventadas. O prefixo deixa a busca demonstrável
# (`norma:UNS`, `designacao:DEMO-304`, `designacao:DEMO-*`) sem essa afirmação.
#
# Estas tabelas são só as dos dois metais do baseline, que o `conftest` e os
# testes de contagem fixa reexecutam. Os outros 73 materiais demo recebem a
# sua em `app.db.seed_extended_identity` (D-107), pelo mesmo escritor
# (`_seed_demo_identity`), chamado por `python -m app.db.seed_extended`.
DEMO_DESIGNATION_CITATION = "Tabela de designações de exemplo do MaterialSelect."
DEMO_COMPOSITION_CITATION = "Tabela de composição de exemplo do MaterialSelect."

DEMO_DESIGNATIONS: dict[str, list[dict]] = {
    "Liga Alumínio Demo A": [
        {"system": DesignationSystem.UNS, "code": "DEMO-A001"},
        {"system": DesignationSystem.ABNT, "code": "DEMO-AL-61"},
        {"system": DesignationSystem.COMERCIAL, "code": "Demoluma A"},
    ],
    "Aço Demo B": [
        {"system": DesignationSystem.UNS, "code": "DEMO-S001"},
        {"system": DesignationSystem.AISI_SAE, "code": "DEMO-304"},
        {"system": DesignationSystem.EN, "code": "DEMO-1.4001", "region": "Europa"},
        {"system": DesignationSystem.COMERCIAL, "code": "Demoinox B"},
    ],
    "Polímero Demo C": [
        {"system": DesignationSystem.COMERCIAL, "code": "Demolene C"},
    ],
}

#: Mass percent unless stated. ``max`` alone is "≤ máx."; ``balance`` is "resto"
#: and ``missing`` is "a fonte não deu valor" — neither carries a number.
DEMO_COMPOSITIONS: dict[str, list[dict]] = {
    "Liga Alumínio Demo A": [
        {"element": "Si", "min": 0.4, "max": 0.8, "unit": "%"},
        {"element": "Fe", "max": 0.7, "unit": "%"},
        {"element": "Cu", "min": 0.15, "max": 0.40, "unit": "%"},
        {"element": "Mn", "max": 0.15, "unit": "%"},
        {"element": "Mg", "min": 0.8, "max": 1.2, "nominal": 1.0, "unit": "%"},
        {"element": "Cr", "min": 0.04, "max": 0.35, "unit": "%"},
        {"element": "Zn", "max": 0.25, "unit": "%"},
        # Escrito em ppm de propósito: a trilha de unidade (original → canônica)
        # tem de aparecer na ficha também para composição.
        {"element": "Ti", "max": 1500, "unit": "ppm"},
        {"element": "Al", "balance": True},
    ],
    "Aço Demo B": [
        {"element": "C", "max": 0.07, "unit": "%"},
        {"element": "Mn", "max": 2.0, "unit": "%"},
        {"element": "Si", "max": 0.75, "unit": "%"},
        {"element": "P", "max": 0.045, "unit": "%"},
        {"element": "S", "max": 0.03, "unit": "%"},
        {"element": "Cr", "min": 17.5, "max": 19.5, "unit": "%"},
        {"element": "Ni", "min": 8.0, "max": 10.5, "unit": "%"},
        {"element": "N", "max": 0.10, "unit": "%"},
        {"element": "Mo", "missing": True},
        {"element": "Fe", "balance": True},
    ],
}


def _seed_demo_identity(
    db: Session,
    source: Source,
    designations_by_material: dict[str, list[dict]] | None = None,
    compositions_by_material: dict[str, list[dict]] | None = None,
) -> dict[str, int]:
    """Attach the fictitious designations and compositions to the demo materials.

    The two optional tables default to the five-material baseline above; the
    extended catalogue (``app.db.seed_extended_identity``) passes its own, so
    one writer serves both and a row can never be written two ways.

    Runs on every ``seed()`` and is idempotent by row, not by material: a
    database that already holds the five demo materials (production before the
    official cutover) gains the rows on the next ``semear_demo`` instead of
    being skipped because the material exists. Only ``is_demo`` materials are
    touched — a real material with one of these names is left alone.
    """
    designation_table = (
        DEMO_DESIGNATIONS if designations_by_material is None else designations_by_material
    )
    composition_table = (
        DEMO_COMPOSITIONS if compositions_by_material is None else compositions_by_material
    )
    designations = 0
    entries = 0
    names = set(designation_table) | set(composition_table)
    materials = {
        m.name: m
        for m in db.execute(
            select(Material).where(
                Material.name.in_(names),
                Material.is_demo.is_(True),
                Material.owner_id.is_(None),
            )
        ).scalars()
    }
    for name, specs in designation_table.items():
        material = materials.get(name)
        if material is None:
            continue
        existing = {(d.system, d.code_key) for d in material.designations}
        for spec in specs:
            row = MaterialDesignation(
                material_id=material.id,
                system=spec["system"],
                code=spec["code"],
                region=spec.get("region"),
                source_id=source.id,
                citation=DEMO_DESIGNATION_CITATION,
                is_demo=True,
            )
            if (row.system, row.code_key) in existing:
                continue
            db.add(row)
            designations += 1

    for name, specs in composition_table.items():
        material = materials.get(name)
        if material is None:
            continue
        built = [
            build_composition_entry(
                spec["element"],
                value_min=spec.get("min"),
                value_max=spec.get("max"),
                value_nominal=spec.get("nominal"),
                unit=spec.get("unit"),
                is_balance=spec.get("balance", False),
                is_missing=spec.get("missing", False),
            )
            for spec in specs
        ]
        validate_composition(built)
        # The demo composition has no condition (TM2-c): only those rows count.
        existing_elements = {e.element for e in material.composition if e.condition_label is None}
        for position, entry in enumerate(built):
            if entry.element in existing_elements:
                continue
            db.add(
                MaterialCompositionEntry(
                    material_id=material.id,
                    element=entry.element,
                    position=position,
                    is_balance=entry.is_balance,
                    is_missing=entry.is_missing,
                    value_min=entry.value_min,
                    value_max=entry.value_max,
                    value_nominal=entry.value_nominal,
                    original_unit=entry.original_unit,
                    normalized_min=entry.normalized_min,
                    normalized_max=entry.normalized_max,
                    normalized_nominal=entry.normalized_nominal,
                    canonical_unit=entry.canonical_unit,
                    conversion_method=entry.conversion_method,
                    source_id=source.id,
                    citation=DEMO_COMPOSITION_CITATION,
                    data_quality=DataQuality.ESTIMADO,
                    is_demo=True,
                )
            )
            entries += 1
    db.flush()
    return {"designations_created": designations, "composition_entries_created": entries}


# --- Curves (D-106, TM4) -------------------------------------------------------
#
# ⚠️  FICTÍCIAS, como os materiais a que se ligam. Os pontos foram escritos à mão
# com a *forma* das curvas de ensaio — trecho elástico, escoamento, encruamento e
# estricção na tensão–deformação; o amolecimento com a temperatura; a queda da
# resistência à fadiga com o número de ciclos, com uma faixa de dispersão — para
# exercitar a figura, a família de curvas, a escala log e o envelope. Nenhum
# número vem de ASM, MatWeb, Total Materia nem do Granta, nem de norma alguma; as
# ordens de grandeza conversam com as propriedades fictícias dos próprios
# materiais demo (módulo, resistência) e foram arredondadas de propósito.
#
# Os pontos estão em % e MPa, e a família em °C, de propósito: a trilha de
# unidade (original → canônica) tem de aparecer na ficha e no CSV também para
# curva. As curvas dos demais materiais demo vêm de
# `app.db.seed_extended_identity` (D-107), derivadas das propriedades de cada um;
# o que não tem curva ali tem a razão escrita em `DEMO_KNOWN_GAPS` (D-24).
DEMO_CURVE_CITATION = "Curva de exemplo do MaterialSelect."

DEMO_CURVES: list[dict] = [
    {
        "material": "Aço Demo B",
        "kind": CurveKind.TENSAO_DEFORMACAO,
        "title": "Tensão–deformação de engenharia em três temperaturas (fictícia)",
        "description": ("Família de curvas de tração em três temperaturas."),
        "x": ("deformacao", "Deformação de engenharia", "%"),
        "y": ("tensao", "Tensão de engenharia", "MPa"),
        "parameter": ("temperatura", "degC"),
        "series": [
            {
                "parameter": 20,
                "conditions": "Tração uniaxial; ar ambiente.",
                "points": [
                    (0, 0),
                    (0.1, 205),
                    (0.15, 270),
                    (0.3, 290),
                    (1, 320),
                    (3, 380),
                    (8, 450),
                    (15, 495),
                    (25, 500),
                    (35, 470),
                    (42, 420),
                ],
            },
            {
                "parameter": 300,
                "conditions": "Tração uniaxial; forno.",
                "points": [
                    (0, 0),
                    (0.1, 185),
                    (0.15, 230),
                    (0.3, 245),
                    (1, 270),
                    (3, 320),
                    (8, 380),
                    (15, 415),
                    (25, 420),
                    (35, 395),
                    (45, 340),
                ],
            },
            {
                "parameter": 500,
                "conditions": "Tração uniaxial; forno.",
                "points": [
                    (0, 0),
                    (0.1, 160),
                    (0.15, 175),
                    (0.3, 185),
                    (1, 200),
                    (3, 225),
                    (8, 250),
                    (15, 262),
                    (25, 255),
                    (40, 220),
                    (55, 160),
                ],
            },
        ],
    },
    {
        "material": "Liga Alumínio Demo A",
        "kind": CurveKind.TENSAO_DEFORMACAO,
        "title": "Tensão–deformação de engenharia em três temperaturas (fictícia)",
        "description": ("Família de curvas de tração em três temperaturas."),
        "x": ("deformacao", "Deformação de engenharia", "%"),
        "y": ("tensao", "Tensão de engenharia", "MPa"),
        "parameter": ("temperatura", "degC"),
        "series": [
            {
                "parameter": 20,
                "points": [
                    (0, 0),
                    (0.2, 138),
                    (0.35, 230),
                    (0.6, 265),
                    (2, 285),
                    (5, 300),
                    (9, 310),
                    (12, 305),
                    (15, 280),
                ],
            },
            {
                "parameter": 150,
                "points": [
                    (0, 0),
                    (0.2, 128),
                    (0.35, 205),
                    (0.6, 230),
                    (2, 245),
                    (5, 255),
                    (10, 258),
                    (15, 245),
                    (20, 215),
                ],
            },
            {
                "parameter": 250,
                "points": [
                    (0, 0),
                    (0.2, 110),
                    (0.35, 140),
                    (0.6, 150),
                    (2, 158),
                    (5, 160),
                    (12, 150),
                    (20, 125),
                    (28, 95),
                ],
            },
        ],
    },
    {
        "material": "Liga Alumínio Demo A",
        "kind": CurveKind.FADIGA,
        "title": "Curva S–N com faixa de dispersão (fictícia)",
        "description": ("Curva de fadiga com faixa mín.–máx. declarada."),
        "x": ("ciclos", "Número de ciclos até a falha, N", "dimensionless"),
        "y": ("tensao", "Amplitude de tensão", "MPa"),
        "parameter": ("razao_tensao", "dimensionless"),
        "series": [
            {
                "parameter": -1,
                "conditions": "Flexão rotativa, R = −1; corpos de prova polidos.",
                "points": [
                    (1e3, 260, 240, 280),
                    (1e4, 205, 185, 225),
                    (1e5, 160, 140, 180),
                    (1e6, 125, 108, 142),
                    (1e7, 100, 85, 115),
                    (1e8, 90, 76, 104),
                ],
            },
        ],
    },
]


def _seed_demo_curves(db: Session, source: Source, specs: list[dict] | None = None) -> int:
    """Attach the fictitious curves to the demo metals, idempotent by (material, title).

    ``specs`` defaults to ``DEMO_CURVES``; the extended catalogue passes the
    curves it derives from each material's own properties. A spec whose
    ``parameter`` is ``None`` is a single curve, not a family.

    Same shape as ``_seed_demo_identity``: runs on every ``seed()`` and touches
    only ``is_demo`` materials, so a database that already holds the demo
    materials gains the curves on the next ``semear_demo``. Built through the
    domain builder, so a seed curve cannot be one the importer would refuse.
    """
    curve_specs = DEMO_CURVES if specs is None else specs
    names = {spec["material"] for spec in curve_specs}
    materials = {
        m.name: m
        for m in db.execute(
            select(Material).where(
                Material.name.in_(names),
                Material.is_demo.is_(True),
                Material.owner_id.is_(None),
            )
        ).scalars()
    }
    created = 0
    for spec in curve_specs:
        material = materials.get(spec["material"])
        if material is None:
            continue
        exists = db.execute(
            select(MaterialCurve.id).where(
                MaterialCurve.material_id == material.id,
                MaterialCurve.kind == spec["kind"],
                MaterialCurve.title == spec["title"],
            )
        ).scalar_one_or_none()
        if exists is not None:
            continue
        x_quantity, x_label, x_unit = spec["x"]
        y_quantity, y_label, y_unit = spec["y"]
        parameter_quantity, parameter_unit = spec["parameter"] or (None, None)
        normalized = build_curve(
            spec["kind"],
            x_quantity=x_quantity,
            x_unit=x_unit,
            y_quantity=y_quantity,
            y_unit=y_unit,
            parameter_quantity=parameter_quantity,
            series=[
                SeriesInput(
                    points=[PointInput(*point) for point in series["points"]],
                    conditions=series.get("conditions"),
                    parameter=series.get("parameter"),
                    parameter_unit=parameter_unit,
                )
                for series in spec["series"]
            ],
        )
        db.add(
            curve_rows(
                normalized,
                material_id=material.id,
                title=spec["title"],
                description=spec["description"],
                x_label=x_label,
                y_label=y_label,
                source_id=source.id,
                citation=DEMO_CURVE_CITATION,
                data_quality=DataQuality.ESTIMADO,
                is_demo=True,
            )
        )
        created += 1
    db.flush()
    return created


def seed_reference(db: Session) -> dict[str, int]:
    """Populate reusable non-demo reference data only.

    This is the production-safe seed used after the official catalogue cutover.
    It intentionally does not create demo materials, demo processes, demo
    transport modes or the extended exercise catalogue.
    """
    for spec in CLASSES:
        _get_or_create_class(
            db,
            spec["name"],
            spec["slug"],
            applications=spec.get("applications"),
            characteristics=spec.get("characteristics"),
        )
    for spec in PROPERTIES:
        _get_or_create_property(db, spec)
    for spec in SOURCES:
        if not spec.get("is_demo", False):
            _get_or_create_source(db, spec)
    for spec in PERFORMANCE_INDICES:
        _get_or_create_index(db, spec, is_demo=False)
    db.flush()

    battery_source = (
        db.execute(select(Source).where(Source.label == BATTERY_SOURCE_LABEL))
        .scalars()
        .one_or_none()
    )
    battery_created = _seed_battery_chemistries(db, battery_source)
    db.flush()
    return {
        "classes": len(CLASSES),
        "properties": len(PROPERTIES),
        "indices": len(PERFORMANCE_INDICES),
        "battery_chemistries": battery_created,
    }


def seed(db: Session) -> dict[str, int]:
    """Populate reference data plus the synthetic demonstration catalogue.

    Kept as the development/test baseline. Production after official cutover
    must use app.db.seed_reference instead.
    """
    reference_summary = seed_reference(db)

    demo_source_spec = next(spec for spec in SOURCES if spec.get("is_demo", False))
    _get_or_create_source(db, demo_source_spec)
    db.flush()

    demo_source = (
        db.execute(select(Source).where(Source.label == DEMO_SOURCE_LABEL)).scalars().one_or_none()
    )
    prop_by_slug = {p.slug: p for p in db.execute(select(PropertyDefinition)).scalars().all()}

    created_materials = 0
    material_repo = MaterialRepository(db)
    # Idempotence key: the name among catalogue demo materials only (D-185). A
    # real or user-owned material with the same name neither hides the demo one
    # nor, matching twice, makes the lookup raise MultipleResultsFound.
    existing_demo_names = set(
        db.execute(
            select(Material.name).where(Material.is_demo.is_(True), Material.owner_id.is_(None))
        ).scalars()
    )
    for mat_spec in DEMO_MATERIALS:
        if mat_spec["name"] in existing_demo_names:
            continue
        material_class = _get_or_create_class(
            db, mat_spec["class_slug"].title(), mat_spec["class_slug"]
        )
        material = Material(
            name=mat_spec["name"],
            class_id=material_class.id,
            subclass=mat_spec.get("subclass"),
            description=mat_spec.get("description"),
            keywords=mat_spec.get("keywords", []),
            is_demo=True,
        )
        db.add(material)
        db.flush()
        for value_spec in mat_spec["values"]:
            prop = prop_by_slug[value_spec["slug"]]
            row = _build_value_row(value_spec, prop, demo_source)
            row.material_id = material.id
            db.add(row)
        material_repo.sync_keywords(material.id, mat_spec.get("keywords", []))
        created_materials += 1

    db.flush()
    assert demo_source is not None
    identity_summary = _seed_demo_identity(db, demo_source)
    curves_created = _seed_demo_curves(db, demo_source)
    cae_values_created = seed_demo_cae_values(db, demo_source, DEMO_MATERIALS)  # D-124

    process_summary = _seed_process_universe(db)
    transport_created = _seed_transport_modes(db, demo_source)

    db.commit()
    return {
        **reference_summary,
        "materials_created": created_materials,
        **identity_summary,
        "curves_created": curves_created,
        "cae_values_created": cae_values_created,
        "transport_modes": transport_created,
        **process_summary,
    }


def seed_e2e_session(db: Session) -> None:
    """Write a fixed logged-in, subscribed session for the Playwright suite.

    Only runs when ``ENVIRONMENT=development`` *and* ``E2E_SESSION_TOKEN`` is
    set — never in production, and a no-op for a developer running
    ``python -m app.db.seed`` locally without that variable. Login is
    Google-only (A5) and CI has no OAuth client to run a real flow with;
    ``playwright.config.ts`` passes this token to the API process, and
    ``e2e/session.ts`` injects it straight into the browser as the
    ``msai_session`` cookie, skipping Google entirely without exposing any
    bypass route from the API itself.

    The active ``Subscription`` written alongside the session exists for the
    same reason and under the same guard: since every router but ``/health``,
    ``/auth`` and ``/billing`` now requires one, a logged-in-but-unsubscribed
    fixture user would land on ``/assinatura`` and 403 on every API call the
    specs make. Stripe is never contacted here — the gate reads the local
    ``status`` column, so fictitious ids are enough.
    """
    token = os.environ.get("E2E_SESSION_TOKEN")
    if not token or settings.environment != "development":
        return

    user = (
        db.execute(select(User).where(User.google_sub == E2E_USER_GOOGLE_SUB))
        .scalars()
        .one_or_none()
    )
    if user is None:
        user = User(
            google_sub=E2E_USER_GOOGLE_SUB,
            email="e2e@example.com",
            name="Usuária E2E",
        )
        db.add(user)
        db.flush()
        db.add(Project(name="Meu projeto", owner_id=user.id))

    # The row holds the token's SHA-256, like every session (D-223); the
    # browser still gets the token itself from ``e2e/session.ts``.
    if db.get(UserSession, hash_session_token(token)) is None:
        db.add(
            UserSession(
                id=hash_session_token(token),
                user_id=user.id,
                expires_at=datetime.now(UTC) + timedelta(hours=settings.session_ttl_hours),
            )
        )

    subscriptions = SubscriptionRepository(db)
    if subscriptions.get_by_user_id(user.id) is None:
        subscriptions.create(
            user_id=user.id,
            stripe_customer_id=E2E_STRIPE_CUSTOMER_ID,
            stripe_subscription_id=E2E_STRIPE_SUBSCRIPTION_ID,
            status="active",
        )
    db.commit()


def main() -> None:
    """CLI entry point: create tables if missing, then seed."""
    # create_all is a convenience for the SQLite dev flow; migrations remain the
    # source of truth (see alembic/).
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        summary = seed(db)
        seed_e2e_session(db)
    print(f"[seed] Concluído: {summary}")


if __name__ == "__main__":
    main()
