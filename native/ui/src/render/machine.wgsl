// src/simulation/machine-scene.js, illustrative XYZ with translation-only parts.
struct Part {
    row_x: vec4<f32>,
    row_y: vec4<f32>,
    row_z: vec4<f32>,
    translation: vec4<f32>,
    tint_opacity: vec4<f32>,
}

@group(0) @binding(0) var<uniform> part: Part;

struct Vertex {
    @builtin(position) clip: vec4<f32>,
    @location(0) color: vec3<f32>,
}

@vertex
fn vs_main(@location(0) position: vec3<f32>, @location(1) normal: vec3<f32>,
           @location(2) rgb: vec3<f32>) -> Vertex {
    let p = vec4<f32>(position + part.translation.xyz, 1.);
    let depth = dot(part.row_z, p);
    // Same bottom-up offscreen convention as stock and model.
    let clip = vec4<f32>(dot(part.row_x, p), -dot(part.row_y, p), 0.5 * (depth + 1.), 1.);
    let light = normalize(vec3<f32>(-0.45, -0.7, 1.));
    let value = 0.73 + 0.33 * dot(normal, light);
    let color = select(rgb, part.tint_opacity.xyz, part.tint_opacity.x >= 0.);
    return Vertex(clip, color * value);
}

@fragment
fn fs_main(v: Vertex) -> @location(0) vec4<f32> {
    let opacity = part.tint_opacity.w;
    return vec4<f32>(v.color * opacity, opacity);
}
