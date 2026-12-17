# AEO — Answer Engine Optimization

Three informational diagnostics in both modes. No new score or network requests. FAQ, questions and Schema.org markup are never required.

- `aeo-question-sections`: explicit questions (headings, summary or dt ending in a question mark) and candidate passages until the next section in initial HTML.
- `aeo-faq-consistency`: textual correspondence of declared FAQPage pairs with their question section.
- `aeo-qa-consistency`: textual correspondence of QAPage acceptedAnswer and suggestedAnswer, without conflating QAPage and FAQPage.

Checks do not establish actual visibility, factual accuracy, semantic quality or AI citation. Explicitly hidden and navigational content is excluded; external CSS and JavaScript are not evaluated. Exact correspondence is local evidence, not rich-result validation. Ambiguous questions, unmatched passages, collection limits and uninterpreted JSON-LD contexts remain unverified. Rendered passages may differ. Evidence is bounded and external references are not loaded.

References: [Google AI optimization guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide), [Schema.org FAQPage](https://schema.org/FAQPage), [Google QAPage](https://developers.google.com/search/docs/appearance/structured-data/qapage), [structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies).

Detailed rows also expose the structured `line` field: the one-based line of the question in initial HTML, or `null` when no unique section can be located. It is not the JSON-LD declaration line. On minified HTML, the structural selector remains useful. Summary rows do not carry this evidence.
