//! The certificate beside two judges that share nothing with it: the surface
//! oracle of the reference and the second exact proof of the stock, in
//! tests/parity/f5/rough-stock.mjs. Both run over the twelve requests.
use super::super::tests::{each, script, twelve, Item};
use super::super::{raster, witness, WORK};
use super::stock::Stock;
use super::*;
use serde_json::{json, Value};

fn free() -> Work<'static> {
    Work::new(WORK, &|| false)
}

/// Each face of a wall beside a move of 4 mm, at 252 places around the limit
/// of the contact. Nothing is accepted past the oracle, nor refused before it.
#[test]
fn a_tangent_wall_is_judged_as_in_the_reference() {
    let body = r#"
        const {createSurfaceOracle}=await import('./src/cam/3d/surface-resolution.js');
        const {cutterProfile}=await import('./src/tools/cutter.js');
        return twelve().filter(({id})=>id.includes('x+')).flatMap(({id,input:{model,p}})=>{
            const reach=cutterProfile(p).radius;
            const gaps=[-1e-3,-1e-6,-1e-9,0,1e-9,1e-6,1e-3];
            const heights=[-2,-.5,-.104,-.103,0,.05,.1,.103,.104,.105,.5,2];
            return gaps.flatMap(gap=>heights.map(h=>{
                const wall=5+reach+gap;
                const z=Math.round((h-1)*1000)/1000;
                const triangles=[[wall,1,-1,wall,7,-1,wall,1,-3],[wall,7,-1,wall,7,-3,wall,1,-3]];
                const oracle=createSurfaceOracle({...model,triangles},p);
                return {id,triangles,z,violation:oracle.violation([5,2,z],[5,6,z])};
            }));
        });
    "#;
    let rows = script(body, &json!(null));
    let (mut accepted, mut refused) = (0, 0);
    for row in rows.as_array().unwrap() {
        let case = twelve().iter().find(|c| row["id"] == c.id).unwrap();
        let mut input = case.input.clone();
        input["model"]["triangles"] = row["triangles"].clone();
        let mut q = Item::bare(&input).request().unwrap();
        q.origin = [0.; 3];
        q.axes = [[1., 0., 0.], [0., 1., 0.], [0., 0., 1.]];
        let z = row["z"].as_f64().unwrap();
        let ends = [[5., 2., z], [5., 6., z]];
        let profile = raster::profile(&input["p"]);
        let paths = vec![ends.to_vec()];
        let found = witness::collect(&q, profile, &paths, &[[7.; 2]], &free()).unwrap();
        let cutter = Cutter::new(&q).unwrap();
        let guard = exact(q.allowance).unwrap() + RESERVE * ONE;
        let hull = ends.map(|p| scaled(p.map(|v| grid(v).unwrap())));
        assert_eq!(found.cut.len(), 2);
        let clear = q.faces.iter().zip(&found.cut).all(|(face, &n)| {
            let face = face.map(|p| p.map(|v| exact(v).unwrap()));
            apart(&cutter, &face, &hull, guard, n).unwrap()
        });
        let violation = row["violation"].as_f64().unwrap();
        if clear {
            accepted += 1;
            assert!(violation <= 2e-7, "{row}");
        } else {
            refused += 1;
            assert!(violation >= -2e-7, "{row}");
        }
    }
    assert_eq!((accepted, refused), (202, 50));
}

/// The stock under the rapids of each row, by rough_stock.rs alone.
fn clear(item: &Item) -> Vec<bool> {
    let (q, work) = (item.request().unwrap(), free());
    let nominal = Nominal::new(&q).unwrap();
    let place = |row: &Vec<Point>| -> Vec<Grid> {
        row.iter().map(|&p| nominal.program(p).unwrap()).collect()
    };
    let rows: Vec<_> = item.rows.iter().map(place).collect();
    let raw: Vec<&[Point]> = item.rows.iter().map(Vec::as_slice).collect();
    let stock = Stock::new(&q, &nominal.cutter, &rows, nominal.origin).unwrap();
    (0..rows.len())
        .map(|i| {
            let first = rows[i][0];
            let last = if i > 0 {
                *rows[i - 1].last().unwrap()
            } else {
                first
            };
            let at = effective(&q, &raw, &item.links, i).map(|z| nominal.height(z).unwrap());
            nominal.clear(&stock, i, [last, first], at, &work).unwrap()
        })
        .collect()
}

/// Every rapid of the twelve, then lower and higher ones, and the same ones
/// over cuts which leave more stock. Nothing is free here and not there, and
/// each refusal has its place in the blank or the name of a reserve.
#[test]
fn the_stock_has_a_second_exact_proof() {
    let counts = std::sync::Mutex::new([0_usize; 3]);
    each(|case| {
        let item = Item::new(&case.input);
        let data = crate::machining::surface::calculate(&case.input, &|| false).unwrap();
        let least = |rows: &Paths, i: usize| {
            let start = rows[i][0][2];
            let end = rows[i.max(1) - 1].last().unwrap()[2];
            [start, end.max(start)]
        };
        let mut items = vec![item.clone()];
        for by in [0.01, -0.001, -0.002, -0.01, -0.1, -0.3, -9.] {
            let mut other = item.clone();
            for (i, pair) in other.links.iter_mut().enumerate().skip(1) {
                let low = least(&item.rows, i);
                *pair = [0, 1].map(|k| (pair[k] + by).max(low[k]));
                pair[1] = pair[1].max(pair[0]);
            }
            items.push(other);
        }
        // One cut in four stays 0.4 mm higher, and the heights do not know it.
        let mut higher = item.clone();
        for row in higher.rows.iter_mut().skip(1).step_by(4) {
            row.iter_mut().for_each(|q| q[2] += 0.4);
        }
        for i in 1..higher.rows.len() {
            let low = least(&higher.rows, i);
            let pair = higher.links[i];
            higher.links[i] = [0, 1].map(|k| pair[k].max(low[k]));
        }
        items.push(higher);
        let result = |item: &Item| {
            let side = |k: usize| item.links.iter().map(|v| v[k]).collect::<Value>();
            json!({"paths": item.rows, "pathEntryHeights": side(0),
                "pathRetractHeights": side(1), "origin": data["origin"],
                "limits": data["limits"], "modelSize": data["modelSize"]})
        };
        let sent: Vec<_> = items.iter().map(result).collect();
        let body = r#"
            const {rapids}=await import('./tests/parity/f5/rough-stock.mjs');
            return data.results.map(result=>rapids({result,p:data.p}));
        "#;
        let found = script(body, &json!({"p": case.input["p"], "results": sent}));
        for (k, item) in items.iter().enumerate() {
            let first = clear(item);
            assert!(k > 1 || first.iter().all(|v| *v), "{} {k}", case.id);
            let mut counts = counts.lock().unwrap();
            for (i, (free, second)) in first.iter().zip(texts(&found[k])).enumerate() {
                let class = match (*free, second) {
                    (true, "free") => 0,
                    // One place of the blank, proven nearer than 0.5 mm.
                    (false, "cut") => 1,
                    // The reserves and the squares of rough_stock.rs ask for
                    // more, where the cutter only touches its own circle.
                    (false, "free") => 2,
                    other => panic!("{} {k} {i} {other:?}", case.id),
                };
                counts[class] += 1;
            }
        }
    });
    assert_eq!(counts.into_inner().unwrap(), [5096, 2854, 42]);
}

fn texts(found: &Value) -> Vec<&str> {
    let rows = found.as_array().unwrap();
    rows.iter().map(|v| v.as_str().unwrap()).collect()
}

/// The second proof at its own borders. Rows 0.5 mm apart leave a pocket, where
/// rough_stock.rs refuses the exact 0.5 mm for its reserve of 2 nm. A blank
/// which ends at the edge of the cut is free, and one 1 nm wider is not.
#[test]
fn the_second_proof_decides_its_borders() {
    let body = r#"
        const {rapids}=await import('./tests/parity/f5/rough-stock.mjs');
        const origin={position:[0,0,0]};
        const tool={diameter:2,tool:'flat',flute:10,top:0,safe:3,feed:1000,plunge:300};
        const run=(paths,heights,size,margins)=>{
            const [pathEntryHeights,pathRetractHeights]=heights;
            const limits={top:0,bottom:-size[2]};
            const result={paths,pathEntryHeights,pathRetractHeights,origin,limits,modelSize:size};
            return rapids({result,p:{...tool,...margins}}).at(-1);
        };
        const rows=Array.from({length:19},(_,i)=>[[0,i/2,-2],[9,i/2,-2]]);
        const pocket=h=>{
            const paths=[...rows,[[2.5,3,-2],[3,3,-2]],[[6,4.5,-2],[6.5,4.5,-2]]];
            const heights=paths.map((_,i)=>i===20?h:3);
            return run(paths,[heights,heights],[9,9,3],{marginX:0,marginY:0});
        };
        const edge=width=>{
            const paths=[[[1.003,0,-1],[1.003,.2,-1]],[[1.5,.1,-1],[1.5,.15,-1]]];
            return run(paths,[[3,-.1],[3,.5]],[width,.2,2],{marginX:.005,marginY:0});
        };
        const whole=h=>run([[[1,1,0],[2,1,0]],[[1,2,0],[2,2,0]]],[[3,h],[3,h]],[3,3,1],{marginX:0,marginY:0});
        return [
            [-1.499,-1.5,-1.501].map(pocket),
            [1.997999,1.998,1.998001].map(edge),
            [.501,.5,.499].map(whole),
        ];
    "#;
    let found = script(body, &json!(null));
    for rows in found.as_array().unwrap() {
        assert_eq!(texts(rows), ["free", "free", "cut"], "{found}");
    }
}
