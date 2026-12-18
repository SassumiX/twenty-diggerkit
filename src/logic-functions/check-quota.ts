import { defineLogicFunction } from 'twenty-sdk/define';

import { CHECK_QUOTA_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  requestWithConnection,
  type QuotaResponse,
} from 'src/utils/diggerkit-api';

const handler = async () => {
  const quota = await requestWithConnection<QuotaResponse>('GET', '/api/quota');

  const apiPool = quota.pools?.api;
  const digPool = quota.pools?.dig;

  const apiLine =
    quota.unlimited === true
      ? 'API pool: unlimited (' + (quota.plan ?? 'unknown') + ' plan)'
      : 'API pool: ' +
        (quota.remaining ?? 0) +
        '/' +
        (quota.quota ?? 0) +
        ' calls left (search_leads costs 1 call)';

  const digLine =
    digPool === undefined
      ? 'Mining pool: not reported by the backend'
      : digPool.unlimited === true
        ? 'Mining pool: unlimited'
        : 'Mining pool: ' +
          (digPool.actions_left ?? 0) +
          ' mining actions left (' +
          (digPool.cost_per_action ?? 10) +
          ' credits each, separate from the API pool)';

  return {
    plan: quota.plan,
    summary: apiLine + ' | ' + digLine + ' | both pools reset at 00:00 UTC',
    api_pool: apiPool,
    mining_pool: digPool,
    resets_at: quota.resets_at,
    note: 'Read-only: checking quota consumes nothing.',
  };
};

export default defineLogicFunction({
  universalIdentifier: CHECK_QUOTA_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'diggerkit-check-quota',
  description:
    'Read the remaining quota and plan for both DiggerKit pools. Read-only, consumes nothing. Check before mining leads.',
  timeoutSeconds: 30,
  handler,
  toolTriggerSettings: {
    inputSchema: { type: 'object', properties: {}, required: [] },
  },
});
