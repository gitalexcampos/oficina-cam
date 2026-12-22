// Example for the Oficina CAM CPS bridge. Simulated A about X only.
// Enable indexed / simultaneous in the library to test these capabilities.
// This uses the bridge extensions onFeedMode, onExactStop and isIndexing.
description = "Oficina CAM - Rotary A (demonstration)";
vendor = "Oficina CAM";
extension = "nc";
capabilities = CAPABILITY_MILLING;
var fmt = createFormat({decimals:9});
function coord(key, n) {return n === undefined ? "" : key + fmt.format(n);}
function onOpen() {
 writeWords("G21 G17 G90 G94");
 writeWords("M5");
}
function onSection() {
 if (currentSection.setupChange) writeWords("M0");
 writeWords(currentSection.wcs);
 onExactStop(currentSection.isExactStop());
 writeWords("S" + spindleSpeed, "M3");
}
function onRapid(x,y,z) {
 writeWords("G0",coord("X",x),coord("Y",y),coord("Z",z));
}
function onLinear(x,y,z,f) {
 writeWords("G1",coord("X",x),coord("Y",y),coord("Z",z),coord("F",f));
}
function onExactStop(exact) {writeWords(exact ? "G61" : "G64");}
function onFeedMode(mode) {writeWords(mode === FEED_INVERSE_TIME ? "G93" : "G94");}
function onSynchronize() {writeWords("G4 P0");}
function onLinear5D(x,y,z,a,b,c,f) {
 if (b || c) error("Only axis A");
 if (isIndexing()) {
  writeWords("M5");
  onSynchronize();
 }
 writeWords("G1",coord("X",x),coord("Y",y),coord("Z",z),coord("A",toDeg(a)),coord("F",f));
 if (isIndexing()) {
  onSynchronize();
  writeWords("S" + spindleSpeed,"M3");
 }
}
function onSectionEnd() {writeWords("M5");}
function onClose() {writeWords("M30");}
