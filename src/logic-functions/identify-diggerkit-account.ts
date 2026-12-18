import { defineLogicFunction } from 'twenty-sdk/define';

import {
  DIGGERKIT_BASE_URL,
  IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

type IdentifyAccountPayload = {
  connectionProviderId: string;
  connectionProviderName: string;
  accessToken: string;
  idToken?: string;
};

type IdentifyAccountQuota = {
  plan?: string;
  api_key_last4?: string;
};

// Runs before the pasted key is saved: one call to the quota endpoint both
// validates the key and names the connection.
const handler = async (payload: IdentifyAccountPayload) => {
  const response = await fetch(DIGGERKIT_BASE_URL + '/api/quota', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      'X-API-KEY': payload.accessToken,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error(
      'GoldDigger rejected this API key. Copy a valid key from your GoldDigger dashboard and try again.',
    );
  }

  if (!response.ok) {
    throw new Error(
      'GoldDigger quota check failed with HTTP ' + response.status + '.',
    );
  }

  const quota = (await response.json()) as IdentifyAccountQuota;
  const last4 = quota.api_key_last4 ?? '';
  const handle = last4.length > 0 ? '****' + last4 : 'DiggerKit';
  const plan = quota.plan ?? 'unknown';

  // A GoldDigger key can be regenerated, so it is not a stable account id:
  // opting out keeps reconnects working after a key rotation.
  return {
    externalAccountId: null,
    handle,
    name: 'DiggerKit ' + plan + ' ' + handle,
  };
};

export default defineLogicFunction({
  universalIdentifier: IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'identify-diggerkit-account',
  description: 'Validates the pasted GoldDigger API key and names the connection.',
  timeoutSeconds: 10,
  handler,
});
