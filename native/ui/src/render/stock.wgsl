// src/simulation/stock-renderer.js:274-301. Material 0, no surface maps.
struct StockView {
    row_x: vec4<f32>,
    row_y: vec4<f32>,
    row_z: vec4<f32>,
    light_contrast: vec4<f32>,
    view_raking: vec4<f32>,
}
@group(0) @binding(0) var<uniform> camera: StockView;

struct Vertex {
    @builtin(position) clip: vec4<f32>,
    @location(0) normal: vec3<f32>,
    @location(1) world: vec3<f32>,
}

@vertex
fn vs_main(@location(0) world: vec3<f32>, @location(1) normal: vec3<f32>) -> Vertex {
    let p = vec4<f32>(world, 1.);
    let z = dot(camera.row_z, p);
    // Same bottom-up offscreen convention as model.wgsl, GL depth to wgpu.
    let clip = vec4<f32>(dot(camera.row_x, p), -dot(camera.row_y, p), 0.5 * (z + 1.), 1.);
    return Vertex(clip, normal, world);
}

@fragment
fn fs_main(v: Vertex) -> @location(0) vec4<f32> {
    let view = camera.view_raking.xyz;
    let raking = camera.view_raking.w;
    let light = camera.light_contrast.xyz;
    let contrast = camera.light_contrast.w;
    let n = normalize(v.normal);
    // Evaluate derivatives before nonuniform discard. Keep wall normals intact.
    var face = normalize(cross(dpdx(v.world), dpdy(v.world)));
    if n.z < -0.99 && dot(n, view) <= 0. { discard; }
    if dot(face, n) < 0. { face = -face; }
    let detail = normalize(mix(n, face, 0.35 + 0.2 * raking));
    let diffuse = max(dot(normalize(mix(n, face, 0.18)), light), 0.);
    let half_vector = normalize(light + view);
    let specular = pow(max(dot(detail, half_vector), 0.), 72. + 56. * raking);
    let fill = max(dot(n, normalize(vec3<f32>(-light.xy, 0.65))), 0.);
    let base = vec3<f32>(0.57, 0.59, 0.61);
    let shade = 0.22 - 0.07 * raking + (0.65 + 0.13 * raking) * diffuse + 0.12 * fill;
    let color = base * shade + vec3<f32>(0.7) * specular;
    let gamma = pow(max(color, vec3<f32>(0.)), vec3<f32>(0.454545));
    let adjusted = (gamma - vec3<f32>(0.5)) * (0.8 + 0.7 * contrast) + vec3<f32>(0.5);
    return vec4<f32>(clamp(adjusted, vec3<f32>(0.), vec3<f32>(1.)), 1.);
}
