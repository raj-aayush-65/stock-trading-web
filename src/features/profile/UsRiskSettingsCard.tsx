import { useEffect, useId, useState } from 'react';
import { Controller } from 'react-hook-form';
import Alert from '@mui/material/Alert';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useApiForm } from '@/lib/forms/useApiForm';
import { Button, Card, Form, FormTextField, Skeleton } from '@/ui';
import {
  riskInputSchema,
  usRiskApi,
  type RiskInput,
  type SavedRiskSettings,
} from './usRiskContracts';

const options: Record<SavedRiskSettings['lossScope'], string> = {
  per_trade: 'For each trade',
  all_open_trades: 'Across all open trades',
  per_day: 'For the whole trading day',
};

type LoadState =
  | { status: 'loading' | 'error' }
  | {
      status: 'ready';
      settings: SavedRiskSettings | null;
    };

export function UsRiskSettingsCard() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    void usRiskApi.read(request.signal).then(
      (settings) => {
        if (!request.signal.aborted) setState({ status: 'ready', settings });
      },
      () => {
        if (!request.signal.aborted) setState({ status: 'error' });
      },
    );
    return () => request.abort();
  }, [attempt]);

  return (
    <Card>
      <Stack spacing={2} sx={{ p: 3 }}>
        <Typography component="h2" variant="h6">
          US trade planning limits
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Set aside an amount for US stocks and ETFs and decide how your planned loss limit applies.
          A trade can lose more than planned if the price moves past the intended exit.
        </Typography>
        {state.status === 'ready' ? (
          <RiskForm settings={state.settings} />
        ) : state.status === 'loading' ? (
          <Skeleton height={160} aria-label="Loading US trade planning limits" />
        ) : (
          <Alert
            severity="error"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setState({ status: 'loading' });
                  setAttempt((value) => value + 1);
                }}
              >
                Retry limits
              </Button>
            }
          >
            Could not load your US trade planning limits.
          </Alert>
        )}
      </Stack>
    </Card>
  );
}

function RiskForm({ settings }: { settings: SavedRiskSettings | null }) {
  const scopeId = useId();
  const form = useApiForm<RiskInput>({
    schema: riskInputSchema,
    defaultValues: settings ?? { capitalUsd: '', lossLimitUsd: '', lossScope: '' },
    fallbackMessage: 'Could not save your US trade planning limits.',
    onSubmit: async (input) => {
      const saved = await usRiskApi.save(input);
      form.reset(saved, { keepIsSubmitted: true });
    },
  });
  const { isSubmitting, isSubmitSuccessful, isDirty } = form.formState;
  return (
    <Form form={form}>
      <FormTextField
        name="capitalUsd"
        control={form.control}
        registerFieldNode={form.registerFieldNode}
        label="Planned capital (USD)"
        inputMode="decimal"
        disabled={isSubmitting}
      />
      <FormTextField
        name="lossLimitUsd"
        control={form.control}
        registerFieldNode={form.registerFieldNode}
        label="Planned loss limit (USD)"
        inputMode="decimal"
        disabled={isSubmitting}
      />
      <Controller
        name="lossScope"
        control={form.control}
        render={({ field, fieldState }) => (
          <FormControl component="fieldset" error={fieldState.invalid} disabled={isSubmitting}>
            <FormLabel component="legend" id={scopeId}>
              Apply the loss limit
            </FormLabel>
            <RadioGroup
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              aria-labelledby={scopeId}
              aria-describedby={fieldState.error ? `${scopeId}-error` : undefined}
            >
              {Object.entries(options).map(([value, label], index) => (
                <FormControlLabel
                  key={value}
                  value={value}
                  label={label}
                  control={
                    <Radio
                      slotProps={{
                        input:
                          index === 0
                            ? {
                                ref: (node: HTMLInputElement | null) => {
                                  field.ref(node);
                                  form.registerFieldNode(field.name, node);
                                },
                              }
                            : undefined,
                      }}
                    />
                  }
                />
              ))}
            </RadioGroup>
            {fieldState.error && (
              <FormHelperText id={`${scopeId}-error`} role="alert">
                {fieldState.error.message}
              </FormHelperText>
            )}
          </FormControl>
        )}
      />
      <Button type="submit" loading={isSubmitting}>
        Save US limits
      </Button>
      {isSubmitSuccessful && !isDirty && (
        <Alert severity="success" role="status">
          US limits saved.
        </Alert>
      )}
    </Form>
  );
}
