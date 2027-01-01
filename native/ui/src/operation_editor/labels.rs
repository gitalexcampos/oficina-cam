//! Integration check for shared JS catalog keys used by the operation editor.
use crate::localization::Language;

#[test]
fn grid_and_hole_controls_use_the_shared_catalog() {
    let keys = [
        "X em G54 · mm",
        "Y em G54 · mm",
        "Centros de furação",
        "Adicionar centro XY",
        "Remover centro XY",
        "Informe coordenadas X e Y válidas em G54.",
        "Há centros de furação repetidos.",
        "Selecione de 1 a 1000 centros para furar.",
        // STEP detection and suggested drilling heights (src/app/app.js).
        "Detectar furos no STEP",
        concat!(
            "Nenhum furo cilíndrico identificado neste STEP. ",
            "Você pode selecionar círculos ou inserir centros XY."
        ),
        "A lista mostra apenas os primeiros 1000 furos.",
        "Furo cego",
        "Furo passante",
        "Profundidade não identificada",
        "Selecionar",
        "Remover",
        "Revisar alturas sugeridas",
        "Confirmar alturas da furação",
        "Entrada e fim do furo no CAD",
        "Topo do ciclo",
        "Z final da ponta em G54 · mm",
        "Cancelar",
        "Aplicar alturas",
        concat!(
            "Confira o limite da ponta da fresa e a folga no fundo. ",
            "A altura do CAD não confirma a preparação do material."
        ),
        concat!(
            "Confirme o Z da ponta e a folga abaixo da peça. ",
            "A sugestão termina na saída geométrica, sem acrescentar o comprimento da ponta."
        ),
        concat!(
            "Confirme o Z da ponta. ",
            "Para fundo plano, atingir o fundo com a ponta deixa o cone acima desse plano."
        ),
        "Alturas confirmadas. Confira a ferramenta e calcule a furação.",
        "Selecione somente furos STEP com profundidade identificada para usar a sugestão.",
        "Separe os furos com diâmetro, altura ou profundidade diferentes em outra operação.",
        "O modelo ou a seleção mudou. Revise as alturas novamente.",
        "A profundidade da ponta excede o comprimento útil da broca.",
        // STEP source, candidate, G54 origin and machining limit diagnostics.
        "Não foi possível alinhar as arestas CAD à peça.",
        "O STEP excede o limite para leitura de perfis CAD.",
        "As unidades das arestas do STEP são ambíguas ou não são suportadas.",
        "Perfis de ocorrências STEP transformadas não são suportados.",
        "Escolha um perfil circular fechado para obter o centro.",
        "Seleção do ponto zero inválida.",
        "Orientação dos eixos do zero inválida.",
        "Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm.",
        "Referências e deslocamentos dos limites de usinagem inválidos.",
        "O limite inferior não pode ficar abaixo da base do bloco.",
        concat!(
            "O limite inferior não pode ficar abaixo da base do modelo STL. ",
            "A margem inferior do bloco não altera o limite de usinagem."
        ),
        "O topo do furo deve ficar no topo do bloco ou acima dele.",
        "O limite superior deve ficar acima do inferior, com faixa útil de pelo menos 0,001 mm.",
        "A faixa de usinagem não contém espessura útil do bloco.",
        "Z seguro deve ficar acima do limite superior de usinagem.",
        "Confirmo o pré-furo de todos os centros conforme o fabricante do macho.",
        "Confirmo o pré-furo em todos os centros, medido a partir do topo do bloco.",
        "Confirmo o ressalto preparado e o espaço livre ao redor até a profundidade definida.",
        "Confirmo o pré-furo já aberto, com diâmetro e profundidade suficientes.",
        "Ângulo da rampa · °",
        "Camada máxima · mm",
        "Passo lateral · mm",
        "Avanço · mm/min",
        "Mergulho · mm/min",
        "Rotação · rpm",
        "Margem X · mm",
        "Margem Y · mm",
        "Margem superior · mm",
        "Margem inferior · mm",
        "Zero X no modelo · mm",
        "Zero Y no modelo · mm",
        "Zero Z no modelo · mm",
        "Profundidade útil do pré-furo · mm",
        "Retração acima do furo · mm",
        "Passo máximo de furação · mm",
        "Retração curta · mm",
        "Pausa por furo · s",
        "Diâmetro do pré-furo · mm",
        "Altura de partida · mm",
        "Pré-furo · Ø mm",
        "Entrada do macho · mm",
        "Ø final · mm",
        "Sobremetal axial · mm",
        "Folga radial livre · mm",
        "Folga abaixo da ponta · mm",
        "Entradas da rosca",
        "Passadas radiais",
        "Ø ressalto · mm",
        "Ø pré-furo · mm",
        "Repetições de acabamento",
        "Correção do raio · mm",
        "Deslocamento da ponta · mm",
        "Profundidade do alojamento · mm",
        "Profundidade livre do pré-furo · mm",
        "Avanço de furação · mm/min",
        "Avanço sincronizado · mm/min",
        "Descida por volta · mm",
        "Passo vertical · mm",
        "Calcular percurso →",
        "✓ Atualizar operação",
        "+ Adicionar operação",
        "Selecionar mesmo diâmetro",
        "Furação simples",
        "Furação profunda",
        "Quebra de cavaco",
        "Pausa no fundo",
        "Segundos",
        "Milissegundos",
        "Helicoidal",
        "Camadas circulares",
        "Rebaixo cilíndrico",
        "Faceamento localizado",
        "Concordante",
        "Discordante",
        "Interna",
        "Externa",
        "Direita",
        "Esquerda",
        "ISO métrica",
        "ISO métrica fina",
        "UNC",
        "UNF",
        "Personalizada",
        "Macho de corte",
        "Macho de conformação",
        "Ciclo de furação",
        "Unidade de G4 no Mach3",
        "Estratégia do furo",
        "Tipo de alojamento",
        "Medida do parafuso",
        "Tipo de rosca",
        "Sentido da rosca",
        "Tipo de macho",
        "Padrão de rosca",
        "Medida da rosca",
        "Direção de corte",
        "Ø nominal · mm",
        "Passo da rosca · mm",
        "Ø menor · 0 = automático",
        "Ø do alojamento · mm",
        "Ângulo total · °",
        "Ângulo total da ponta · °",
        "Ø piloto · mm",
        "Comprimento do piloto · mm",
        "Ângulo do piloto · °",
        "Diâmetro da ponta · mm",
        "Passo · mm/volta",
        "Ângulo do perfil · °",
        "Dentes axiais · 1 = perfil único",
        "Passo mínimo da fresa · mm",
        "Passo máximo da fresa · mm",
        "TPI máximo",
        "TPI mínimo",
        "Fios por polegada · TPI",
        "Referência XY",
        "Referência Z",
        "Direção de X positivo",
        "Inverter X e Y · 180°",
        "Ângulo máximo da rampa · °",
        "Descida máxima por volta · mm",
        "Avanço da rampa · mm/min",
        "Voltas de acabamento",
        "Limites do modelo STL",
        "Limites do bloco",
        "Posição personalizada",
        "Topo do modelo STL",
        "Topo do bloco",
        "Base do modelo STL",
        "Base do bloco",
        "Altura personalizada",
        "X+ da peça · padrão",
        "Y+ da peça · girar 90°",
        "X− da peça · girar 180°",
        "Y− da peça · girar 270°",
        "X mínimo, Y mínimo",
        "X centro, Y mínimo",
        "X máximo, Y mínimo",
        "X mínimo, Y centro",
        "X centro, Y centro",
        "X máximo, Y centro",
        "X mínimo, Y máximo",
        "X centro, Y máximo",
        "X máximo, Y máximo",
    ];
    let script = r#"
        import {INTERFACE_LANGUAGES,translateText} from './src/i18n/i18n.js';
        const labels=process.argv.slice(1).map(key=>INTERFACE_LANGUAGES.map(lang=>translateText(key,lang)));
        process.stdout.write(JSON.stringify(labels));
    "#;
    let source = std::process::Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", script])
        .args(keys)
        .output()
        .unwrap();
    assert!(source.status.success());
    let expected = oficina_project_probe::machining::read_input(&source.stdout).unwrap();
    assert_eq!(keys.len(), 174);
    for (i, key) in keys.into_iter().enumerate() {
        assert_eq!(Language::Pt.translated(key), key);
        for language in [
            Language::Pt,
            Language::En,
            Language::Es,
            Language::De,
            Language::It,
            Language::Fr,
            Language::Ru,
            Language::Tr,
            Language::Pl,
            Language::ZhTw,
        ] {
            let value = language.translated(key);
            assert!(!value.is_empty());
            assert_eq!(
                value,
                expected[i][language as usize].as_str().unwrap(),
                "{language:?} {key}"
            );
        }
    }
    let custom = String::from("centro-xy-01");
    assert_eq!(Language::En.translated(&custom), custom.as_str());
}
