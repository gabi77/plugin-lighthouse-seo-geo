import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
export function parseArgs(args) {
  const options = {output: 'reports', language: 'fr', basicMode: false, chromeFlags: []};
  let url, help = false, showVersion = false, selectedMode;
  const mode = value => {
    if (!['basic', 'advanced'].includes(value)) throw new Error('Mode: basic | advanced');
    if (selectedMode && selectedMode !== value) throw new Error('Conflicting modes / Modes incompatibles');
    selectedMode = value; options.basicMode = value === 'basic';
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (['--help', '-h'].includes(arg)) help = true;
    else if (['--version', '-V'].includes(arg)) showVersion = true;
    else if (arg === '--basic') mode('basic');
    else if (arg === '--no-sandbox') options.chromeFlags.push('--no-sandbox');
    else if (['--lang', '--output', '--mode'].includes(arg)) {
      const value = args[++i];
      if (!value || value.startsWith('-')) throw new Error(`Missing value / Valeur manquante: ${arg}`);
      if (arg === '--mode') mode(value);
      else options[arg === '--lang' ? 'language' : 'output'] = value;
    } else if (arg.startsWith('-')) throw new Error(`Unknown option / Option inconnue: ${arg}`);
    else if (url) throw new Error('One URL per audit / Une URL par audit');
    else url = arg;
  }
  if (!['fr', 'en'].includes(options.language)) throw new Error('Language / Langue: fr | en');
  if (!help && !showVersion) {
    if (!url) throw new Error('Missing URL / URL manquante');
    let target;
    try { target = new URL(url); } catch { throw new Error('Invalid URL / URL invalide'); }
    if (!['http:', 'https:'].includes(target.protocol) || target.username || target.password) throw new Error('HTTP(S) URL without credentials required / URL HTTP(S) sans identifiants requise');
  }
  return {url, options, help, showVersion};
}
export function helpText(language = 'fr') {
  const usage = 'lighthouse-seo-geo <URL> [--lang fr|en] [--mode advanced|basic] [--output <directory>] [--no-sandbox]';
  return language === 'fr' ? `${usage}\n\nAudit SEO/GEO Lighthouse — ${version}\n  --lang fr|en          Langue du rapport (défaut : fr)\n  --mode advanced      35 audits, avec robots.txt, sitemaps et llms.txt (défaut)\n  --mode basic         28 audits de plugins, sans collecte complémentaire\n  --basic              Alias de --mode basic\n  --output <dossier>   Rapports HTML et JSON (défaut : reports)\n  --no-sandbox         Désactive explicitement le sandbox Chrome\n  -h, --help           Affiche cette aide\n  -V, --version        Affiche la version\n\nChrome/Chromium requis ; CHROME_PATH permet de préciser son chemin.\nCodes de sortie : 0 terminé ; 1 erreur de lancement ; 2 audit en erreur.\nUne anomalie SEO n’est pas une erreur d’exécution.` : `${usage}\n\nLighthouse SEO/GEO audit — ${version}\n  --lang fr|en          Report language (default: fr)\n  --mode advanced      35 audits, including robots.txt, sitemaps and llms.txt (default)\n  --mode basic         28 plugin audits, without additional collection\n  --basic              Alias for --mode basic\n  --output <directory> HTML and JSON reports (default: reports)\n  --no-sandbox         Explicitly disables the Chrome sandbox\n  -h, --help           Show this help\n  -V, --version        Show version\n\nChrome/Chromium required; use CHROME_PATH to specify the executable.\nExit codes: 0 completed; 1 launch error; 2 audit execution error.\nAn SEO finding is not an execution error.`;
}
export async function runCli(args = process.argv.slice(2), {runAudit, stdout = console.log, stderr = console.error} = {}) {
  try {
    const {url, options, help, showVersion} = parseArgs(args);
    if (help) { stdout(helpText(options.language)); return 0; }
    if (showVersion) { stdout(version); return 0; }
    const audit = runAudit || (await import('./audit.js')).auditUrl;
    const {lhr} = await audit(url, options);
    const errors = Object.values(lhr.audits).filter(a => a.scoreDisplayMode === 'error');
    stdout(`${options.language === 'fr' ? 'Rapports HTML et JSON' : 'HTML and JSON reports'}: ${resolve(options.output)}`);
    if (errors.length) {
      stderr(`${errors.length} ${options.language === 'fr' ? 'audit(s) en erreur' : 'audit error(s)'}: ${errors.map(e => e.id).join(', ')}`);
      return 2;
    }
    return 0;
  } catch (error) {
    stderr(error.message);
    stderr('lighthouse-seo-geo --help [--lang fr|en]');
    return 1;
  }
}
