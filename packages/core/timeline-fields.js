// Explicit markup keeps observations reproducible. Site-specific CSS alone cannot identify a field.
export const fieldSelectors = {
  title: [{tag: 'h1'}],
  price: [{attr: 'itemprop', value: 'price'}, {attr: 'data-price-type', value: 'finalPrice'}],
  currency: [{attr: 'itemprop', value: 'priceCurrency'}],
  stock: [{attr: 'itemprop', value: 'availability'}],
  author: [{attr: 'itemprop', value: 'author'}, {attr: 'rel', value: 'author'}],
  date: [{attr: 'itemprop', value: 'datePublished'}, {tag: 'time', attr: 'datetime'}],
  intro: [{tag: 'p'}],
  sku: [{attr:'itemprop',value:'sku'}],
  rating: [{attr:'itemprop',value:'ratingValue'}],
  reviewCount: [{attr:'itemprop',value:'reviewCount'}],
  modified: [{attr:'itemprop',value:'dateModified'}],
};

export const profileFields = {
  product: ['title', 'price', 'currency', 'stock'],
  article: ['title', 'author', 'date', 'intro'],
  page: ['title', 'intro'],
};

// Optional fields are shown only when explicitly declared or observed.
export const optionalProfileFields={product:['sku','rating','reviewCount'],article:['modified'],page:[]};
