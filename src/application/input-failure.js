// Shared by the desktop adapter before negotiation and by the lazy V2 host.
const fields={
 RELEASE_UNAVAILABLE:'planId',RELEASE_FAILED:'jobId',
 REPORT_NOT_FOUND:'reportId',TOOLPATH_MISMATCH:'toolpathIds',SIMULATION_FAILED:'jobId',SIMULATION_LIMIT:'jobId',
 INVALID_SELECTION:'selectionRefs',UNSUPPORTED_GEOMETRY:'modelId',UNSUPPORTED_BASE:'projectId',INVALID_SEQUENCE:'operations',
 PLAN_NOT_FOUND:'planId',VALIDATION_REQUIRED:'planId',APPLICATION_REQUIRED:'planId',CALCULATION_REQUIRED:'planId',
 CALCULATION_FAILED:'jobId',COMMIT_FAILED:'draftId',COMMIT_DECLINED:'draftId',TOOL_MISMATCH:'toolId',PRESET_REQUIRED:'presetId',
 INCOMPLETE_BREAKTHROUGH:'presetId',SUPPORT_REQUIRED:'fixtures',UNREACHABLE_POCKET:'selectionRefs',
 REVISION_CONFLICT:'expectedRevision',REQUEST_EXPIRED:'policyId',POLICY_DENIED:'policyId',INTENT_CONFLICT:'intentId',
 DRAFT_NOT_FOUND:'draftId',UNSUPPORTED_BODY:'bodyId',UNSUPPORTED_TOPOLOGY:'model',RESOURCE_MISMATCH:'resources',
 RESOURCES_REQUIRED:'resources',LOCAL_PROFILE_REQUIRED:'catalogVersion',FIXTURE_INCOMPLETE:'fixtures',MESH_REVIEW_REQUIRED:'model',MODEL_REQUIRED:'modelId',
 APP_BUSY:'jobId',TIME_LIMIT:'jobId',JOB_NOT_FOUND:'jobId',FILE_NOT_APPROVED:'sourceRef',SCALE_MISMATCH:'unit',
 UNSUPPORTED_SETUP:'setup',GEOMETRY_REVIEW_REQUIRED:'model',INVALID_GEOMETRY:'model',STOCK_REQUIRED:'stockSize',
 ORIGIN_REQUIRED:'setup',INVALID_ARGUMENT:'arguments',READ_ONLY:'scope',LIMIT_REACHED:'intentId',MODEL_EXISTS:'mode',
 NEGOTIATION_REQUIRED:'contractVersion',UNSUPPORTED_VERSION:'contractVersion',ANALYSIS_REQUIRED:'modelId'
};
export function inputFailure(error,revision=null,entityId=null){
 const value=error?.code;
 const code=typeof value==='string'&&Object.hasOwn(fields,value)?value:'INVALID_ARGUMENT';
 const retryable=['APP_BUSY','TIME_LIMIT','REVISION_CONFLICT'].includes(code);
 const action=code==='REVISION_CONFLICT'?'Refresh the target revision.':code==='APP_BUSY'?'Wait for the active task.':
  ['POLICY_DENIED','REQUEST_EXPIRED','NEGOTIATION_REQUIRED','UNSUPPORTED_VERSION'].includes(code)?'Negotiate capabilities again.':
  code==='INTENT_CONFLICT'?'Use a new intent for different content.':'Review the indicated field with the local operator.';
 return {code,field:fields[code],entityId,revision,retryable,evidenceRef:null,action};
}
