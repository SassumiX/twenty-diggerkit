import { defineLogicFunction } from 'twenty-sdk/define';

import { CHECK_READINESS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  diggerKitRequest,
  errorMessage,
  resolveConnection,
  type QuotaResponse,
} from 'src/utils/diggerkit-api';

const handler = async () => {
  const blockers: string[] = [];
  const checks: Record<string, unknown> = {};

  let connection: Awaited<ReturnType<typeof resolveConnection>> | null = null;

  try {
    connection = await resolveConnection();
    checks.connection = { ok: true, scope: connection.scope };
  } catch (error) {
    const message = errorMessage(error);
    checks.connection = { ok: false, reason: message };
    blockers.push(message);

    return { ready: false, checks, blockers };
  }

  try {
    const health = await diggerKitRequest<{
      status?: string;
      service?: string;
      version?: string;
    }>({
      method: 'GET',
      path: '/api/health',
      apiKey: connection.accessToken,
    });

    checks.backend = {
      ok: health.status === 'ok',
      service: health.service,
      version: health.version,
    };

    if (health.status !== 'ok') {
      blockers.push('GoldDigger backend is not healthy.');
    }
  } catch (error) {
    checks.backend = { ok: false, reason: errorMessage(error) };
    blockers.push('GoldDigger backend unreachable: ' + errorMessage(error));
  }

  try {
    const quota = await diggerKitRequest<QuotaResponse>({
      method: 'GET',
      path: '/api/quota',
      apiKey: connection.accessToken,
      connectionId: connection.id,
    });

    checks.quota = {
      ok: quota.allowed === true,
      plan: quota.plan,
      remaining: quota.remaining,
      quota: quota.quota,
    };

    if (quota.allowed !== true) {
      blockers.push('Quota is exhausted for today. It resets at 00:00 UTC.');
    }
  } catch (error) {
    checks.quota = { ok: false, reason: errorMessage(error) };
    blockers.push('Quota cannot be read: ' + errorMessage(error));
  }

  return { ready: blockers.length === 0, checks, blockers };
};

export default defineLogicFunction({
  universalIdentifier: CHECK_READINESS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'diggerkit-check-readiness',
  description:
    'Check that DiggerKit is connected, the API key works, the GoldDigger backend answers and quota is available. Call this before mining leads.',
  timeoutSeconds: 30,
  handler,
  toolTriggerSettings: {
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
});
