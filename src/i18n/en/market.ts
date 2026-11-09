export const market = {
  nav: 'Markets',
  watchlistsNav: 'Watchlists',
  eyebrow: 'US MARKET DATA',
  usStocksEtfs: 'US stocks & ETFs',
  genericError: 'Something went wrong. Please try again.',

  // Search
  searchTitle: 'Find a stock or ETF',
  searchIntro: 'Search US-listed stocks and ETFs. Data shows its source and freshness.',
  searchLabel: 'Symbol or name',
  searchPlaceholder: 'e.g. AAPL or Apple',
  searchButton: 'Search',
  searchEmptyTitle: 'Search to get started',
  searchEmptyBody: 'Type a symbol or company name and press Search.',
  noResultsTitle: 'No matches',
  noResultsBody: 'No instruments matched that search. Try a different symbol or name.',

  // Provenance
  sourceAsOf: '{{source}} · as of {{time}}',
  unknownSourceTime: 'unknown source time',
  retrievedAt: 'Retrieved {{time}} · feed status does not confirm observation freshness',
  priceKind_midpoint: 'Bid/ask midpoint · not a last trade or executable price',
  priceKind_close: 'Provider close price · not a bid/ask quote',
  priceKind_unknown: 'Price basis unavailable',
  dataWarning: 'Data warning',
  partialCoverage: 'Partial coverage for this request.',

  // Detail
  detailIntro: 'Latest quote and price history. Freshness and source are shown below.',
  noPrice: 'No price available',
  priceHistory: 'Price history',
  timeframe: 'Timeframe',
  noBars: 'No price history available for this symbol and timeframe.',
  addToWatchlist: 'Add to watchlist',
  noWatchlists: 'Create a watchlist first',
  addedToWatchlist: 'Added {{symbol}} to your watchlist.',

  // Watchlists
  watchlistsTitle: 'Your watchlists',
  watchlistsIntro: 'Group the stocks and ETFs you are tracking. No prices are stored here.',
  newWatchlistLabel: 'New watchlist name',
  newWatchlistPlaceholder: 'e.g. Swing candidates',
  createWatchlist: 'Create',
  watchlistCreated: 'Watchlist created.',
  deleteWatchlist: 'Delete',
  noWatchlistsTitle: 'No watchlists yet',
  noWatchlistsBody: 'Create a watchlist to start tracking stocks and ETFs.',
  watchlistEmpty: 'No symbols yet. Add some from an instrument page.',
  removeItem: 'Remove from watchlist',
} as const;
