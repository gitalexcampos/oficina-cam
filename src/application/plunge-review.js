import {isFlatDrill,validateFlatDrillIntent} from '../cam/2d/drilling.js';
import {isVerticalProfile,validateVerticalProfileIntent} from '../cam/2d/profile-2d.js';

// The host chooses the worker permission from the operation. A recipe or a
// saved parameter can never select the permission or stand in for a review.
const drill=Object.freeze({
 key:'flatDrillAuthorized',label:'Furação',validate:p=>validateFlatDrillIntent(p),
 question:'Furação com fresa de topo plana. Confirma que cada fresa física corta no centro, permite mergulho vertical e suporta o avanço axial indicado?',
 error:'A furação com fresa de topo plana exige confirmação manual da ferramenta e do avanço axial.'
});
const profile=Object.freeze({
 key:'verticalProfileAuthorized',label:'Contorno 2D',validate:p=>validateVerticalProfileIntent(p),
 question:'Descida vertical no Contorno 2D. Confirma que cada fresa física listada corta no centro, permite mergulho vertical e suporta o avanço axial indicado, e que a peça e o miolo ficarão presos até o fim do corte?',
 error:'A descida vertical no Contorno 2D exige confirmação manual da ferramenta, do avanço axial e da fixação da peça e do miolo.'
});

export function plungeReview(p){
 if(!p)return null;
 return isFlatDrill(p)?drill:isVerticalProfile(p)?profile:null;
}
// A single prompt covers all affected tools. In a mixed batch the profile
// question also requires the operator to keep both pieces secured.
export function batchPlungeReview(rows){
 return rows.some(({p})=>isVerticalProfile(p))?profile:drill;
}
