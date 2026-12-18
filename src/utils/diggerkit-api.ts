import {
  listConnections,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';

import {
  DIGGERKIT_BASE_URL,
  DIGGERKIT_PROVIDER_NAME,
} from 'src/constants/universal-identifiers';

export const REQUEST_TIMEOUT_MS = 60000;

export type JsonObject = Record<string, unknown>;

export type QuotaPool = {
  quota?: number;
  used?: number;
  remaining?: number;
  unit?: string;
  unlimited?: boolean;
  label?: string;
  resets_at?: string;
  actions_left?: number;
  cost_per_action?: number;
  credits_daily?: number;
  daily_actions?: number;
};

export type QuotaResponse = {
  allowed?: boolean;
  remaining?: number;
  quota?: number;
  used?: number;
  plan?: string;
  unlimited?: boolean;
  resets_at?: string;
  api_key_last4?: string;
  pools?: { api?: QuotaPool; dig?: QuotaPool };
};

export type Lead = Record<string, unknown>;

export class DiggerKitError extends Error {
  code: string;
  status: number;
  payload: unknown;

  constructor(
    message: string,
    code = '',
    status = 0,
    payload: unknown = null,
  ) {
    super(message);
    this.name = 'DiggerKitError';
    this.code = code;
    this.status = status;
    this.payload = payload;
  }
}

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export type DiggerKitConnection = {
  id: string;
  scope: string;
  accessToken: string;
};

// Workspace-shared key wins; otherwise the first personal one.
export const resolveConnection = async (): Promise<DiggerKitConnection> => {
  const connections = await listConnections({
    providerName: DIGGERKIT_PROVIDER_NAME,
  });

  const connection =
    connections.find((candidate) => candidate.scope === 'WORKSPACE') ??
    connections[0];

  if (!connection) {
    throw new DiggerKitError(
      'DiggerKit is not connected. Open Settings > Apps > DiggerKit, click Add connection and paste your GoldDigger API key.',
      'not_connected',
    );
  }

  const accessToken = connection.accessToken;

  if (typeof accessToken !== 'string' || accessToken.length === 0) {
    throw new DiggerKitError(
      'The DiggerKit connection has no API key. Reconnect it in Settings > Apps > DiggerKit.',
      'not_connected',
    );
  }

  return { id: connection.id, scope: connection.scope, accessToken };
};

export const diggerKitRequest = async <T = JsonObject>({
  method,
  path,
  body,
  apiKey,
  connectionId,
}: {
  method: 'GET' | 'POST';
  path: string;
  body?: JsonObject;
  apiKey: string;
  connectionId?: string;
}): Promise<T> => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;

  try {
    response = await fetch(DIGGERKIT_BASE_URL + path, {
      method,
      headers: {
        Accept: 'application/json',
        'X-API-KEY': apiKey,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    clearTimeout(timer);
    throw new DiggerKitError(
      'GoldDigger is unreachable: ' + errorMessage(error),
      'network_error',
    );
  }

  clearTimeout(timer);

  const text = await response.text();
  let data: unknown = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text.slice(0, 200) };
  }

  if (!response.ok) {
    const payload = data as { error?: string; message?: string };
    const serverMessage = String(payload?.error ?? payload?.message ?? '');

    if (response.status === 401 || response.status === 403) {
      if (connectionId !== undefined) {
        try {
          await reportConnectionAuthFailure({
            connectionId,
            reason:
              'GoldDigger rejected the stored API key (HTTP ' +
              response.status +
              '). Reconnect with a valid key.',
          });
        } catch {
          // The original rejection is the error worth surfacing.
        }
      }

      throw new DiggerKitError(
        serverMessage ||
          'The DiggerKit API key was rejected. Reconnect with a valid key.',
        'invalid_key',
        response.status,
        data,
      );
    }

    if (response.status === 402) {
      throw new DiggerKitError(
        serverMessage || 'Quota exhausted. It resets at 00:00 UTC.',
        'quota_exceeded',
        402,
        data,
      );
    }

    if (response.status === 429) {
      throw new DiggerKitError(
        serverMessage || 'Rate limited by GoldDigger. Retry later.',
        'rate_limited',
        429,
        data,
      );
    }

    throw new DiggerKitError(
      serverMessage || 'HTTP ' + response.status,
      'http_error',
      response.status,
      data,
    );
  }

  return data as T;
};

export const requestWithConnection = async <T = JsonObject>(
  method: 'GET' | 'POST',
  path: string,
  body?: JsonObject,
): Promise<T> => {
  const connection = await resolveConnection();

  return diggerKitRequest<T>({
    method,
    path,
    body,
    apiKey: connection.accessToken,
    connectionId: connection.id,
  });
};
