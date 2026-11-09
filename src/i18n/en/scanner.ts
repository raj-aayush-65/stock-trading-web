export const scanner = {
  nav: 'Scanner',
  eyebrow: 'DAILY SCANNER',
  title: 'Find rule-based setups',
  intro:
    'Scans your dated universe, shortlists liquid candidates by relative strength, then lists setups that meet every rule. Descriptive research only.',
  badge: 'Research only',
  genericError: 'Something went wrong. Please try again.',
  universeTitle: 'Scan universe',
  universeConfigured:
    'Version {{version}} · {{stocks}} stocks · {{etfs}} ETFs · Source: {{source}}',
  universeNotConfigured:
    'No scan universe is configured. Provide a dated universe file on the server (SCANNER_UNIVERSE_PATH). No list is bundled because membership must come from a source you can date and verify.',
  startScan: 'Run scan',
  running: 'Scan running',
  started: 'Scan started. Progress updates automatically.',
  progress: '{{attempted}} of {{total}} symbols processed',
  setupsTitle: 'Qualifying setups ({{count}})',
  noSetupsTitle: 'No setups met every rule',
  noSetupsBody:
    'Nothing qualified. No trade is a valid result, and rules are not loosened to produce one.',
  entry: 'Entry level',
  invalidation: 'Invalidation',
  riskPerShare: 'Risk / share',
  excess: 'Excess vs benchmark',
  shortlistTitle: 'Shortlist ({{count}})',
  shortlistNote:
    'Liquid candidates ranked by 20-bar return in excess of {{benchmark}}. An ordering, not a prediction.',
  colSymbol: 'Symbol',
  colExcess: 'Excess (pp)',
  colRelVol: 'Rel. volume',
  colSetup: 'Setup',
  noSetup: 'None',
  coverage:
    '{{evaluated}} evaluated · {{excluded}} excluded · {{unavailable}} unavailable · {{skipped}} not attempted (of {{total}})',
} as const;

export const filings = {
  title: 'SEC filings',
  intro: 'Recent filings from SEC EDGAR. Links open the original documents.',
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
