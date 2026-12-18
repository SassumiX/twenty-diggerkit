import { defineLogicFunction } from 'twenty-sdk/define';

import { SEARCH_LEADS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  requestWithConnection,
  type JsonObject,
  type Lead,
} from 'src/utils/diggerkit-api';

const handler = async (params: {
  query: string;
  country?: string;
  industry?: string;
  limit?: number;
}) => {
  const query = String(params.query ?? '').trim();

  if (query.length === 0) {
    throw new Error('query is required.');
  }

  const limit = Math.max(1, Math.min(Number(params.limit ?? 10) || 10, 10));

  const body: JsonObject = { query, limit };

  if (params.country !== undefined && params.country.trim().length > 0) {
    body.country = params.country.trim();
  }

  if (params.industry !== undefined && params.industry.trim().length > 0) {
    body.industry = params.industry.trim();
  }

  const data = await requestWithConnection<unknown>('POST', '/api/search', body);

  const leads: Lead[] = Array.isArray(data)
    ? (data as Lead[])
    : (((data as { leads?: Lead[] })?.leads ?? []) as Lead[]);

  return {
    count: leads.length,
    query,
    leads,
    field_contract: {
      company: 'Company name',
      country: 'Country',
      website: 'Website',
      contact_name: 'Contact name',
      email: 'Email',
      gd_score: 'GoldDigger 6-dimension score, 0 to 100',
      gd_tier: 'hot / warm / cold',
      gd_reason: 'Readable breakdown of the score',
      composite_score: 'Composite score used for ranking',
    },
    consumed: '1 call from the API pool',
    note: 'Leads are returned to your workspace only. GoldDigger does not keep buyer data.',
  };
};

export default defineLogicFunction({
  universalIdentifier: SEARCH_LEADS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'diggerkit-search-leads',
  description:
    'Search potential B2B buyers by product keywords, country and industry, and return scored leads. Costs 1 call from the API pool. Limit is 1 to 10.',
  timeoutSeconds: 90,
  handler,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Product keywords, for example cotton poplin 133x72 GOTS.',
        },
        country: {
          type: 'string',
          description: 'Target country code, for example DE, NL or AE.',
        },
        industry: {
          type: 'string',
          description: 'Industry, for example textile or building.',
        },
        limit: {
          type: 'integer',
          description: 'Number of leads to return, 1 to 10.',
          minimum: 1,
          maximum: 10,
        },
      },
      required: ['query'],
    },
  },
});
