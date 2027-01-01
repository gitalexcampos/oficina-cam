use super::*;

#[test]
fn dimensions_follow_the_frozen_size_lists() {
    let js = r#"
        import {threadStandards} from './src/cam/2d/thread-standards.js';
        import {SCREW_SIZES,screwSeatSuggestion} from './src/cam/2d/screw-standards.js';
        import {cases} from './tests/parity/f5/holes.mjs';
        const source=cases();
        const pick=id=>source.find(r=>r.id==='holes-'+id).input;
        const seats=['spotface','counterbore','countersink'].map(type=>{
          const sizes=SCREW_SIZES.map(key=>{
            const {standard,...fields}=screwSeatSuggestion(type,key);
            if(type==='countersink'){
              fields.seatDepth=(fields.seatDiameter-fields.pilotDiameter)/2/Math.tan(fields.seatAngle*Math.PI/360);
            }
            return {key,fields};
          });
          return {sizes,request:pick('seat-'+type+'-M6')};
        });
        process.stdout.write(JSON.stringify({threadStandards,thread:pick('thread-iso-M6x1'),seats}));
    "#;
    let out = Command::new("node")
        .current_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/../.."))
        .args(["--input-type=module", "-e", js])
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "{}",
        String::from_utf8_lossy(&out.stderr)
    );
    let source: Value = serde_json::from_slice(&out.stdout).unwrap();
    let mut count = 0;
    for (name, rows) in source["threadStandards"].as_object().unwrap() {
        let mut e = open(&source["thread"]).unwrap();
        if name == "iso" {
            e.select_cycle_option("threadStandard", "fine").unwrap();
        }
        e.select_cycle_option("threadStandard", name).unwrap();
        let rows = rows.as_array().unwrap();
        let keys: Vec<_> = rows.iter().map(|r| r["key"].as_str().unwrap()).collect();
        assert_eq!(e.cycle_options("threadSize"), keys);
        if name == "custom" {
            continue;
        }
        let first = keys
            .iter()
            .find(|k| k.starts_with("1/4-"))
            .copied()
            .unwrap_or(keys[0]);
        assert_eq!(e.setting("threadSize"), Some(first));
        for item in rows {
            let key = item["key"].as_str().unwrap();
            e.select_cycle_option("threadSize", key).unwrap();
            assert_eq!(
                e.field("threadDiameter"),
                item["diameter"].as_f64(),
                "{key}"
            );
            assert_eq!(e.field("threadPitch"), item["pitch"].as_f64(), "{key}");
            assert_eq!(e.field("pilotDiameter"), item["pilot"].as_f64(), "{key}");
            e.select_cycle_option("threadSide", "external").unwrap();
            assert_eq!(e.field("pilotDiameter"), item["diameter"].as_f64(), "{key}");
            e.select_cycle_option("threadSide", "internal").unwrap();
            assert_eq!(e.pilot_confirmation().unwrap().1, false);
            assert!(e.edit_cycle("threadPitch", Some(0.01)).is_err());
            count += 1;
        }
    }
    assert_eq!(count, 65);
    let mut seats = 0;
    for group in source["seats"].as_array().unwrap() {
        let mut e = open(&group["request"]).unwrap();
        for item in group["sizes"].as_array().unwrap() {
            let key = item["key"].as_str().unwrap();
            e.select_cycle_option("seatSize", key).unwrap();
            for (field, value) in item["fields"].as_object().unwrap() {
                assert_eq!(e.field(field), value.as_f64(), "{key}.{field}");
            }
            assert!(!e.pilot_confirmation().unwrap().1);
            seats += 1;
        }
        let current = e.parameters().unwrap().clone();
        assert!(e.select_cycle_option("seatSize", "unknown").is_err());
        assert!(e.select_cycle_option("tool", "flat").is_err());
        assert!(e.select_cycle_option("seatType", "countersink").is_err());
        assert_eq!(e.parameters(), Some(&current));
    }
    assert_eq!(seats, 21);
}
