// @ts-check
import {cases} from './f1-drafts-cases.mjs';
import {reference} from './f1-drafts-oracle.mjs';
import {compareProject} from './f1-compare.mjs';

await compareProject('drafts',cases,reference);
