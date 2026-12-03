/**
 * SMC Setup Analysis Panel
 *
 * Takes the candle data already loaded in the History Panel and runs the
 * deterministic SMC gate checks server-side.  Results show each gate, any
 * identified setups, and the full no-trade log.
 *
 * Hard disclaimers (from the guide and SEBI statistic) are always visible.
 * No win rate or guaranteed P&L is stated.
 */

import { useMutation } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import CheckCircleOutlineIcon from '@mui/icons-material/TaskAlt';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { Button, Collapsible, SkeletonText } from '@/ui';
import {
  runSmcAnalysis,
  type SmcAnalysis,
  type SmcSetup,
  type SmcGate,
  type SmcRequest,
  type SmcCandlestickPattern,
  type SmcConfluenceScore,
} from './smc';
import type { HistoryView } from './history';
import { SmcReasonLog } from './SmcReasonLog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fmt(value: string | null | undefined): string {
  if (value == null) return '—';
  const n = parseFloat(value);
  return isNaN(n) ? value : n.toFixed(2);
}

function biasColor(bias: 'bullish' | 'bearish'): 'success' | 'error' {
  return bias === 'bullish' ? 'success' : 'error';
}

function setupLabel(type: SmcSetup['setupType']): string {
  return type.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function GateRow({ gate }: { gate: SmcGate }) {
  return (
    <TableRow>
      <TableCell sx={{ width: 28, pl: 1 }}>
        {gate.passed ? (
          <CheckCircleOutlineIcon fontSize="small" color="success" aria-label="passed" />
        ) : (
          <CancelOutlinedIcon fontSize="small" color="error" aria-label="failed" />
        )}
      </TableCell>
      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
        {gate.name}
      </TableCell>
      <TableCell>
        <Typography variant="body2">{gate.detail}</Typography>
      </TableCell>
    </TableRow>
  );
}

// ---------------------------------------------------------------------------
// Confluence card
// ---------------------------------------------------------------------------

function directionChipColor(
  direction: SmcCandlestickPattern['direction'],
): 'success' | 'error' | 'default' {
  if (direction === 'bullish') return 'success';
  if (direction === 'bearish') return 'error';
  return 'default';
}

function scoreLabelColor(
  label: SmcConfluenceScore['scoreLabel'],
): 'default' | 'warning' | 'info' | 'success' {
  if (label === 'none') return 'default';
  if (label === 'weak') return 'warning';
  if (label === 'moderate') return 'info';
  return 'success';
}

function patternName(name: string): string {
  return name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function ConfluenceCard({ confluence }: { confluence: SmcConfluenceScore }) {
  return (
    <Box component="section" aria-label="Confluence — chart & candlestick confirmation">
      <Typography variant="subtitle2" gutterBottom>
        Confluence — chart &amp; candlestick confirmation
      </Typography>
      <Stack spacing={1}>
        {/* Score label + summary */}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Chip
            label={confluence.scoreLabel.toUpperCase()}
            color={scoreLabelColor(confluence.scoreLabel)}
            size="small"
          />
          <Typography variant="body2">{confluence.summary}</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          This label counts confirming patterns; it is not accuracy, confidence or a trade
          recommendation.
        </Typography>

        {/* Pattern list */}
        {(confluence.candlestickPatterns.length > 0 || confluence.chartPatterns.length > 0) && (
          <TableContainer>
            <Table size="small" aria-label="Confluence patterns">
              <TableHead>
                <TableRow>
                  {['Pattern', 'Type', 'Direction', 'Level / Index', 'Detail'].map((h) => (
                    <TableCell key={h}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {confluence.candlestickPatterns.map((p) => (
                  <TableRow key={`cs-${p.candleIndex}-${p.name}`}>
                    <TableCell>{patternName(p.name)}</TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        candlestick
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={p.direction}
                        color={directionChipColor(p.direction)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">index {p.candleIndex}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{p.detail}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
                {confluence.chartPatterns.map((p) => (
                  <TableRow key={`ct-${p.name}-${p.level}`}>
                    <TableCell>{patternName(p.name)}</TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        chart
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={p.direction}
                        color={directionChipColor(p.direction)}
                        size="small"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{fmt(p.level)}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{p.detail}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* Conflicting patterns note */}
        {confluence.conflictingCount > 0 && (
          <Alert severity="warning" sx={{ py: 0 }}>
            {confluence.conflictingCount === 1
              ? '1 pattern points'
              : `${confluence.conflictingCount} patterns point`}{' '}
            against the setup bias.
          </Alert>
        )}

        {/* Always-present caution */}
        <Alert severity="info" sx={{ py: 0 }}>
          {confluence.confluenceNote}
        </Alert>
      </Stack>
    </Box>
  );
}

function SetupCard({ setup }: { setup: SmcSetup }) {
  const color = biasColor(setup.htfBias);
  return (
    <Box
      component="article"
      aria-label={`${setupLabel(setup.setupType)} setup`}
      sx={{
        border: 1,
        borderColor: `${color}.main`,
        borderRadius: 1,
        p: 2,
      }}
    >
      <Stack spacing={1.5}>
        {/* Header */}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {setup.htfBias === 'bullish' ? (
            <TrendingUpIcon color="success" />
          ) : (
            <TrendingDownIcon color="error" />
          )}
          <Typography variant="h6" component="h3">
            {setupLabel(setup.setupType)}
          </Typography>
          <Chip label={setup.htfBias.toUpperCase()} color={color} size="small" variant="outlined" />
          <Chip label={`${setup.smcVersion}`} size="small" variant="outlined" />
        </Stack>

        {/* Key levels */}
        <TableContainer>
          <Table size="small" aria-label="Setup levels">
            <TableHead>
              <TableRow>
                {['Level', 'Value (index pts)', 'Note'].map((h) => (
                  <TableCell key={h}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {[
                ['BOS level', setup.bosLevel, `Candle close, index ${setup.bosCandleIndex}`],
                [
                  'OB zone',
                  `${fmt(setup.obZone.low)} – ${fmt(setup.obZone.high)}`,
                  `Mid: ${fmt(setup.obZone.mid)}`,
                ],
                ['IDM level', setup.idmLevel, `Candle index ${setup.idmCandleIndex}`],
                ['Entry reference', setup.entryReference, setup.entryNote],
                ['Stop', setup.stopLevel, setup.stopNote],
                ['Target', setup.targetLevel, setup.targetNote],
              ].map(([label, value, note]) => (
                <TableRow key={label as string}>
                  <TableCell>{label}</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>
                    {label === 'OB zone' ? value : fmt(value)}
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{note}</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* R summary */}
        <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap' }}>
          <Typography variant="body2">
            Risk: <strong>{fmt(setup.riskPoints)} pts</strong>
          </Typography>
          <Typography variant="body2">
            Reward: <strong>{fmt(setup.rewardPoints)} pts</strong>
          </Typography>
          <Typography variant="body2">
            Planned R (indicative): <strong>{fmt(setup.plannedR)}R</strong>
          </Typography>
          <Typography variant="body2">ATR: {fmt(setup.atr)} pts</Typography>
        </Stack>

        {/* Warnings */}
        {setup.warnings.map((w) => (
          <Alert key={w} severity="info" sx={{ py: 0 }}>
            {w}
          </Alert>
        ))}

        {/* Confluence */}
        <ConfluenceCard confluence={setup.confluenceScore} />

        {/* Gate log (collapsed by default) */}
        <Collapsible id={`smc-gates-${setup.bosCandleIndex}`} title="Gate log (all checks)">
          <TableContainer>
            <Table size="small" aria-label="Setup gate log">
              <TableBody>
                {setup.gates.map((gate) => (
                  <GateRow key={gate.name} gate={gate} />
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Collapsible>

        {/* Disclaimer */}
        <Alert severity="warning" sx={{ py: 0 }}>
          {setup.disclaimer}
        </Alert>
        <Alert severity="warning" sx={{ py: 0 }}>
          {setup.sebiNote}
        </Alert>
      </Stack>
    </Box>
  );
}

function AnalysisResult({ data }: { data: SmcAnalysis }) {
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
        <Typography variant="body2">
          Candles analysed: <strong>{data.candleCount}</strong>
        </Typography>
        <Typography variant="body2">
          Interval: <strong>{data.interval}</strong>
        </Typography>
        {data.atr && (
          <Typography variant="body2">
            ATR (14-bar Wilder): <strong>{fmt(data.atr)} pts</strong>
          </Typography>
        )}
      </Stack>

      {data.warnings.map((w) => (
        <Alert key={w} severity="info">
          {w}
        </Alert>
      ))}

      {data.setups.length === 0 ? (
        <Alert severity="info">
          No qualified setup found. All no-trade conditions are listed below.
        </Alert>
      ) : (
        <>
          <Typography variant="subtitle1">
            {data.setups.length === 1 ? '1 setup found' : `${data.setups.length} setups found`}
          </Typography>
          {data.setups.map((setup, i) => (
            <SetupCard key={i} setup={setup} />
          ))}
        </>
      )}

      <SmcReasonLog reasons={data.noTradeReasons} />

      {/* Full gate summary (collapsed) */}
      <Collapsible id="smc-gates-summary" title="Full gate log (all checks for this run)">
        <TableContainer>
          <Table size="small" aria-label="All gate checks">
            <TableBody>
              {data.gatesSummary.map((gate) => (
                <GateRow key={gate.name} gate={gate} />
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Collapsible>
    </Stack>
  );
}

// ---------------------------------------------------------------------------
// Main panel
// ---------------------------------------------------------------------------

interface SmcSetupPanelProps {
  history: HistoryView | null;
  onAnalysis?: (data: SmcAnalysis | null) => void;
  defaultExpanded?: boolean;
}

export function SmcSetupPanel({ history, onAnalysis, defaultExpanded }: SmcSetupPanelProps) {
  const analyse = useMutation({
    mutationFn: (request: SmcRequest) => runSmcAnalysis(request),
    onSuccess: onAnalysis,
    onMutate: () => onAnalysis?.(null),
  });

  const isOption = history?.contract.kind === 'call' || history?.contract.kind === 'put';
  const canRun = history !== null && !isOption && history.candles.length >= 1;

  function handleRun() {
    if (!history || !canRun) return;
    const request: SmcRequest = {
      interval: history.interval,
      candles: history.candles.map((c, i) => ({
        index: i,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      })),
    };
    analyse.mutate(request);
  }

  return (
    <Collapsible id="india-smc" title="SMC setup analysis" defaultExpanded={defaultExpanded}>
      <Stack spacing={2}>
        {/* What this does */}
        <Typography variant="body2" color="text.secondary">
          Runs deterministic Smart Money Concepts (SMC) gate checks on the candles you loaded above.
          All calculations are done server-side with fixed, versioned rules. No win rate is claimed.
          A bullish setup does not guarantee a profitable CALL: option premium depends on delta, IV,
          theta, time-to-expiry and spread. Index-point risk ≠ option-premium risk.
        </Typography>
        <Collapsible id="india-smc-explained" title="How this historical pattern check works">
          <Stack spacing={1}>
            <Typography variant="body2">
              The rules check for enough past prices, a price structure, a closed-price break, a
              sufficiently large move and a return to a candidate price zone. They also check
              reference entry, stop and target distances before reporting a match.
            </Typography>
            <Typography variant="body2">
              The check considers upward and downward patterns separately. A failed check is a
              reason that direction did not match; it is not proof prices will move the other way.
              The full gate log shows the checks and their details.
            </Typography>
            <Typography variant="body2">
              ATR describes past price movement. The entry, stop, target and planned reward-to-risk
              ratio are historical references before costs, not predictions or guaranteed fills. The
              displayed timeframe labels are heuristics from one interval.
            </Typography>
          </Stack>
        </Collapsible>

        <Alert severity="warning">
          SEBI reported that 93% of individual F&O traders incurred losses in FY22–FY24. Use strict
          risk limits and paper-trade before any live use.
        </Alert>
        {isOption ? (
          <Alert severity="warning">
            SMC analysis is unavailable for option-premium candles: its index-point labels and
            assumptions do not describe option premiums. Load suitable index futures history
            instead.
          </Alert>
        ) : history ? (
          <Alert severity="info">
            Analysis uses {history.contract.tradingSymbol} futures prices, not the underlying index
            or an option premium. These levels are research references, not executable prices.
          </Alert>
        ) : null}

        {/* Controls */}
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography component="div" variant="body2">
            Candles loaded: <strong>{history ? history.candles.length : '—'}</strong>
            {history && history.status === 'partial' && (
              <Chip label="partial data" size="small" color="warning" sx={{ ml: 1 }} />
            )}
          </Typography>
          <Typography variant="body2">
            Interval used for analysis: <strong>{history ? history.interval : '5minute'}</strong>
          </Typography>
        </Stack>

        <Button
          disabled={!canRun || analyse.isPending}
          loading={analyse.isPending}
          onClick={handleRun}
        >
          Run SMC analysis
        </Button>

        {!canRun && !isOption && (
          <Typography variant="body2" color="text.secondary">
            Load past prices in the panel above first, then run the analysis here.
          </Typography>
        )}

        <Divider />

        {analyse.isPending && <SkeletonText lines={4} />}

        {analyse.isError && (
          <Alert severity="error">
            {analyse.error instanceof Error
              ? analyse.error.message
              : 'The SMC analysis could not be completed. Please try again.'}
          </Alert>
        )}

        {analyse.isSuccess && <AnalysisResult data={analyse.data} />}
      </Stack>
    </Collapsible>
  );
}
