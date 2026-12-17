import {parse} from 'parse5';
import {cachedDocumentModel} from './document-model.js';

// Per-findings lazy reader. Call only after each diagnostic's original size guard.
// No global strong references; retain independent traversal and declaration limits.
export function declarationRoot(artifacts){
  let root;
  return ()=>root??=(cachedDocumentModel(artifacts)?.root??parse(artifacts.MainDocumentContent));
}
