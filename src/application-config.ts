import { defineApplication } from 'twenty-sdk/define';

import {
  APP_DESCRIPTION,
  APP_DISPLAY_NAME,
  APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineApplication({
  universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  displayName: APP_DISPLAY_NAME,
  description: APP_DESCRIPTION,
  logo: 'public/diggerkit-logo.svg',
  author: 'GoldDigger',
  category: 'Productivity',
  websiteUrl: 'https://golddigger.gold',
  emailSupport: 'factorihub@outlook.com',
  issueReportUrl: 'https://github.com/SassumiX/twenty-diggerkit/issues',
});
