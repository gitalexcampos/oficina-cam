import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

// Internal function names shared by the bundled JS adapters and CAM Core.
// This is a build check, not a public API or a check of parameter types.
const expected=[
 'kernel_version','stock_init','stock_add','stock_axis','stock_certifies','stock_clear','stock_disk','stock_nearby','stock_witness',
 'anchors_len','anchors_pop','anchors_push','anchors_reset','check_cut','trial_append','trial_contains','trial_reset','wave_estimate',
 'neighbors_ptr','offsets_ptr','samples_ptr','sweeps_ptr','widths_ptr',
 'geometry_start','geometry_append','geometry_finish','geometry_point','geometry_segment',
 'z_contour_start','z_contour_append','z_contour_plane','z_contour_count',
 'pocket_init','pocket_field','pocket_level','pocket_points','pocket_cover_init','pocket_covered',
 'pocket_paint','pocket_segments','pocket_candidate',
 'conventional_init','conventional_buffer','conventional_selection','conventional_mask','conventional_layer',
 'conventional_fronts','conventional_cut','conventional_probe','conventional_point','conventional_safe',
 'vcarve_input','vcarve_load','vcarve_topology','vcarve_near','vcarve_sample','vcarve_safe',
 'vcarve_begin_map','vcarve_paint','vcarve_spans','vcarve_output',
 'timing_init','timing_push','timing_plan','timing_run','timing_page','timing_profile','timing_round',
 'image_alloc','image_buffer','image_photo_mask','image_photo_depth','image_photo_paths',
 'image_gray','image_balance','image_blur','image_resample','image_stl','image_mesh',
 'nc_init','nc_events','nc_write','nc_output',
 'fixture_init','fixture_tool','fixture_segment','fixture_hits','fixture_clearance','fixture_vertical',
 'reach_init','reach_append','reach_build','reach_prepare','reach_extents','reach_order','reach_resolve',
 'link_init','link_cut','link_plan','link_stats','link_motion','link_duration','link_grid_init',
 'planar_select','planar_wall','planar_alloc','planar_order','planar_build','planar_info','planar_output','planar_inside','planar_query',
 'planar_sample','planar_field','planar_offsets','planar_exposed','planar_validate','planar_split',
 'assembly_alloc','assembly_build','assembly_clear','assembly_conflict','assembly_sweep',
 'assembly_mesh','assembly_bounds','assembly_hit',
 'rest_init','rest_tool','rest_sweep','rest_stats',
 'simulation_init','simulation_sweep',
 'parallel_start','parallel_append','parallel_finish','parallel_query','parallel_row',
 'parallel_grid_init','parallel_grid_append','parallel_grid_cells','parallel_grid_tool','parallel_grid_height','parallel_grid_heights',
 'hybrid_table_ptr','hybrid_turn','hybrid_preserved','nominal_init','nominal_add','nominal_witness',
 'wave_rank_ptr','wave_rank','passage_probes_ptr','stock_sweep_clear','stock_rectangle_clear','stock_link_clear'
];

function checkFunctions(source,names){
 const missing=expected.filter(name=>!names.includes(name));
 const extra=names.filter(name=>!expected.includes(name));
 if(missing.length||extra.length)
  throw Error(`Unexpected CAM Core ABI (${source}): missing [${missing}], unexpected [${extra}]`);
 if(new Set(names).size!==names.length||names.length!==expected.length)
  throw Error(`Duplicate CAM Core ABI function (${source})`);
}

export function verifyCamCoreABI(bytes,src=fileURLToPath(new URL('../../cam-core/src/',import.meta.url))){
 const module=new WebAssembly.Module(bytes);
 if(WebAssembly.Module.imports(module).length)throw Error('Unexpected CAM Core imports');
 const functions=WebAssembly.Module.exports(module).filter(e=>e.kind==='function');
 checkFunctions('Wasm',functions.map(e=>e.name));
 const api=new WebAssembly.Instance(module).exports;
 if(api.kernel_version()!==1||!(api.memory instanceof WebAssembly.Memory))throw Error('Unexpected CAM Core version or memory');

 // Match the crate's explicit, unmangled C exports, including nested modules.
 const rust=[];
 for(const file of readdirSync(src,{recursive:true})){
  if(!file.endsWith('.rs'))continue;
  const text=readFileSync(join(src,file),'utf8');
  const declaration=/^\s*#\[no_mangle\]\s*pub\s+(?:unsafe\s+)?extern\s+"C"\s+fn\s+(\w+)\s*\(/gm;
  for(const match of text.matchAll(declaration))rust.push(match[1]);
 }
 checkFunctions('Rust',rust);
}
