export const chat = {
  nav: 'Ask AI',
  includeFilings: 'Include SEC filing references',
  filingsHint:
    'Adds recent SEC filing dates, forms and source links. Document contents are not read. Requires SEC configuration on the server.',
  includeIndicators: 'Include daily technical indicators',
  indicatorHint:
    'Adds RSI, moving averages, MACD, ATR and Bollinger Bands from daily candles. The newest candle is omitted; missing history and data warnings stay visible.',
  quoteSymbol: 'Attach quote for symbol (optional)',
  invalidSymbol: 'Use a US ticker with letters, numbers, a dot or a hyphen.',
  quoteSnapshot: 'Attached quote evidence',
  quoteHint:
    'Choose a quote or a scan per message. Quotes reuse the shared provider cache and may be delayed. Daily indicators are optional; no news is fetched.',
  attachScan: 'Attach my latest completed scan',
  attachScanHint:
    'Uses your existing scanner results without starting a scan. Data may be partial or old; no live quotes or news are fetched.',
  snapshot: 'Attached scanner evidence',
  historyTitle: 'Saved conversations',
  newConversation: 'New conversation',
  historyError: 'Could not refresh saved conversations. Any displayed history may be outdated.',
  noHistory: 'No saved conversations yet',
  noHistoryBody: 'Your conversations will appear here after you send a message.',
  retry: 'Retry',
  deleteNamed: 'Delete {{title}}',
  deleteTitle: 'Delete conversation?',
  deleteBody: 'This removes the saved conversation and its messages. This cannot be undone.',
  deleteConfirm: 'Delete conversation',
  deleteError: 'Could not delete the conversation. Please try again.',
  cancel: 'Cancel',
  eyebrow: 'AI RESEARCH ASSISTANT',
  title: 'Ask about a US stock or ETF',
  intro:
    'Research support only. The assistant explains sourced reasoning and never guarantees returns or gives financial advice.',
  beta: 'Preview',
  conversation: 'Conversation',
  emptyTitle: 'Start a research conversation',
  emptyBody:
    'Ask about a US stock or ETF, or attach a completed scan to discuss its sourced rule matches. Replies use your configured AI provider.',
  inputLabel: 'Message',
  placeholder: 'e.g. What should I watch for before a swing trade in a liquid US ETF?',
  send: 'Send',
  viaProvider: 'via {{provider}}',
  noProvider:
    'No AI provider is configured yet. Add a provider API key on the server to enable chat.',
  disclaimer:
    'AI output can be wrong or incomplete. This is research support, not financial advice, and never a guarantee of returns.',
} as const;
