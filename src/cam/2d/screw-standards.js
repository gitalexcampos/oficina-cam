// mm: ISO 273 medium clearance hole, DIN 74 F countersink diameter,
// Form K counterbore diameter and depth (socket cap, no washer), ISO 7089 washer OD.
// https://www.wuerth.de/web/de/awkg/kompetenz/din_iso_normteile/din-7991-iso-10642-senkkopfschrauben-innensechskant.php
// https://www.norelem.at/medias/Technische-Hinweise-Schrauben-Muttern-DE.pdf?context=bWFzdGVyfHJvb3R8MjAzMTQxfGFwcGxpY2F0aW9uL3BkZnxhR1ExTDJoaFppODVNamc1TURNd05EWTNOakUwTDFSbFkyaHVhWE5qYUdVdFNHbHVkMlZwYzJVdFUyTm9jbUYxWW1WdUxVMTFkSFJsY201ZlJFVXVjR1JtfGQzMGI0N2Y2MmZiMWU3YTVlMGYxZmJkNjEzZDRlYmM5M2Y2NTIzMzljOGI0ZGFhN2ExNjUwM2Q2YjEzYjg4ZDk#page=4
// https://www.jcfasteners.com/wp-content/uploads/ISO-7089-Plain-Washer-B6iD02-SS316.pdf
const screwSeats={
 M3: [3.4,  7,    6,  3.4, 7],
 M4: [4.5,  9.2,  8,  4.6, 9],
 M5: [5.5, 11.5, 10,  5.7,10],
 M6: [6.6, 13.7, 11,  6.8,12],
 M8: [9,   18.3, 15,  9,  16],
 M10:[11,  22.7, 18, 11,  20],
 M12:[13.5,27.2, 20, 13,  24]
};
export const SCREW_SIZES=Object.freeze(Object.keys(screwSeats));

// Return an independent, editable suggestion. The clearance hole must
// already exist. It is not the pilot drill for a tapped hole.
export function screwSeatSuggestion(type,size){
 if(!SCREW_SIZES.includes(size))return null;
 const [pilotDiameter,cone,bore,depth,washer]=screwSeats[size];
 const common={pilotDiameter,seatAngle:90};
 if(type==='countersink'){
  // Exact cone intersection with the hole, not the rounded table depth.
  return {...common,standard:'ISO 10642',seatDiameter:cone,seatDepth:Math.round((cone-pilotDiameter)*500)/1000};
 }
 if(type==='counterbore')return {...common,standard:'ISO 4762',seatDiameter:bore,seatDepth:depth};
 // Shop defaults for cleaning the bearing surface, not ISO requirements.
 if(type==='spotface')return {...common,standard:'ISO 7089',seatDiameter:washer+1,seatDepth:.2};
 return null;
}
