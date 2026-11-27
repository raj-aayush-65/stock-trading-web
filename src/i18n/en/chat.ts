export const chat = {
  nav: 'Ask AI',
  includeFilings: 'Add links to company reports',
  filingsHint:
    'Adds report dates, types and links from the US market regulator. Open a link to read the report.',
  includeIndicators: 'Add numbers calculated from past prices',
  indicatorHint:
    'Adds measures of price trends and swings. The newest daily price bar is left out.',
  quoteSymbol: 'Add a price for a stock or ETF (optional)',
  invalidSymbol: 'Use a US ticker with letters, numbers, a dot or a hyphen.',
  quoteSnapshot: 'Attached price details',
  quoteHint:
    'Choose a quote or a scan per message. Quotes reuse the shared provider cache and may be delayed. Daily indicators are optional; no news is fetched.',
  attachScan: 'Attach my latest completed scan',
  attachScanHint:
    'Uses your existing scanner results without starting a scan. Data may be partial or old; no live quotes or news are fetched.',
  snapshot: 'Attached scan results',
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
  emptyTitle: 'Ask a question about a stock or ETF',
  emptyBody: 'Ask a question, or add your last scan and ask why something matched the rules.',
  inputLabel: 'Message',
  placeholder: 'e.g. What does the recent price tell me?',
  send: 'Send',
  endedEarly:
    'This reply ended early. Send "Please continue where you stopped" to pick up from here.',
  viaProvider: 'via {{provider}}',
  noProvider:
    'No AI provider is configured yet. Add a provider API key on the server to enable chat.',
  disclaimer:
    'AI output can be wrong or incomplete. This is research support, not financial advice, and never a guarantee of returns.',
} as const;
