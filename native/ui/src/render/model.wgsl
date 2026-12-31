// Match the WebGL framebuffer origin for subpixel sample coverage. Sample this
// offscreen layer bottom-up when presenting in a top-left-origin viewport.
// Port of src/ui/model-renderer.js, standard material, without the optional tint plugin.
struct Camera {
    row_x: vec4<f32>,
    row_y: vec4<f32>,
    row_z: vec4<f32>,
    light: vec4<f32>,
    view_highlight: vec4<f32>,
}
@group(0) @binding(0) var<uniform> camera: Camera;
struct Vertex {
    @builtin(position) position: vec4<f32>,
    @location(0) normal: vec3<f32>,
    @location(1) selected: f32,
}

@vertex
fn vs_main(@location(0) position: vec3<f32>, @location(1) normal: vec3<f32>,
           @location(2) selected: f32) -> Vertex {
    let p = vec4<f32>(position, 1.);
    // The GL reference supplies clip depth in [-1,1]. wgpu uses [0,1].
    let z = dot(camera.row_z, p);
    let clip = vec4<f32>(dot(camera.row_x, p), -dot(camera.row_y, p), 0.5 * (z + 1.), 1.);
    return Vertex(clip, normal, selected);
}

@fragment
fn fs_main(v: Vertex) -> @location(0) vec4<f32> {
    let view = camera.view_highlight.xyz;
    let light = camera.light.xyz;
    var n = normalize(v.normal);
    if dot(n,view) < 0. { n = -n; }
    let diffuse = max(dot(n, light), 0.);
    let half_dir = normalize(light + view);
    let specular = pow(max(dot(n, half_dir), 0.), 54.);
    let rim = pow(1. - max(dot(n,view), 0.), 3.);
    var color = vec3<f32>(0.57,0.60,0.64)*(0.28+0.68*diffuse)
        + vec3<f32>(0.25)*specular + vec3<f32>(0.045)*rim;
    color = pow(max(color,vec3<f32>(0.)),vec3<f32>(0.454545));
    if v.selected > 4.5 {
        color = mix(color,vec3<f32>(0.10,0.57,0.99),0.72);
    } else if v.selected > 1.5 {
        var reach = vec3<f32>(0.902,0.725,0.298);
        if v.selected < 2.5 { reach = vec3<f32>(0.369,0.788,0.608); }
        else if v.selected < 3.5 { reach = vec3<f32>(0.937,0.361,0.361); }
        color = reach * (0.60 + 0.40*diffuse);
    } else {
        color = mix(color,vec3<f32>(0.90,0.59,0.87),0.45*max(v.selected,camera.view_highlight.w));
    }
    return vec4<f32>(color, 1.);
}
