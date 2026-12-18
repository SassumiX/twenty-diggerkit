import { defineConnectionProvider } from 'twenty-sdk/define';

import {
  DIGGERKIT_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  DIGGERKIT_PROVIDER_NAME,
  IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: DIGGERKIT_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: DIGGERKIT_PROVIDER_NAME,
  displayName: 'DiggerKit',
  logo: 'public/diggerkit-logo.svg',
  type: 'api-key',
  scope: 'WORKSPACE',
  identifyAccountLogicFunctionUniversalIdentifier:
    IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
});
