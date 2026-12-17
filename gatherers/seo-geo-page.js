import {Gatherer} from 'lighthouse';
import RobotsTxt from 'lighthouse/core/gather/gatherers/seo/robots-txt.js';
import {fetchRobots, rateLimitedRobots} from 'lighthouse-seo-geo-core/robots.js';
import {collectSiteFiles} from 'lighthouse-seo-geo-core/site-files.js';

export default class SeoGeoPage extends Gatherer {
  meta = {supportedModes: ['navigation'], dependencies: {RobotsTxt: RobotsTxt.symbol}};
  async getArtifact({driver, dependencies}) {
    const rendered = await driver.executionContext.evaluate(() => {
      const scripts=[];let scriptCount=0;
      for(const node of document.scripts){if(node.type.trim().toLowerCase()!=='application/ld+json')continue;scriptCount++;if(scripts.length<100)scripts.push(node);}
      const budget=500000;let bytes=0;const jsonld=[];let limited=scriptCount>100;
      for(const script of scripts){const value=script.textContent||'';if(bytes+value.length>budget){limited=true;break;}bytes+=value.length;jsonld.push(value);}
      const main=document.querySelector('main, [role="main"]')||document.body;
      const visibleText=main?.innerText||'';
      const visible=node=>{try{return node.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true})&&!node.closest('[hidden],[aria-hidden="true"]');}catch{return false;}};
      // Explicit named question headings and their adjacent visible sibling blocks; no clicks.
      const questions=[];let questionLimited=false;
      const allHeadings=main?main.querySelectorAll('h1,h2,h3,h4,h5,h6,summary,dt'):[];
      if(allHeadings.length>1000)questionLimited=true;
      const headings=Array.prototype.slice.call(allHeadings,0,1000);
      for(const h of headings){if(!visible(h))continue;const q=h.innerText||'';if(!/[?？]\s*$/.test(q))continue;if(questions.length>=100){questionLimited=true;break;}
        const parts=[];let n=h.nextElementSibling,count=0,total=0;
        while(n&&count++<30&&!/^(H[1-6]|SUMMARY|DT)$/.test(n.tagName)){if(visible(n)){const v=n.innerText||'';if(total+v.length>4000){questionLimited=true;break;}parts.push(v);total+=v.length;}n=n.nextElementSibling;}
        if(n&&count>=30)questionLimited=true;
        if(q.length>1000){questionLimited=true;continue;}questions.push({question:q,answer:parts.join(' ')});
      }
      const namedForms=document.querySelectorAll('form[toolname]');
      const formEvidence=Array.prototype.slice.call(namedForms,0,100).map(form=>({
        name:(form.getAttribute('toolname')||'').slice(0,256),
        action:(()=>{try{const raw=form.getAttribute('action');return new URL(raw||location.href,document.baseURI).href.slice(0,4096);}catch{return '';}})(),method:(()=>{const method=(form.getAttribute('method')||'get').toLowerCase();return ['get','post','dialog'].includes(method)?method:'get';})(),
        itemId:form.closest('[itemscope][itemid]')?.getAttribute('itemid')?.slice(0,4096)||null
      }));
      const timeNodes=document.querySelectorAll('time[datetime][itemprop]');
      const dates=Array.prototype.slice.call(timeNodes,0,100).filter(visible).map(node=>({
        properties:(node.getAttribute('itemprop')||'').split(/\s+/).filter(x=>['datePublished','dateModified'].includes(x)),
        value:(node.getAttribute('datetime')||'').slice(0,100),
        itemId:node.closest('[itemscope][itemid]')?.getAttribute('itemid')?.slice(0,4096)||null
      })).filter(x=>x.properties.length);
      const productScopes=[],offerScopes=[];let productCount=0;
      for(const scope of document.querySelectorAll('[itemscope][itemid][itemtype]')){
        const type=scope.getAttribute('itemtype')||'';
        if(/(?:^|\s)https?:\/\/schema\.org\/Product(?:\s|$)/.test(type)){productCount++;if(productScopes.length<100)productScopes.push(scope);}
        if(offerScopes.length<200&&/^https?:\/\/schema\.org\/Offer$/.test(type))offerScopes.push(scope);
      }
      const products=productScopes.map(scope=>{
        const field=(property,owner)=>{const nodes=Array.from(owner.querySelectorAll(`[itemprop~="${property}"]`)).filter(n=>n.closest('[itemscope]')===owner&&visible(n));return nodes.length===1?(nodes[0].innerText||'').trim().slice(0,300):null;};
        const ratings=Array.from(scope.querySelectorAll('[itemprop~="aggregateRating"][itemscope]')).filter(n=>n.parentElement?.closest('[itemscope]')===scope);
        const rating=ratings.length===1?ratings[0]:null;
        return {id:scope.getAttribute('itemid'),sku:field('sku',scope),ratingValue:rating?field('ratingValue',rating):null,reviewCount:rating?field('reviewCount',rating):null};
      });
      return ({
      evidence:{products,productsLimited:productCount>100,baseUrl:document.baseURI,jsonld,jsonldLimited:limited,visibleTextLimited:visibleText.length>200000,questions,questionLimited,formEvidence,formsLimited:namedForms.length>100,dates,datesLimited:timeNodes.length>100},
      url: location.href,
      // Snapshot only; no interaction, clicks or authenticated external requests.
      text: visibleText.slice(0,200000),
      title: document.title,
      metas: [...document.querySelectorAll('meta[name]')].map(n => ({name: n.name.toLowerCase(), content: n.content})),
      canonicals: [...document.querySelectorAll('link[rel~="canonical"]')].map(n => n.href),
      visibleOffers: offerScopes.map(scope => {
        const visibleValue = property => {
          const nodes = [...scope.querySelectorAll(`[itemprop~="${property}"]`)].filter(node =>
            node.closest('[itemscope]') === scope && node.checkVisibility({opacityProperty: true, visibilityProperty: true}));
          return nodes.length === 1 ? nodes[0].innerText?.trim() : undefined;
        };
        return {id: scope.itemId || (()=>{try{return new URL(scope.getAttribute('itemid'),document.baseURI).href;}catch{return '';}})(), price: visibleValue('price'), currency: visibleValue('priceCurrency'), availability:visibleValue('availability'),sku:visibleValue('sku')};
      }),
      jsonldCount: scriptCount,
      headings: Array.prototype.slice.call(document.querySelectorAll('h1,h2,h3,h4,h5,h6'),0,200)
        .map(n => ({tag: n.tagName, text: n.innerText.slice(0, 300)})),
    });}, {args: [], useIsolation: true});
    // The native artifact has no redirect chain or anonymous-request guarantee.
    // Keep the bounded public fetch for policy checks, but never retry a native 429.
    const robots = dependencies.RobotsTxt.status === 429 ? rateLimitedRobots(rendered.url) : await fetchRobots(rendered.url);
    return {rendered, robots, files: await collectSiteFiles(rendered.url, robots, fetch, {includeLlms: false})};
  }
}
