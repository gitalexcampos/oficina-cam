// Match the WebGL framebuffer origin for subpixel sample coverage. Sample this
// offscreen layer bottom-up when presenting in a top-left-origin viewport.
// XYZ branch of src/ui/path-renderer.js. Inputs already include the camera
// projection and premultiplied pass color. No cylindrical clipping in this slice.
struct PathUniforms {
    row_x: vec4<f32>,
    row_y: vec4<f32>,
    clip_scale: vec2<f32>,
    width: f32,
    padding: f32,
    color: vec4<f32>,
}

@group(0) @binding(0) var<uniform> params: PathUniforms;

fn project_point(coord: vec3<f32>) -> vec2<f32> {
    let p = vec4<f32>(coord, 1.0);
    return vec2<f32>(dot(params.row_x, p), dot(params.row_y, p));
}

@vertex
fn vs_path(
    @location(0) corner: vec2<f32>,
    @location(1) start_point: vec3<f32>,
    @location(2) end_point: vec3<f32>,
) -> @builtin(position) vec4<f32> {
    let a = project_point(start_point);
    let b = project_point(end_point);
    let delta = b - a;
    let span = length(delta);
    var tangent = vec2<f32>(1.0, 0.0);
    if span > 1e-8 {
        tangent = delta / span;
    }
    let perpendicular = vec2<f32>(-tangent.y, tangent.x);
    let local_y = corner.y * params.width * 0.5;
    let p = mix(a, b, corner.x) + perpendicular * local_y;
    let clip_xy = p * params.clip_scale + vec2<f32>(-1.0, 1.0);
    return vec4<f32>(clip_xy.x, -clip_xy.y, 0.0, 1.0);
}

@fragment
fn fs_path() -> @location(0) vec4<f32> {
    return params.color;
}
