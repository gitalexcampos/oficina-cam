// Appended to stock.wgsl. XYZ textured branch of stock-renderer.js and
// stockSurfaceShader in src/simulation/stock-materials.js (fe9df17).
struct StockMaterial {
    board: vec4<f32>,    // XY origin and extent in mm
    grid: vec4<f32>,     // XY pitch, bottom, encoded height span
    settings: vec4<f32>, // stockMaterialId, preview, unused, unused
}
@group(1) @binding(0) var<uniform> material: StockMaterial;
@group(1) @binding(1) var grain_map: texture_2d<f32>;
@group(1) @binding(2) var grain_sampler: sampler;
@group(1) @binding(3) var surface_map: texture_2d<f32>;
@group(1) @binding(4) var surface_sampler: sampler;

// Material 0 uses fs_main. Walnut (1) is the base case of solid_wood.
const MAT_GRAPHITE = 2.0f;
const MAT_ALUMINUM = 3.0f;
const MAT_OAK = 4.0f;
const MAT_PINE = 5.0f;
const MAT_IPE = 6.0f;
const MAT_PEROBA = 7.0f;
const MAT_MDF = 8.0f;
const MAT_PLYWOOD = 9.0f;
const MAT_STEEL = 10.0f;

// The repeat sampler interpolates YZ. RG holds consecutive X slices.
fn grain_pair(uv: vec2<f32>) -> vec2<f32> {
    return textureSampleLevel(grain_map, grain_sampler, (uv + vec2<f32>(0.5)) / 256.0, 0.0).rg;
}

fn timber_noise(p: vec3<f32>) -> f32 {
    let cell = floor(p);
    let f = fract(p);
    let smooth_f = f * f * (vec3<f32>(3.0) - 2.0 * f);
    let pair = grain_pair(cell.yz + vec2<f32>(43.0, 79.0) * cell.x + smooth_f.yz);
    return mix(pair.x, pair.y, smooth_f.x) - 0.5;
}

fn surface_height(uv: vec2<f32>) -> f32 {
    let rg = textureSampleLevel(surface_map, surface_sampler, uv, 0.0).rg;
    return material.grid.z + dot(rg, vec2<f32>(256.0, 1.0)) * (material.grid.w / 257.0);
}

// A ramp on its own plane casts no contact shadow. Outside the blank
// there is no occluder, even though the height sampler clamps at the edge.
fn stock_horizon(p: vec3<f32>, n: vec3<f32>, offset_mm: vec2<f32>) -> f32 {
    let uv = (p.xy + offset_mm - material.board.xy) / material.board.zw;
    if min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0 { return 0.0; }
    let ray = vec3<f32>(offset_mm, surface_height(uv) - p.z);
    return max(0.0, dot(n, ray) * inverseSqrt(dot(ray, ray)) - 0.065);
}

fn stock_visibility(p: vec3<f32>, n: vec3<f32>, initial_jitter: vec2<f32>) -> f32 {
    if n.z < -0.99 { return 1.0; }
    let preview = material.settings.y > 0.5;
    let step_mm = max(0.24, max(material.grid.x, material.grid.y) * 1.1);
    var jitter = initial_jitter;
    var dir = normalize(vec2<f32>(1.0, 0.64 * jitter.y));
    var occlusion = 0.0;
    for (var k = 0; k < 8; k++) {
        let near_h = stock_horizon(p, n, dir * step_mm);
        let mid_h = stock_horizon(p, n, dir * (step_mm + 1.0 + jitter.x));
        var far_h = 0.0;
        if !preview {
            far_h = stock_horizon(p, n, dir * (step_mm + 4.2 + 3.5 * jitter.x));
        }
        let horizon = max(near_h, max(mid_h * 0.74, far_h * 0.36));
        occlusion += horizon * (1.0 + 0.54 * dot(dir, camera.light_contrast.xy));
        jitter = vec2<f32>(-jitter.y, jitter.x);
        if preview {
            if k == 3 { break; }
            dir = vec2<f32>(-dir.y, dir.x);
        } else {
            dir = vec2<f32>(dir.x - dir.y, dir.x + dir.y) * 0.70710678;
        }
    }
    return clamp(1.0 - occlusion * select(0.135f, 0.25f, preview), 0.23, 1.0);
}

// Sample towards the key light with a widening penumbra.
fn stock_blocker(p: vec3<f32>, jitter: vec2<f32>) -> f32 {
    let light = camera.light_contrast.xyz;
    var occlusion = 0.0;
    var run = max(0.3, 1.1 * max(material.grid.x, material.grid.y)) + 0.4 * jitter.x;
    var dir = normalize(light.xy);
    dir += vec2<f32>(-dir.y, dir.x) * (0.38 * jitter.y);
    let slope = light.z / length(light.xy) * (1.0 + 0.48 * jitter.x);
    for (var k = 0; k < 7; k++) {
        let uv = (p.xy + dir * run - material.board.xy) / material.board.zw;
        if min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0 { break; }
        let dz = surface_height(uv) - p.z;
        let blocker = smoothstep(-0.24, 0.45, (dz - 0.04) / run - slope);
        occlusion = max(occlusion, blocker / (1.0 + 0.14 * run));
        run = run * 1.6 + 0.25;
    }
    return occlusion;
}

fn solid_wood(
    p: vec3<f32>, axis: vec3<f32>, n: vec3<f32>, detail: vec3<f32>,
    half_vector: vec3<f32>, light: vec3<f32>, key: f32, pixel: f32,
) -> vec3<f32> {
    let pine = material.settings.x == MAT_PINE;
    let oak = material.settings.x == MAT_OAK;
    let ipe = material.settings.x == MAT_IPE;
    let peroba = material.settings.x == MAT_PEROBA;
    let fine = 1.0 - smoothstep(0.09, 0.48, pixel);
    let broad = timber_noise(p * vec3<f32>(0.009, 0.025, 0.026));
    let wave = timber_noise(p * vec3<f32>(0.028, 0.079, 0.092) + vec3<f32>(12.5));
    let ripple = timber_noise(p * vec3<f32>(0.064, 0.31, 0.39) + vec3<f32>(5.7));

    // The pith of the bent log is below the bottom of the blank.
    let center = select(select(12.0f, 21.0f, oak), 4.0f, pine);
    var section = p.yz + vec2<f32>(center, 34.0 + 12.0 * sin(0.0037 * p.x))
        + vec2<f32>(4.0, 3.0) * broad + vec2<f32>(0.85, 1.08) * wave + vec2<f32>(0.095 * ripple);
    if ipe || peroba {
        let drift = timber_noise(p * vec3<f32>(0.016, 0.056, 0.084) + vec3<f32>(8.1));
        section.x += select(2.9f, 1.3f, ipe) * drift
            + select(0.28f, 0.16f, ipe) * sin(0.094 * p.x + drift * 5.0);
        section.y += 0.9 * drift;
    }
    let radius = length(section);
    var ring_width = 2.4;
    if pine { ring_width = 3.8; }
    else if oak { ring_width = 2.85; }
    else if ipe { ring_width = 1.75; }
    else if peroba { ring_width = 3.15; }
    let annual = radius / ring_width;
    let spacing = timber_noise(vec3<f32>(0.0, annual * 0.85, 1.3));
    let phase = annual + 0.40 * spacing + 0.08 * wave;
    let rings = 1.0 - smoothstep(0.45, 1.5, pixel);
    let age = fract(phase);
    let band = smoothstep(0.52, 0.95, age) * (1.0 - smoothstep(0.94, 1.0, age));
    let late = band * rings;
    let early = smoothstep(0.0, 0.06, age) * (1.0 - smoothstep(0.08, 0.29, age)) * rings;
    let tint = timber_noise(vec3<f32>(p.x * 0.006, phase * 1.25, 0.72));

    // Fibres continue through every exposed plane, including end grain and floors.
    let q = vec3<f32>(p.x, section);
    let strands = timber_noise(q * vec3<f32>(0.064, 1.35, 1.65));
    let threads = timber_noise(q * vec3<f32>(0.14, 5.2, 5.7));
    let pores = smoothstep(0.21, 0.47, threads) * fine;
    let hair = timber_noise(q * vec3<f32>(0.38, 11.5, 12.0)) * (1.0 - smoothstep(0.045, 0.17, pixel));
    var figure = 0.51 + 0.39 * broad + 0.15 * wave + 0.34 * tint + 0.11 * ripple;
    figure += rings * (0.25 * strands + 0.075 * spacing) + fine * 0.32 * threads + 0.28 * hair;
    var dark: vec3<f32>;
    var pale: vec3<f32>;
    if pine {
        dark = vec3<f32>(0.39, 0.166, 0.049);
        pale = vec3<f32>(0.92, 0.69, 0.39);
        figure += 0.13 - 0.57 * late + 0.08 * early;
    } else if oak {
        dark = vec3<f32>(0.19, 0.078, 0.026);
        pale = vec3<f32>(0.69, 0.404, 0.162);
        let rays = timber_noise(vec3<f32>(p.x * 0.21, atan2(section.x, section.y) * 145.0, radius * 0.34));
        figure += 0.08 - 0.09 * late - 0.17 * early + 0.23 * smoothstep(0.26, 0.46, rays) * fine;
    } else if ipe {
        dark = vec3<f32>(0.045, 0.021, 0.007);
        pale = vec3<f32>(0.235, 0.124, 0.032);
        let streak = timber_noise(q * vec3<f32>(0.032, 2.9, 2.5));
        figure = 0.46 + 0.36 * broad + 0.27 * wave + 0.27 * strands * rings + 0.22 * threads * fine
            - 0.07 * late + 0.21 * smoothstep(0.22, 0.46, streak) * fine + 0.10 * tint;
    } else if peroba {
        dark = vec3<f32>(0.216, 0.05, 0.024);
        pale = vec3<f32>(0.73, 0.307, 0.148);
        let streak = timber_noise(q * vec3<f32>(0.027, 0.72, 0.58));
        figure = 0.44 + 0.37 * broad + 0.26 * wave + 0.24 * tint + 0.13 * strands * rings
            + 0.21 * threads * fine - 0.19 * smoothstep(0.18, 0.43, streak) * rings - 0.09 * late;
    } else {
        dark = vec3<f32>(0.058, 0.021, 0.011);
        pale = vec3<f32>(0.31, 0.142, 0.064);
        figure -= 0.20 * late + 0.06 * early;
    }
    var albedo = mix(dark, pale, clamp(figure, 0.0, 1.0));
    let end_grain = abs(dot(axis, n));
    let pore_weight = select(select(0.26f, 0.33 + 0.26 * early, oak), 0.08f, pine);
    albedo *= 1.0 - 0.16 * end_grain - pores * pore_weight;
    let tangent = axis - n * dot(axis, n);
    let longitudinal = dot(tangent, half_vector);
    let sheen = pow(max(0.0, dot(detail, half_vector)), 16.0)
        * exp(-30.0 * longitudinal * longitudinal);
    let fresnel = pow(1.0 - clamp(dot(n, camera.view_raking.xyz), 0.0, 1.0), 4.0);
    let gloss = (select(0.028f, 0.048f, ipe) + 0.061 * fresnel)
        * (1.0 + 0.45 * strands) * (1.0 - 0.5 * pores);
    return albedo * light + vec3<f32>(gloss * sheen * key);
}

fn mdf_board(p: vec3<f32>, pixel: f32, light: vec3<f32>, highlight: f32) -> vec3<f32> {
    let core = smoothstep(0.03, 0.52, min(p.z, material.grid.w - p.z));
    let flecks = timber_noise(p * vec3<f32>(2.6, 3.2, 3.1));
    let dust = timber_noise(p * vec3<f32>(6.0, 6.9, 6.6) + vec3<f32>(13.2));
    let tone = 0.67 - 0.24 * core + 0.085 * timber_noise(p * 0.33)
        + (0.25 + 0.19 * core) * flecks * (1.0 - smoothstep(0.18, 0.54, pixel))
        + 0.30 * dust * (1.0 - smoothstep(0.07, 0.30, pixel));
    let base = mix(vec3<f32>(0.34, 0.172, 0.075), vec3<f32>(0.69, 0.44, 0.214), clamp(tone, 0.0, 1.0));
    return base * light + vec3<f32>(highlight * (0.018 - 0.012 * core));
}

fn plywood_board(
    board_point: vec3<f32>, board_axis: vec3<f32>, n: vec3<f32>,
    pixel: f32, z_pixel: f32, light: vec3<f32>, highlight: f32,
) -> vec3<f32> {
    var p = board_point;
    var axis = board_axis;
    // Odd number of plies, with the two outer faces along the board.
    let count = 2.0 * floor(material.grid.w / 3.0) + 1.0;
    let pitch = material.grid.w / count;
    let layer_z = clamp(p.z / pitch, 0.0, count - 0.001);
    let layer = floor(layer_z);
    let cross_grain = layer - 2.0 * floor(layer / 2.0);
    if cross_grain > 0.5 {
        p = vec3<f32>(p.y, -p.x, p.z);
        axis = vec3<f32>(-axis.y, axis.x, 0.0);
    }
    // Filter sloping cuts across a pixel. Neither outer skin has a glue line.
    let aa = clamp(z_pixel / pitch * 0.55, 0.01, 0.45);
    let boundary = floor(layer_z + 0.5);
    var glue = 0.0;
    if boundary > 0.0 && boundary < count {
        glue = (1.0 - smoothstep(0.025 - aa, 0.025 + aa, abs(layer_z - boundary)))
            * min(1.0, 0.048 / aa);
    }
    var q = vec3<f32>(p.xy, layer * 7.0);
    let bend = timber_noise(q * vec3<f32>(0.017, 0.05, 1.0));
    q.y += 2.0 * bend + 0.034 * p.x;
    let fibres = timber_noise(q * vec3<f32>(0.071, 1.8, 1.0));
    let grain = timber_noise(q * vec3<f32>(0.025, 0.32, 1.0));
    var tone = 0.78 - 0.28 * cross_grain - 0.145 * abs(dot(axis, n)) + 0.21 * grain + 0.19 * bend
        + 0.23 * fibres * (1.0 - smoothstep(0.20, 0.63, pixel)) - 0.53 * glue;
    tone = mix(tone, 0.55, smoothstep(0.5, 1.3, z_pixel / pitch));
    let base = mix(vec3<f32>(0.22, 0.08, 0.024), vec3<f32>(0.87, 0.62, 0.32), clamp(tone, 0.0, 1.0));
    return base * light + vec3<f32>(0.025 * highlight);
}

// The finish is fixed to the solid. Reflections follow the view and light.
fn satin_metal(
    world: vec3<f32>, p: vec3<f32>, detail: vec3<f32>, pixel: f32, light: vec3<f32>, key: f32,
) -> vec3<f32> {
    let steel = material.settings.x == MAT_STEEL;
    let tint = select(vec3<f32>(0.94, 0.97, 1.0), vec3<f32>(0.74, 0.82, 0.93), steel);
    let finish = timber_noise(p * vec3<f32>(0.48, 5.8, 5.8)) * (1.0 - smoothstep(0.08, 0.42, pixel));
    let micro = timber_noise(p * vec3<f32>(3.9, 4.2, 4.7)) * (1.0 - smoothstep(0.12, 0.53, pixel));
    let board = material.board;
    let center = vec3<f32>(board.xy + 0.5 * board.zw, material.grid.z + 0.5 * material.grid.w);
    let relative = (world - center) / max(board.z, board.w);
    let view = camera.view_raking.xyz;
    let reflected = normalize(reflect(-view, detail) + 0.54 * relative);
    let forward = normalize(camera.light_contrast.xy);
    let side = vec2<f32>(-forward.y, forward.x);
    let stripe = dot(reflected.xy, side) + finish * 0.012;
    let softbox = exp(-select(10.0f, 26.0f, steel) * pow(abs(stripe - 0.18), 2.0));
    let horizon = smoothstep(-0.34, 0.72, reflected.z);
    let rim = pow(1.0 - clamp(dot(detail, view), 0.0, 1.0), 4.0);
    let hot = pow(max(0.0, dot(reflected, camera.light_contrast.xyz)), select(17.0f, 42.0f, steel));
    let studio = 0.06 + 0.145 * horizon + select(0.22f, 0.29f, steel) * softbox;
    var color = tint * (select(0.32f, 0.13f, steel) * light + vec3<f32>(studio * (0.43 + 0.57 * key)));
    color += vec3<f32>(0.54 * hot * key + 0.13 * rim);
    color *= 1.0 + 0.105 * finish + 0.04 * micro;
    let peak = max(color - vec3<f32>(0.54), vec3<f32>(0.0));
    return min(color, vec3<f32>(0.54)) + 0.37 * peak / (peak + vec3<f32>(0.37));
}

@fragment
fn fs_material(v: Vertex) -> @location(0) vec4<f32> {
    let view = camera.view_raking.xyz;
    let raking = camera.view_raking.w;
    let source = camera.light_contrast.xyz;
    let contrast = camera.light_contrast.w;
    let n = normalize(v.normal);
    let board = material.board;
    let local = v.world - vec3<f32>(board.xy + 0.5 * board.zw, material.grid.z);
    let along_y = board.w > board.z + 0.00001;
    let p = select(local, vec3<f32>(local.y, -local.x, local.z), along_y);
    let axis = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), along_y);

    // Evaluate all derivatives before the nonuniform bottom-face discard.
    let pixel = max(length(dpdx(p)), length(dpdy(p)));
    let z_pixel = fwidth(p.z);
    var face = normalize(cross(dpdx(v.world), dpdy(v.world)));
    if n.z < -0.99 && dot(n, view) <= 0.0 { discard; }
    if dot(face, n) < 0.0 { face = -face; }
    let detail = normalize(mix(n, face, 0.35 + 0.2 * raking));
    let half_vector = normalize(source + view);

    // Anchor both complementary samples of the area light to the board.
    let jitter = grain_pair(floor(p.xy * 9.0)) - vec2<f32>(0.5);
    let visibility = stock_visibility(v.world, n, jitter);
    var key = max(0.0, (dot(detail, source) + 0.085) / 1.085);
    if material.settings.y < 0.5 && n.z > -0.99 && key > 0.0 {
        key *= 1.0 - 0.39 * (stock_blocker(v.world, jitter) + stock_blocker(v.world, -jitter));
    }
    let fill = max(0.0, dot(n, normalize(vec3<f32>(-source.xy, 0.5))));
    let sky = 0.21 + 0.10 * n.z - 0.075 * raking;
    let light = vec3<f32>(1.0, 0.985, 0.96) * key * (0.78 + raking * 0.21)
        + vec3<f32>(0.91, 0.96, 1.0) * (sky + 0.18 * fill);
    let highlight = pow(max(0.0, dot(detail, half_vector)), 18.0) * key;
    let id = material.settings.x;
    var color: vec3<f32>;
    if id == MAT_ALUMINUM || id == MAT_STEEL {
        color = satin_metal(v.world, p, detail, pixel, light, key);
    } else if id == MAT_GRAPHITE {
        let flecks = timber_noise(p * 3.2) * (1.0 - smoothstep(0.15, 0.64, pixel));
        color = vec3<f32>(0.096, 0.104, 0.116) * (1.0 + 0.20 * flecks)
            * (light + vec3<f32>(0.055)) + vec3<f32>(0.052 * highlight);
    } else if id == MAT_MDF {
        color = mdf_board(p, pixel, light, highlight);
    } else if id == MAT_PLYWOOD {
        color = plywood_board(p, axis, n, pixel, z_pixel, light, highlight);
    } else {
        color = solid_wood(p, axis, n, detail, half_vector, light, key, pixel);
    }

    let gamma = pow(max(color * visibility, vec3<f32>(0.0)), vec3<f32>(0.454545));
    let adjusted = (gamma - vec3<f32>(0.5)) * (0.8 + 0.7 * contrast) + vec3<f32>(0.5);
    return vec4<f32>(clamp(adjusted, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
