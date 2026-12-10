export default {
  extends: 'lighthouse:default',
  plugins: ['lighthouse-plugin-seo-advanced', 'lighthouse-plugin-geo-audit', 'lighthouse-plugin-aeo-audit'],
  settings: {locale: 'fr', onlyCategories: ['seo', 'accessibility', 'agentic-browsing', 'lighthouse-plugin-seo-advanced', 'lighthouse-plugin-geo-audit', 'lighthouse-plugin-aeo-audit']},
};
