export const scanner = {
  nav: 'Scanner',
  eyebrow: 'DAILY SCANNER',
  title: 'Find stocks and ETFs that match the rules',
  intro:
    'The scan checks a saved list of stocks and ETFs. It looks at how much they trade and how they moved compared with the market, then shows which ones meet every rule.',
  badge: 'Research only',
  genericError: 'Something went wrong. Please try again.',
  universeTitle: 'List of stocks and ETFs to check',
  retry: 'Retry',
  universeError: 'Could not load the list to scan. Please try again.',
  latestError: 'Could not load the latest scan. Retry before starting another scan.',
  universeConfigured:
    'As of {{date}} · Version {{version}} · {{stocks}} stocks · {{etfs}} ETFs · Source: {{source}}',
  universeNotConfigured:
    'No scan universe is configured. The server needs its dated universe snapshot restored before scanning can start.',
  startScan: 'Run scan',
  running: 'Scan running',
  started: 'Scan started. Progress updates automatically.',
  progress: '{{attempted}} of {{total}} symbols processed',
  setupsTitle: 'Matches ({{count}})',
  noSetupsTitle: 'Nothing met every rule',
  noSetupsBody: 'The scan found zero matches using the rules shown.',
  entry: 'Price to watch',
  invalidation: 'Price where the idea no longer fits',
  riskPerShare: 'Gap between those prices per share',
  excess: 'Price change compared with {{benchmark}}',
  points: '{{value}} percentage points',
  strategy_trend_pullback: 'Small dip after prices rose',
  strategy_breakout: 'Price rose above a recent high',
  strategy_confirmed_recovery: 'Price starting to bounce back',
  why_trend_pullback:
    'The price dipped below a recent high, while the short-term average is still above the longer-term average.',
  why_breakout: 'The price finished above its recent high, and more shares traded than usual.',
  why_confirmed_recovery: 'After a recent drop, the price is showing early signs of rising again.',
  watch_trend_pullback: 'The scan looks for a later trading day to end above ${{price}}.',
  watch_breakout:
    'The scan looks for the price to stay above ${{price}} at the end of a later trading day.',
  watch_confirmed_recovery: 'The scan looks for a later trading day to end above ${{price}}.',
  examplePrice:
    'Example price ${{price}}. The rise from the price to watch is {{multiplier}} times the gap shown above.',
  timeWindow: 'This idea uses a 3 to 4 trading day window. Prices may move differently.',
  costsMissing:
    'These examples leave out broker fees, the gap between buy and sell offers, and changes in price when an order goes through.',
  details: 'See the daily scan rules',
  shortlistTitle: 'Shortlist ({{count}})',
  shortlistNote:
    'These stocks and ETFs trade enough to qualify. The list ranks them by how much their price change beat {{benchmark}} over 20 trading days.',
  colSymbol: 'Symbol',
  colExcess: 'Difference (percentage points)',
  colRelVol: 'Trading activity versus usual',
  colSetup: 'Rule matched',
  noSetup: 'None',
  coverage:
    '{{evaluated}} evaluated · {{excluded}} excluded · {{unavailable}} unavailable · {{skipped}} not attempted (of {{total}})',
} as const;

export const filings = {
  title: 'SEC filings',
  intro: 'Reports filed with the US market regulator. Open a link to read the original report.',
  retry: 'Retry',
  error: 'Filings are unavailable right now.',
  notConfigured:
    'SEC filings are not configured on the server (SEC_USER_AGENT). Nothing is shown rather than guessing.',
  notFound: 'No SEC registrant was found for this ticker. ETFs and some funds file differently.',
  empty: 'No recent filings of the tracked types were listed.',
  retrieved: 'Retrieved {{time}} · Source: {{source}}',
  filed: 'Filed {{date}}',
  open: 'Open document',
  newsTitle: 'News',
  newsUnconfigured:
    'No news provider is configured. Headlines are not shown until a licensed source is verified.',
} as const;
