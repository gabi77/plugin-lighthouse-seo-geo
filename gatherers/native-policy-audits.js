// Basic consumes native artifacts only; Advanced retains anonymous collection.
import Robots from './robots-audit.js';
import Google from './google-access-audit.js';
import RobotsFile from './robots-file-audit.js';
import {inspectRobots,FILE_LIMITS} from 'lighthouse-seo-geo-core/site-files.js';

export function nativeRobots(pageUrl,artifact){
  const url=new URL('/robots.txt',pageUrl).href;
  const {status,content,errorMessage}=artifact||{};
  const base={url,status,source:'lighthouse-native'};
  if(errorMessage)return {...base,state:'unknown',reason:'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  if(status===404||status===410)return {...base,state:'absent'};
  if(status!==200||typeof content!=='string')return {...base,state:'unknown',reason:status?'HTTP_'+status:'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  if(Buffer.byteLength(content)>512000)return {...base,state:'unknown',reason:'TOOL_SIZE_LIMIT'};
  if(/^\s*<(?:!doctype|html|head|body|script)\b/i.test(content))return {...base,state:'unknown',reason:'HTML_OR_CHALLENGE'};
  const meaningful=content.split(/\r?\n/).map(x=>x.replace(/#.*/,'').trim()).filter(Boolean);
  if(meaningful.length&&!meaningful.some(x=>/^(user-agent|sitemap|license)\s*:/i.test(x)))return {...base,state:'unknown',reason:'NETWORK_DECODE_OR_DECOMPRESSION_ERROR'};
  return {...base,state:'ok',body:content};
}
function nativeCollection(a){
  const url=a.URL.finalDisplayedUrl,robots=nativeRobots(url,a.RobotsTxt);
  return {...a,SeoGeoPage:{robots,rendered:{url},files:{robots:robots.state==='ok'?inspectRobots(robots.body,{maxDeclarations:FILE_LIMITS.robotsDeclarations}):{issues:[],declarations:[],declarationCount:0}}}};
}
const adapt=(Base,extra=[])=>class extends Base {
  static get meta(){return {...Base.meta,requiredArtifacts:['URL','RobotsTxt','settings',...extra]};}
  static audit(a,context){return Base.audit(nativeCollection(a),context);}
};
export const BasicRobots=adapt(Robots);
export const BasicRobotsFile=adapt(RobotsFile);
export const BasicGoogleAccess=adapt(Google,['MainDocumentContent','DevtoolsLog']);
