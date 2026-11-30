import {readFileSync} from 'node:fs';

// Version unique, lue dans le package.json du paquet qui envoie les requêtes :
// le User-Agent suit chaque version publiée sans édition manuelle.
export const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
export const userAgent = purpose => `LighthouseSeoGeoAudit/${VERSION} (${purpose})`;
