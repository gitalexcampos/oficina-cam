//! Factory synchronization and material-specific rates from material-presets.js and preset-library.js.
use super::{cutter::*, preset::*, *};

const REVIEW:&str="A geometria ou a montagem da ferramenta cadastrada mudou. Confira os valores e salve o preset para esta ferramenta.";
const EMPTY: &str = "Preencha o avanço e o RPM para esta broca e material, depois salve o preset.";
const GRAPHITE_062: &str = concat!(
    "Grafite: revise e salve este preset antes de aplicar. ",
    "A indicação 55 HRC não identifica o revestimento nem valida os passos de 150%/25% para este material."
);
const T3: &str = "oficina-cam.t3-preset-rates.v1";
pub const MIGRATION_KEY: &str = T3;

fn drill(p: &Value, t: &Value, m: &str) -> Value {
    let mut record = p.clone();
    let d = n(&t["diameter"]);
    let small = d <= 5.0;
    let standard = catalog()["tools"].as_array().unwrap().iter().any(|x| {
        x["id"] == t["id"]
            && x["tool"] == "drill"
            && ["diameter", "drillAngle", "flute", "flutes", "shankDiameter"]
                .iter()
                .all(|&k| same(&t[k], &x[k]))
    });
    if !standard || t.get("drillKind").is_some() {
        merge(
            &mut record,
            &json!({"needsReview":true,"reviewReason":EMPTY,"rpm":null,"feed":null,"drillPeck":null}),
        );
        return record;
    }
    let (rpm,load,peck,notes)=match m {
        "softwood"|"plywood"|"hardwood"=>{
            let (rpm,load,peck)=match m{
                "softwood"=>(3000.0,0.016,1.0),
                "plywood"=>(if small{2600.0}else{2200.0},0.012,0.75),
                _=>(if small{2500.0}else{1500.0},0.010,0.5)
            };
            (rpm,d*load,peck,concat!("Referência HSS para madeira seca. RPM adaptado da tabela de broca helicoidal. ",
                "Avanço por volta e passo são valores iniciais estimados pelo Oficina CAM. Laguna DP20, tabela de RPM: ",
                "https://lagunatools.com/wp-content/uploads/2024/09/dp20-manual-082924-1.pdf#page=34").to_string())
        },
        "aluminum"|"steel"=>{
            let (rpm,load,peck,metal)=if m=="aluminum"{
                (if small{3500.0}else{1700.0},if small{0.08}else{0.13},0.75,"alumínio 6061")
            }else{(if small{1750.0}else{850.0},if small{0.09}else{0.15},0.5,"aço baixo carbono")};
            let notes=format!(concat!("Referência HSS para {} com lubrificação de corte. Confirme que o spindle consegue manter esta ",
                "rotação sob carga. Passo inicial estimado pelo Oficina CAM. Milwaukee, guia de furação HSS: ",
                "https://static.milwaukeetool.eu/NetC.MilwaukeeTools/media/MediaLibrary/",
                "Milw_Acc_HT_Catalogue_2024_UK_WEB-%281%29.pdf#page=24"),metal);
            (rpm,load,peck,notes)
        },
        _=>((35000.0/(std::f64::consts::PI*d)/100.0).floor()*100.0,0.010*d,0.5,
            concat!("Ponto de partida extrapolado para poucos furos em grafite usinável, a seco, com extração de pó e retração completa. ",
            "Para produção repetitiva, prefira uma broca de metal duro apropriada. Dados experimentais HSS: ",
            "https://pmc.ncbi.nlm.nih.gov/articles/PMC13150586/ e avanço/evacuação: https://tri-gemini.com/protips/#Drilling").to_string())
    };
    merge(
        &mut record,
        &json!({"rpm":rpm,"feed":(rpm*load).round(),"drillPeck":(d*peck*1000.0).round()/1000.0,"notes":notes}),
    );
    record
}

fn blocked(p: &mut Value, notes: &mut Vec<String>, message: &str) {
    notes.push(message.to_string());
    merge(
        p,
        &json!({"needsReview":true,"reviewReason":message,"notes":notes.join("\n")}),
    );
}

fn graphite(p: &mut Value, t: &Value) {
    let mut notes=vec![
        concat!("Ponto de partida adaptado para metal duro; não é uma velocidade ideal nem uma tabela validada para a fresa genérica ",
            "anunciada como 55 HRC. Não pressupõe revestimento diamantado.").to_string(),
        concat!("Os 150% de descida e 25% de lateral foram mantidos do cadastro escolhido. NÃO correspondem às condições da referência: ",
            "reta GSR/GSL/GXR usa ap=0,5D e ae=0,05D; esférica GBR/GBL/GXB usa ap=0,1D e ae=0,3D. ",
            "Revise esses passos antes de aplicar.").into(),
        concat!("Confira o fabricante, o grau do grafite e a rigidez da montagem, sobretudo com 40 mm livres. O desgaste de metal duro ",
            "comum pode ser rápido no grafite abrasivo. Use captação de pó apropriada à máquina.").into()
    ];
    if t["tool"] == "tapered-ball" {
        return blocked(p,&mut notes,concat!("Grafite com cônica esférica: preencha os avanços e RPM do fabricante. Não foi encontrada ",
            "referência compatível para a ponta R0,5 mm, 4,18° por lado e metal duro 55 HRC sem revestimento identificado."));
    }
    let d = n(&t["diameter"]);
    if n(&t["flutes"]) != 2.0 || !(2.0..=8.0).contains(&d) {
        return blocked(
            p,
            &mut notes,
            concat!(
                "Grafite: a referência automática cobre apenas retas/esféricas de 2 cortes e Ø2–8 mm. ",
                "Preencha os valores do fabricante para esta ferramenta."
            ),
        );
    }
    let ball = t["tool"] == "ball";
    let (speeds, feeds, factor, title, page) = if ball {
        (
            [44000., 22000., 15000., 11000.],
            [800., 1000., 1200., 1800.],
            0.88,
            "GBR/GBL/GXB para grafite, A445",
            446,
        )
    } else {
        (
            [36000., 18000., 12000., 9000.],
            [1000., 1200., 1400., 2000.],
            0.9,
            "GSR/GSL/GXR para grafite, A461",
            462,
        )
    };
    let load = |i: usize| feeds[i] / (speeds[i] * 2.0) * factor;
    let i = if d <= 4.0 {
        0
    } else if d <= 6.0 {
        1
    } else {
        2
    };
    let ratio = (d - 2.0 - (i * 2) as f64) / 2.0;
    let chip = load(i) + ratio * (load(i + 1) - load(i));
    let rpm = ((72000.0 / d).min(24000.0).min(3000.0 / (2.0 * chip)) / 100.0).floor() * 100.0;
    let feed = (rpm * 2.0 * chip).round().min(3000.0);
    let plunge = ((feed * 0.15 / 10.0).floor() * 10.0).clamp(10.0, 150.0);
    notes.push(format!(concat!("Referência para 2 cortes, Ø2–8 mm; carga por dente interpolada entre os diâmetros tabelados. ",
        "A adaptação usa {}% da carga calculada a partir do menor avanço da tabela; rotação adaptada de 72.000/diâmetro, ",
        "limitada a 24.000 RPM e 3.000 mm/min."),if ball{88}else{90}));
    notes.push(concat!("Mergulho provisório: até 15% do avanço, arredondado para baixo e limitado a 150 mm/min; ",
        "confirme a capacidade de entrada da fresa. Esses ajustes não validam corte de canal cheio nem profundidade elevada.").into());
    notes.push(format!(
        "Fonte: MOLDINO · {title} — https://data.moldino.com/catalog_pdf/mdctlg25-26_endmill.pdf#page={page}"
    ));
    merge(
        p,
        &json!({"rpm":rpm,"feed":feed,"plunge":plunge,"notes":notes.join("\n")}),
    );
}

fn milling(p: &mut Value, t: &Value, m: &str) {
    merge(
        p,
        &json!({"depthPercent":150,"stepPercent":25,"feed":null,"rpm":null,"plunge":null}),
    );
    if m == "graphite" {
        return graphite(p, t);
    }
    let cuts = n(&t["flutes"]);
    let d = n(&t["diameter"]);
    let cone = t["tool"] == "tapered-ball";
    let metal = m == "aluminum";
    let manual = |p: &mut Value, reason: &str| blocked(p, &mut Vec::new(), reason);
    if cuts > if metal { 3.0 } else { 4.0 } || cone && cuts != 2.0 {
        return manual(p,"Preencha as velocidades manualmente: não há referência automática para esta quantidade de cortes neste material.");
    }
    if !(if cone { 0.5..=2.0 } else { 2.0..=8.0 }).contains(&d) {
        return manual(
            p,
            concat!(
                "Velocidades manuais necessárias fora da faixa pesquisada: ",
                "Ø2–8 mm para retas/esféricas e ponta Ø0,5–2 mm para cônicas."
            ),
        );
    }
    if cone && metal {
        return manual(
            p,
            concat!(
                "Confirme que esta cônica é indicada para alumínio e preencha as velocidades do fabricante. ",
                "Não há referência automática compatível."
            ),
        );
    }
    if cone && n(&t["taperAngle"]) > 10.0 {
        return manual(
            p,
            "Para cônicas acima de 10° por lado, preencha as velocidades do fabricante.",
        );
    }
    let (speed, loads, taper) = match m {
        "softwood" => (20000.0, [0.04, 0.05, 0.06, 0.09, 0.10], 0.040),
        "plywood" => (18000.0, [0.03, 0.05, 0.06, 0.08, 0.09], 0.035),
        "hardwood" => (16000.0, [0.02, 0.04, 0.06, 0.08, 0.10], 0.030),
        _ => (16000.0, [0.01, 0.02, 0.02, 0.03, 0.04], 0.0),
    };
    let ds = [2.0, 3.0, 4.0, 6.0, 8.0];
    let i = (1..5).find(|&i| d <= ds[i]).unwrap_or(4);
    let chip = if cone {
        taper * d.sqrt()
    } else {
        loads[i - 1] + (loads[i] - loads[i - 1]) * (d - ds[i - 1]) / (ds[i] - ds[i - 1])
    };
    let base: f64 = if cone { 18000.0 } else { speed };
    let rpm = (base.min(24000.0).min(3000.0 / (cuts * chip)) / 100.0).floor() * 100.0;
    if rpm < 100.0 {
        return manual(p, "Confira o número de cortes e os limites da máquina.");
    }
    let feed = (rpm * cuts * chip).round().min(3000.0);
    let plunge = (feed * 0.15).round().clamp(
        1.0,
        if metal {
            100.0
        } else if cone {
            150.0
        } else {
            300.0
        },
    );
    let mut notes = vec![
        concat!(
            "Passos iniciais do cadastro: descida de 150% e lateral de 25% do diâmetro, editáveis. ",
            "Essas porcentagens foram escolhidas para seus presets; não certificam engajamento constante."
        ),
        concat!(
            "Avanço = RPM × cortes × carga por dente. As velocidades usam referências por material e diâmetro, ",
            "com adaptação para a máquina de até 3.000 mm/min e 24.000 RPM."
        ),
    ];
    if rpm < base {
        notes.push("Rotação e avanço reduzidos juntos para respeitar 3.000 mm/min. Confira se o spindle trabalha nesta rotação.");
    }
    if cone {
        notes.push("Na cônica, diâmetro significa o diâmetro da ponta esférica. Confira a montagem e a folga do cone nas paredes.");
    }
    if m == "hardwood" {
        notes.push(concat!(
            "Os valores não são uma tabela específica validada para Ipê, Jatobá ou Roxinho; ",
            "salve os ajustes confirmados na sua máquina."
        ));
    }
    if metal {
        notes.push("Referência para alumínio 6061 com fresa apropriada, lubrificação e retirada de cavacos.");
    }
    merge(
        p,
        &json!({"feed":feed,"rpm":rpm,"plunge":plunge,"notes":notes.join("\n")}),
    );
}

fn t3(p: &mut Value) {
    merge(p, &json!({"feed":1800,"plunge":333,"rpm":18000}));
}

fn default_preset(t: &Value, m: &str, label: &str, reference: &Value, migrate: bool) -> Checked<Value> {
    let id = text(&t["id"]);
    let k = text(&t["tool"]);
    let name = prefix(text(&t["name"]), 70);
    let mut p = json!({"toolId":id,"id":format!("reference-{id}-{m}"),"material":m,
        "name":format!("{label} · {name}"),"referenceCutter":reference});
    match k {
        "drill" => p = drill(&p, t, m),
        "tap" => merge(
            &mut p,
            &json!({"rpm":null,"needsReview":true,"reviewReason":"Informe a rotação do macho para este material."}),
        ),
        _ if rates_only(k) => {
            let reason = if k == "threadMill" {
                "Confira os avanços da fresa de rosca para este material."
            } else {
                "Confira os avanços da fresa de chanfrar para este material."
            };
            merge(&mut p, &json!({"needsReview":true,"reviewReason":reason}));
            for (key, max) in [("feed", 3000.0), ("plunge", 3000.0), ("rpm", 24000.0)] {
                p[key] = if (1.0..=max).contains(&n(&t[key])) {
                    t[key].clone()
                } else {
                    Value::Null
                };
            }
        }
        _ => {
            milling(&mut p, t, m);
            if migrate {
                t3(&mut p);
                p["needsReview"] = json!(false);
                p["reviewReason"] = json!("");
            }
        }
    }
    validate_preset(&p)
}

impl Library {
    pub fn sync(&mut self) -> Checked<()> {
        let mut draft = self.clone();
        for t in &self.tools {
            let k = text(&t["tool"]);
            let id = text(&t["id"]);
            if undercut(k)
                || k == "drill" && t["drillKind"] == "boring"
                || (special(k) || k == "vbit") && reference_cutter(t).is_err()
            {
                continue;
            }
            let reference = reference_cutter(t)?;
            let migrate =
                !rates_only(k) && k != "drill" && n(&t["toolNumber"]) == 3.0 && !id.starts_with("fusion-");
            let fresh = migrate && !draft.migrated.iter().any(|x| x == id);
            for &(m, label) in materials(k) {
                if let Some(p) = draft
                    .presets
                    .iter_mut()
                    .find(|v| v["toolId"] == id && v["material"] == m)
                {
                    let defaults = || default_preset(t, m, label, &reference, migrate);
                    if k == "drill"
                        && p["referenceCutter"]["tool"] == "drill"
                        && p["id"] == format!("reference-{id}-{m}")
                        && p["needsReview"] == true
                        && p["reviewReason"] == EMPTY
                        && p["notes"] == ""
                        && [&*p, &p["operations"]["drill"]]
                            .iter()
                            .all(|s| ["feed", "rpm", "drillPeck"].iter().all(|&key| s[key].is_null()))
                        && same_cutter(&p["referenceCutter"], &reference)
                    {
                        let mut updated = defaults()?;
                        if updated["needsReview"] == false {
                            updated["name"] = p["name"].clone();
                            *p = updated;
                        }
                    }
                    if k != "drill"
                        && !rates_only(k)
                        && m == "graphite"
                        && p["id"] == format!("reference-{id}-graphite")
                        && p["needsReview"] == true
                        && p["reviewReason"] == GRAPHITE_062
                        && complete(p)
                        && same_cutter(&p["referenceCutter"], &reference)
                        && defaults()?["needsReview"] == false
                    {
                        p["needsReview"] = json!(false);
                        p["reviewReason"] = json!("");
                    }
                } else {
                    draft.presets.push(default_preset(t, m, label, &reference, migrate)?);
                }
            }
            for p in draft.presets.iter_mut().filter(|v| v["toolId"] == id) {
                let old = text(&p["referenceCutter"]["tool"]);
                let matches = same_cutter(&p["referenceCutter"], &reference);
                if fresh && !rates_only(old) && old != "drill" {
                    t3(p);
                    for item in p["operations"].as_object_mut().unwrap().values_mut() {
                        t3(item);
                    }
                    if matches {
                        p["needsReview"] = json!(false);
                        p["reviewReason"] = json!("");
                    }
                }
                if !matches {
                    p["needsReview"] = json!(true);
                    p["reviewReason"] = json!(REVIEW);
                }
            }
            if fresh {
                draft.migrated.push(id.to_owned());
            }
        }
        draft.validate_size()?;
        *self = draft;
        Ok(())
    }
}
