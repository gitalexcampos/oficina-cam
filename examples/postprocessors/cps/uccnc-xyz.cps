// Oficina CAM training post. Metric XYZ. Check the machine configuration
// and run an air test before using a new post. No tool length compensation.
description = "UCCNC XYZ - Oficina CAM example";
vendor = "Oficina CAM";
extension = "nc";
capabilities = CAPABILITY_MILLING;
properties = {
 sequenceNumbers: {title:"Line numbers", type:"boolean", value:false, scope:"post"},
 sequenceStep: {title:"Line number increment", type:"integer", value:10, scope:"post"},
 change: {title:"Tool change (match library policy)", type:"enum", value:"single", scope:"post",
  values:[{id:"single",title:"One tool"},{id:"manual",title:"Manual stop"},{id:"automatic",title:"M6"}]}
};
var n = 10;
var decimal = createFormat({decimals:9});
function block() {
 if (getProperty("sequenceNumbers")) {
  writeWords2("N" + n, arguments);
  n += getProperty("sequenceStep");
 } else {
  writeWords(arguments);
 }
}
function word(letter, value) {
 return value === undefined ? "" : letter + decimal.format(value);
}
function onOpen() {
 if (getProperty("sequenceStep") < 1) error("Invalid line increment");
 block("G21 G90 G17 G94");
 block("M5");
}
function onSection() {
 if (currentSection.setupChange) block("M0");
 if (isToolChangeNeeded() && getProperty("change") != "single") {
  block("T" + tool.number, getProperty("change") == "manual" ? "M0" : "M6");
 }
 block(currentSection.wcs);
 block(currentSection.isExactStop() ? "G61" : "G64");
 block("S" + spindleSpeed, "M3");
}
function onRapid(x, y, z) {
 block("G0", word("X", x), word("Y", y), word("Z", z));
}
function onLinear(x, y, z, feed) {
 block("G1", word("X", x), word("Y", y), word("Z", z), word("F", feed));
}
function onCircular(clockwise, cx, cy, cz, x, y, z, feed) {
 var start = getCurrentPosition();
 block(clockwise ? "G2" : "G3", word("X", x), word("Y", y), word("Z", z),
       word("I", cx - start.x), word("J", cy - start.y), word("F", feed));
}
// Set the library dwell unit to ms when using dwell with this example.
function onDwell(seconds) { block("G4", word("P", seconds * 1000)); }
function onExactStop(exact) { block(exact ? "G61" : "G64"); }
function onSectionEnd() { block("M5"); }
function onClose() { block("M30"); }
