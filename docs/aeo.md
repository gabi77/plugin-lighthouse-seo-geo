# AEO — optimisation pour les moteurs de réponse

Trois diagnostics informatifs, dans les deux modes. Ils n’ajoutent aucun score ni aucune requête réseau. Une FAQ, une question ou un balisage Schema.org ne sont jamais imposés.

- `aeo-question-sections` : questions explicites (titres, summary ou dt terminés par un point d’interrogation) et passages candidats jusqu’à la prochaine section, dans le HTML initial.
- `aeo-faq-consistency` : correspondance textuelle des paires FAQPage déclarées avec la section de leur question.
- `aeo-qa-consistency` : correspondance textuelle des réponses acceptedAnswer et suggestedAnswer de QAPage, sans confondre QAPage et FAQPage.

Le contrôle ne prouve ni visibilité effective, ni exactitude factuelle, ni qualité sémantique, ni citation IA. Les éléments explicitement masqués ou de navigation sont écartés ; les styles externes et le JavaScript ne sont pas évalués. Une correspondance exacte est une preuve locale, non une validation de résultat enrichi. Si la question est ambiguë, la réponse n’est pas trouvée, la collecte est limitée ou le contexte JSON-LD n’est pas interprété, le constat reste non vérifié. Le rendu peut présenter des passages différents. Les preuves sont bornées et les références externes ne sont pas chargées.

Références : [Google : optimisation IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [Schema.org FAQPage](https://schema.org/FAQPage), [Google QAPage](https://developers.google.com/search/docs/appearance/structured-data/qapage), [politique des données structurées](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

Les lignes détaillées exposent aussi le champ structuré `line` : numéro de ligne (à partir de 1) de la question dans le HTML initial, ou `null` si aucune section unique ne peut être localisée. Il ne désigne pas la ligne du JSON-LD. Sur un HTML minifié, le sélecteur structurel reste utile. Les lignes de synthèse ne portent pas cette preuve.
