//! Restricted parameter check for the already resolved F0 editor request.
//! Host preconditions: verified mesh + dimensions, trusted setup/fixture facts,
//! channel authorization, resolved defaults and ALL own parameter fields.
//! This is not a machine, holder, collision, trajectory or NC clearance check.
//! src/application/operation-resolution.js:43–56 and src/cam/engine.js:146–271.

use super::face::{resolve_face_passes, Axis, ExtraPasses, FlatStockFace, Pattern};
use std::collections::BTreeMap;

#[derive(Clone, Copy, Debug)]
pub enum FaceValue<'a> {
    Number(f64),
    Text(&'a str),
    Bool(bool),
    EmptyList,
}

#[derive(Debug)]
pub struct FaceRequest<'a> {
    pub mode: &'a str,
    /// True only for one plain XYZ triangle mesh, without DXF/assembly/CAD selections.
    pub single_mesh: bool,
    pub fixture_count: usize,
    pub size: [f64; 3],
    /// Never filter out extra keys or coerce values when adapting a request.
    pub parameters: &'a [(&'a str, FaceValue<'a>)],
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FaceValidationError {
    /// Outside the qualified schema. Do not continue or substitute defaults.
    Unsupported,
    /// First error in the supported JS validation sequence.
    Rejected(&'static str),
}
use FaceValidationError::{Rejected, Unsupported};

/// Returns input for the isolated numerical sweep only. Sweep limits and all
/// downstream checks remain mandatory. No access to a machine or project.
pub fn validate_resolved_face(
    request: &FaceRequest<'_>,
) -> Result<FlatStockFace, FaceValidationError> {
    let [w, d, height] = request.size;
    if request.mode != "xyz"
        || !request.single_mesh
        || request.fixture_count != 0
        || !request.size.iter().all(|n| n.is_finite() && *n > 0.0)
        || request.parameters.len() != 48
    {
        return Err(Unsupported);
    }
    let fields: BTreeMap<_, _> = request.parameters.iter().copied().collect();
    if fields.len() != request.parameters.len() {
        return Err(Unsupported);
    }
    let number = |key: &str| match fields.get(key) {
        Some(FaceValue::Number(v)) => Ok(*v),
        _ => Err(Unsupported),
    };
    let text = |key: &str| match fields.get(key) {
        Some(FaceValue::Text(v)) => Ok(*v),
        _ => Err(Unsupported),
    };
    // The 48 keys are mandatory in this captured shape. Unknown keys cannot
    // replace known ones. Inactive fields are typed but have no numeric rule
    // in validate() for a flat cutter. They must not become safety evidence.
    if text("operation")? != "face"
        || text("areaMode")? != "stock"
        || text("tool")? != "flat"
        || !matches!(fields.get("areaFaces"), Some(FaceValue::EmptyList))
        || text("faceZRef")? != "stock-top"
        || number("faceZ")? != 0.0
        || number("allowance")? != 0.0
        || text("faceSelectionMode")? != "curved"
    {
        return Err(Unsupported);
    }
    let _ = text("libraryToolId")?;
    for key in ["faceAngle", "taperAngle", "shankDiameter"] {
        let _ = number(key)?;
    }
    let flutes = number("flutes")?;
    let control = text("pathControl")?;
    let mesh = text("meshMode")?;
    let tolerance = number("meshTolerance")?;
    let reach = number("reach")?;
    let flute = number("flute")?;
    let diameter = number("diameter")?;
    let step = number("step")?;
    let safe = number("safe")?;
    let resolution = number("resolution")?;
    let feed = number("feed")?;
    let plunge = number("plunge")?;
    let rpm = number("rpm")?;
    let mx = number("marginX")?;
    let my = number("marginY")?;
    let base_margin = number("bottomMargin")?;
    let top = number("top")?;
    let origin = text("originRef")?;
    let point = number("originPoint")?;
    let axis = text("originAxis")?;
    let x = number("originX")?;
    let y = number("originY")?;
    let z = number("originZValue")?;
    let z_ref = text("originZ")?;
    let upper = text("limitTopRef")?;
    let lower = text("limitBottomRef")?;
    let upper_offset = number("limitTopOffset")?;
    let lower_offset = number("limitBottomOffset")?;
    let extra_count = number("faceExtraPasses")?;
    let depth = number("depth")?;
    let face_margin = [number("faceMarginX")?, number("faceMarginY")?];
    let direction = text("direction")?;
    let extension = number("faceExtension")?;
    let pattern = text("facePattern")?;
    let multi = fields.get("faceMultiPass").ok_or(Unsupported)?;

    // operation-resolution.js:48 precedes validate() on the editor route.
    if !(0.0..=10000.0).contains(&extension) || !matches!(pattern, "zigzag" | "oneway") {
        return Err(Rejected("Confira a extensão e o padrão do faceamento."));
    }
    // engine.js:217, adaptive-geometry.js:7 and cutter.js:13.
    if !(1.0..=12.0).contains(&flutes) || flutes.fract() != 0.0 {
        return Err(Rejected("Número de cortes: inteiro de 1 a 12."));
    }
    if !matches!(control, "continuous" | "exact") {
        return Err(Rejected("Modo de movimento Mach3 inválido."));
    }
    if !matches!(mesh, "adaptive" | "fixed") {
        return Err(Rejected("Modo de resolução geométrica inválido."));
    }
    if mesh == "adaptive" && !(0.005..=5.0).contains(&tolerance) {
        return Err(Rejected(
            "Tolerância adaptativa: use um valor entre 0,005 e 5 mm.",
        ));
    }
    if !(reach > 0.0 && reach <= 2000.0) {
        return Err(Rejected("Comprimento livre: informe a distância real da ponta até a fixação, maior que zero e até 2000 mm."));
    }
    if reach + 1e-9 < flute {
        return Err(Rejected(
            "O Comprimento livre não pode ser menor que o Corte útil da fresa.",
        ));
    }
    if ![diameter, step, resolution, feed, plunge, rpm, safe, flute]
        .iter()
        .all(|v| *v > 0.0 && *v <= 1000000.0)
    {
        return Err(Rejected(
            "Parâmetros devem ser números positivos até 1000000.",
        ));
    }
    if ![mx, my, base_margin, top]
        .iter()
        .all(|v| (0.0..=10000.0).contains(v))
    {
        return Err(Rejected(
            "Margem, topo e sobremetal devem estar entre 0 e 10000 mm.",
        ));
    }
    if step > diameter * 0.8 {
        return Err(Rejected("Passo lateral máximo: 80% do diâmetro."));
    }

    // resolveOrigin, including inactive custom controls and the axis sign.
    if !matches!(origin, "stock" | "model" | "custom")
        || !(0.0..=8.0).contains(&point)
        || point.fract() != 0.0
        || !matches!(
            z_ref,
            "model-top" | "stock-top" | "bottom" | "stock-bottom" | "custom"
        )
    {
        return Err(Rejected("Seleção do ponto zero inválida."));
    }
    let (ox, oy) = if origin == "custom" {
        (x, y)
    } else {
        let (a, b) = if origin == "stock" {
            (mx, my)
        } else {
            (0.0, 0.0)
        };
        (
            -a + (w + 2.0 * a) * (point % 3.0) / 2.0,
            -b + (d + 2.0 * b) * (point / 3.0).floor() / 2.0,
        )
    };
    let oz = match z_ref {
        "model-top" => 0.0,
        "stock-top" => top,
        "bottom" => -height,
        "stock-bottom" => -height - base_margin,
        _ => z,
    };
    if ![ox, oy, oz].iter().all(|v| v.abs() <= 100000.0) {
        return Err(Rejected(
            "Coordenadas do zero devem ser finitas e estar entre -100000 e 100000 mm.",
        ));
    }
    let origin_axis_x = match axis {
        "x+" | "x-" => Axis::X,
        "y+" | "y-" => Axis::Y,
        _ => return Err(Rejected("Orientação dos eixos do zero inválida.")),
    };

    // resolveMachiningLimits, always enabled in this explicit schema.
    if lower == "spoilboard" {
        return Err(Rejected(
            "A penetração na placa de sacrifício só está disponível no Contorno 2D em 3 eixos.",
        ));
    }
    let reference = |name: &str, offset: f64| {
        let error = Rejected("Referências e deslocamentos dos limites de usinagem inválidos.");
        if !offset.is_finite() || offset.abs() > 100000.0 {
            return Err(error);
        }
        let base = match name {
            "stock-top" => top,
            "model-top" => 0.0,
            "model-bottom" => -height,
            "custom" => oz,
            _ => return Err(error),
        };
        Ok(base + offset)
    };
    let upper_z = reference(upper, upper_offset)?;
    let lower_z = reference(lower, lower_offset)?;
    if !upper_z.is_finite() || !lower_z.is_finite() || lower_z < -height - 1e-9 {
        return Err(Rejected(if base_margin > 0.0 {
            "O limite inferior não pode ficar abaixo da base do modelo STL. A margem inferior do bloco não altera o limite de usinagem."
        } else {
            "O limite inferior não pode ficar abaixo da base do bloco."
        }));
    }
    if upper_z < top - 1e-9 {
        return Err(Rejected("Faceamento começa no topo do bloco. O limite superior não pode ficar abaixo desse topo."));
    }
    if lower_z > top + 1e-9 {
        return Err(Rejected(
            "O limite inferior do faceamento não pode ficar acima do topo do bloco.",
        ));
    }
    let round_up = |v: f64| oz + ((v - oz) * 1000.0 - 1e-8).ceil() / 1000.0;
    if safe <= round_up(upper_z) {
        return Err(Rejected(
            "Z seguro deve ficar acima do topo do bloco e do limite superior de usinagem.",
        ));
    }

    let FaceValue::Bool(multi) = multi else {
        return Err(Rejected(
            "A opção de múltiplas passagens do faceamento deve ser marcada ou desmarcada.",
        ));
    };
    let input = FlatStockFace {
        size_xy: [w, d],
        stock_margin: [mx, my],
        face_margin,
        top,
        origin_z: oz,
        bottom_limit: round_up(lower_z),
        safe,
        extra: multi.then_some(ExtraPasses {
            count: extra_count,
            depth,
            flute,
        }),
        // resolveFacePasses ignores the axis. Reject an invalid direction only
        // after the passes and final clearance tests, as in engine.js:223.
        direction: if direction == "y" { Axis::Y } else { Axis::X },
        origin_axis_x,
        diameter,
        step,
        extension,
        pattern: if pattern == "zigzag" {
            Pattern::Zigzag
        } else {
            Pattern::Oneway
        },
    };
    resolve_face_passes(&input).map_err(Rejected)?;
    if safe <= top.max(0.002) {
        return Err(Rejected(
            "Z seguro deve ficar acima do bloco e do sobremetal.",
        ));
    }
    if !matches!(direction, "x" | "y") {
        return Err(Rejected("Operação inválida."));
    }
    Ok(input)
}
