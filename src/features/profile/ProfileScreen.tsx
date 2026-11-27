import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import { useApiForm } from '@/lib/forms/useApiForm';
import { Badge, Button, Card, Form, FormTextField } from '@/ui';
import { alpacaSchema, profileApi, tokenSchema, type ProviderKey } from './contracts';
import { UsRiskSettingsCard } from './UsRiskSettingsCard';
import { useProviderKeys } from './useProviderKeys';

export function ProfileScreen() {
  const { keys, error, busy, reload, change } = useProviderKeys();
  const indstocks = keys?.find((row) => row.provider === 'indstocks');
  const alpaca = keys?.filter((row) => row.provider === 'alpaca') ?? [];
  const tokenForm = useApiForm({
    schema: tokenSchema,
    defaultValues: { token: '' },
    fallbackMessage: 'Could not save the token.',
    onSubmit: async (values) => {
      await change(() => profileApi.replaceToken(values));
      tokenForm.reset();
    },
  });
  const alpacaForm = useApiForm({
    schema: alpacaSchema,
    defaultValues: { label: '', key: '', secret: '' },
    fallbackMessage: 'Could not save the key pair.',
    onSubmit: async (values) => {
      await change(() => profileApi.addAlpaca(values));
      alpacaForm.reset();
    },
  });

  function moveUp(index: number) {
    const ids = alpaca.map((row) => row.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index - 1, 0, id);
    void change(() => profileApi.prioritize(ids)).catch(() => undefined);
  }

  function remove(row: ProviderKey) {
    void change(() => profileApi.remove(row.id)).catch(() => undefined);
  }

  return (
    <div className="workspace">
      <div className="workspace-heading">
        <div>
          <h1>Profile</h1>
          <p className="muted">Manage your market data keys and trade planning limits.</p>
        </div>
      </div>
      <UsRiskSettingsCard />
      {error && (
        <Alert
          severity="error"
          action={
            <Button variant="secondary" onClick={reload}>
              Reload keys
            </Button>
          }
        >
          Could not load or update market data keys.
        </Alert>
      )}
      {keys === null && !error && (
        <Skeleton variant="rounded" height={160} aria-label="Loading keys" />
      )}
      {keys !== null && (
        <>
          <Card>
            <Stack spacing={2} sx={{ p: 3 }}>
              <h2>INDstocks</h2>
              {indstocks ? (
                <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
                  <Badge>{indstocks.status === 'replace' ? 'Replace token' : 'Token saved'}</Badge>
                  <Button variant="secondary" disabled={busy} onClick={() => remove(indstocks)}>
                    Delete token
                  </Button>
                </Stack>
              ) : (
                <p>No token saved.</p>
              )}
              <Form form={tokenForm}>
                <FormTextField
                  control={tokenForm.control}
                  registerFieldNode={tokenForm.registerFieldNode}
                  name="token"
                  label="Access token"
                  type="password"
                />
                <Button type="submit" disabled={busy}>
                  {indstocks ? 'Replace token' : 'Save token'}
                </Button>
              </Form>
            </Stack>
          </Card>
          <Card>
            <Stack spacing={2} sx={{ p: 3 }}>
              <h2>Alpaca</h2>
              <p>{alpaca.length} of 20 key pairs saved</p>
              {alpaca.length > 0 && (
                <Box component="ol" sx={{ pl: 3 }}>
                  {alpaca.map((row, index) => (
                    <Box component="li" key={row.id} sx={{ mb: 1 }}>
                      <Stack
                        direction="row"
                        spacing={1}
                        useFlexGap
                        sx={{ flexWrap: 'wrap', alignItems: 'center' }}
                      >
                        <strong>{row.label}</strong>
                        <Badge>{row.status === 'replace' ? 'Credential rejected' : 'Saved'}</Badge>
                        <Button
                          variant="secondary"
                          disabled={busy || index === 0}
                          onClick={() => moveUp(index)}
                          aria-label={`Move ${row.label} up`}
                        >
                          Move up
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() => remove(row)}
                          aria-label={`Delete ${row.label}`}
                        >
                          Delete
                        </Button>
                      </Stack>
                    </Box>
                  ))}
                </Box>
              )}
              {alpaca.length >= 20 ? (
                <p>Delete a pair before adding another.</p>
              ) : (
                <Form form={alpacaForm}>
                  <FormTextField
                    control={alpacaForm.control}
                    registerFieldNode={alpacaForm.registerFieldNode}
                    name="label"
                    label="Label"
                  />
                  <FormTextField
                    control={alpacaForm.control}
                    registerFieldNode={alpacaForm.registerFieldNode}
                    name="key"
                    label="API key ID"
                    type="password"
                  />
                  <FormTextField
                    control={alpacaForm.control}
                    registerFieldNode={alpacaForm.registerFieldNode}
                    name="secret"
                    label="API secret"
                    type="password"
                  />
                  <Button type="submit" disabled={busy}>
                    Add key pair
                  </Button>
                </Form>
              )}
            </Stack>
          </Card>
        </>
      )}
    </div>
  );
}
