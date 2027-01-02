//! G54 and axial limits. engine.js resolveOrigin and resolveMachiningLimits.
use oficina_parity::cam::work_origin::{resolve_origin, Origin, Parameters};
use serde_json::{json, Value};

pub(super) fn origin_json(o: &Origin) -> Value {
    json!({"position":o.position,"axes":o.axes,"axisX":o.axis_x,"xyLabel":o.xy_label,
        "zLabel":o.z_label,"axisLabel":o.axis_label})
}

pub(super) fn reference(model: &Value, p: &Value) -> Result<(Origin, [f64; 3]), String> {
    let size: [f64; 3] =
        serde_json::from_value(model["size"].clone()).map_err(|_| "Invalid model dimensions")?;
    let num = |key: &str| p[key].as_f64();
    let text = |key: &str| (!p[key].is_null()).then(|| p[key].as_str().unwrap_or(""));
    let param = Parameters {
        origin_ref: text("originRef"),
        origin_point: (!p["originPoint"].is_null()).then(|| num("originPoint").unwrap_or(f64::NAN)),
        origin_z: text("originZ"),
        origin_axis: text("originAxis"),
        origin_x: num("originX"),
        origin_y: num("originY"),
        origin_z_value: num("originZValue"),
        margin: num("margin"),
        margin_x: num("marginX"),
        margin_y: num("marginY"),
        top: num("top"),
        bottom_margin: num("bottomMargin"),
    };
    let origin = resolve_origin(size, &param).map_err(|e| e.to_string())?;
    Ok((origin, size))
}

pub(super) fn setup(input: &Value) -> Result<(Origin, Value), String> {
    resolve(&input["model"], &input["p"])
}

pub(super) fn resolve(model: &Value, p: &Value) -> Result<(Origin, Value), String> {
    let (origin, size) = reference(model, p)?;
    let num = |key: &str| p[key].as_f64();
    let text = |key: &str| (!p[key].is_null()).then(|| p[key].as_str().unwrap_or(""));
    let oz = origin.position[2];
    let stock = num("top").ok_or("Missing stock top")?;
    let base = -size[2];
    let bottom = num("bottomMargin").unwrap_or_default();
    let floor = base - bottom;
    let indexed = p.get("rotaryAngle").is_some();
    let op = text("operation").ok_or("Missing operation")?;
    let flat_drill = op == "drill" && p["tool"] == "flat";
    let ceil = |n: f64| oz + ((n - oz) * 1000. - 1e-8).ceil() / 1000.;
    let enabled = indexed
        || flat_drill
        || [
            "limitTopRef",
            "limitBottomRef",
            "limitTopOffset",
            "limitBottomOffset",
        ]
        .iter()
        .any(|key| p.get(key).is_some());
    if !enabled {
        let top = if op == "face" {
            stock.max(ceil(stock))
        } else {
            stock
        };
        return Ok((
            origin,
            json!({"enabled":false,"top":top,"bottom":base,"stockTop":stock,"assumesClearedAbove":false}),
        ));
    }
    let dxf = matches!(text("areaMode"), Some("dxf-profile" | "model-lines"));
    let value = |reference: &str, offset: &str, default: &str| -> Result<f64, String> {
        let error = "Referências e deslocamentos dos limites de usinagem inválidos.";
        let h = match text(reference).unwrap_or(default) {
            "model-top" => 0.,
            "stock-top" => stock,
            "model-bottom" => base,
            "custom" => oz,
            "stock-bottom" if dxf => floor,
            _ => return Err(error.into()),
        };
        let delta = if p[offset].is_null() {
            0.
        } else {
            num(offset).ok_or(error)?
        };
        if delta.abs() > 100000. {
            return Err(error.into());
        }
        Ok(h + delta)
    };
    let spoil = p["limitBottomRef"] == "spoilboard";
    let offset = num("limitBottomOffset").unwrap_or(0.);
    if spoil {
        if op != "profile2d"
            || indexed
            || super::active(&p["cylinderTrace"])
            || super::active(&p["rotaryFinish"])
        {
            return Err(
                "A penetração na placa de sacrifício só está disponível no Contorno 2D em 3 eixos."
                    .into(),
            );
        }
        if offset < 0.001 {
            return Err(
                "Informe uma penetração de pelo menos 0,001 mm na placa de sacrifício.".into(),
            );
        }
    }
    let upper = value("limitTopRef", "limitTopOffset", "stock-top")?;
    let lower = if spoil {
        floor - offset
    } else {
        value("limitBottomRef", "limitBottomOffset", "model-bottom")?
    };
    let explicit =
        num("indexedDepth") == Some(1.) && p["limitBottomRef"] == "custom" && offset < 0.;
    let lower = if indexed && !explicit {
        oz.max(lower)
    } else {
        lower
    };
    let below = "O limite inferior não pode ficar abaixo da base do bloco.";
    if flat_drill && lower < floor - 1e-9 {
        return Err(below.into());
    }
    let min = if dxf || op == "profile2d" {
        floor
    } else {
        base
    };
    if !upper.is_finite() || !lower.is_finite() || !spoil && op != "drill" && lower < min - 1e-9 {
        return Err(if !dxf && bottom > 0. {
            concat!(
                "O limite inferior não pode ficar abaixo da base do modelo STL. ",
                "A margem inferior do bloco não altera o limite de usinagem."
            )
        } else {
            below
        }
        .into());
    }
    let safe = num("safe").unwrap_or(f64::NEG_INFINITY);
    let bottom = ceil(lower);
    if op == "face" {
        if upper < stock - 1e-9 {
            return Err("Faceamento começa no topo do bloco. O limite superior não pode ficar abaixo desse topo.".into());
        }
        if lower > stock + 1e-9 {
            return Err(
                "O limite inferior do faceamento não pode ficar acima do topo do bloco.".into(),
            );
        }
        let top = ceil(upper);
        if safe <= top {
            return Err(
                "Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem."
                    .into(),
            );
        }
        return Ok((
            origin,
            json!({"enabled":true,"top":top,"bottom":bottom,"stockTop":stock,"assumesClearedAbove":false}),
        ));
    }
    let hole = matches!(op, "drill" | "bore" | "thread" | "screwSeat" | "tap");
    let vertical = op == "profile2d" && p["profilePassMode"] == "vertical";
    if hole && upper < stock - 1e-9 {
        return Err("O topo do furo deve ficar no topo do bloco ou acima dele.".into());
    }
    if vertical && upper < stock - 1e-9 {
        return Err(
            "A descida vertical exige o topo do bloco e alcance suficiente até o fundo do corte."
                .into(),
        );
    }
    let top = if hole || vertical {
        ceil(upper)
    } else {
        oz + ((upper - oz) * 1000. + 1e-8).floor() / 1000.
    };
    let stock_top = stock.min(top);
    if top - bottom < 0.001 - 1e-9 {
        return Err("O limite superior deve ficar acima do inferior, com faixa útil de pelo menos 0,001 mm.".into());
    }
    if stock_top - (if spoil { floor } else { bottom }) < 0.001 - 1e-9 {
        return Err("A faixa de usinagem não contém espessura útil do bloco.".into());
    }
    if spoil && stock_top - bottom > num("reach").or(num("flute")).ok_or("Missing reach")? + 1e-9 {
        return Err(
            "A penetração na placa de sacrifício ultrapassa o alcance da ferramenta.".into(),
        );
    }
    if safe <= top {
        return Err("Z seguro deve ficar acima do limite superior de usinagem.".into());
    }
    let mut limits = json!({"enabled":true,"top":top,"bottom":bottom,"stockTop":stock_top,
        "assumesClearedAbove":stock_top<stock-1e-9});
    if spoil {
        limits["spoilboardTop"] = json!(floor);
    }
    Ok((origin, limits))
}
