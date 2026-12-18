import { defineLogicFunction } from 'twenty-sdk/define';

import { CHECK_ANSWERABLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  errorMessage,
  requestWithConnection,
  type QuotaResponse,
} from 'src/utils/diggerkit-api';

const handler = async (params: { query: string; limit?: number }) => {
  const query = String(params.query ?? '').trim();
  const requested = Math.max(1, Number(params.limit ?? 10) || 10);

  const blockers: string[] = [];
  const checks: Record<string, unknown> = {};

  try {
    const quota = await requestWithConnection<QuotaResponse>(
      'GET',
      '/api/quota',
    );

    checks.quota = {
      ok: quota.allowed === true,
      remaining: quota.remaining,
      quota: quota.quota,
      plan: quota.plan,
    };

    if (quota.allowed !== true) {
      blockers.push('Quota is exhausted for today.');
    } else if ((quota.remaining ?? 0) < 1) {
      blockers.push('Not enough quota left for one search.');
    }
  } catch (error) {
    checks.quota = { ok: false, reason: errorMessage(error) };
    blockers.push('Quota cannot be read: ' + errorMessage(error));
  }

  const answerable = blockers.length === 0;

  return {
    answerable,
    query,
    requested,
    checks,
    blockers,
    advice: answerable
      ? 'Go ahead: up to ' + requested + ' leads, 1 API call.'
      : 'Resolve the blockers first, otherwise the call only wastes quota.',
    note: 'Pre-check only: consumes nothing.',
  };
};

export default defineLogicFunction({
  universalIdentifier: CHECK_ANSWERABLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'diggerkit-check-answerable',
  description:
    'Tell whether the current quota and configuration can support a mining request before spending quota on it.',
  timeoutSeconds: 30,
  handler,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The product keywords you plan to mine.',
        },
        limit: {
          type: 'integer',
          description: 'How many leads you plan to request.',
          minimum: 1,
          maximum: 10,
        },
      },
      required: ['query'],
    },
  },
});
