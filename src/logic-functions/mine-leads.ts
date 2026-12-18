import { defineLogicFunction } from 'twenty-sdk/define';

import { MINE_LEADS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  diggerKitRequest,
  resolveConnection,
  type JsonObject,
  type Lead,
} from 'src/utils/diggerkit-api';

const handler = async (params: {
  query: string;
  country?: string;
  industry?: string;
  tier?: string;
  limit?: number;
}) => {
  const query = String(params.query ?? '').trim();

  if (query.length === 0) {
    throw new Error('query is required.');
  }

  const tier = String(params.tier ?? 'C+').toUpperCase() === 'C' ? 'C' : 'C+';
  const tierMax = tier === 'C' ? 8 : 15;
  const limit = Math.max(
    3,
    Math.min(Number(params.limit ?? tierMax) || tierMax, 20),
  );

  const connection = await resolveConnection();

  // The mining endpoint reads the credential from the body as well as the
  // header: both are required.
  const body: JsonObject = {
    key: connection.accessToken,
    query,
    limit,
    tier,
  };

  if (params.country !== undefined && params.country.trim().length > 0) {
    body.country = params.country.trim();
  }

  if (params.industry !== undefined && params.industry.trim().length > 0) {
    body.industry = params.industry.trim();
  }

  const data = await diggerKitRequest<{
    leads?: Lead[];
    tier?: string;
    tier_label?: string;
    query?: string;
    saved?: number;
    with_email?: number;
    hot?: number;
    dig_actions_left?: number;
  }>({
    method: 'POST',
    path: '/api/diggerkit/mine',
    body,
    apiKey: connection.accessToken,
    connectionId: connection.id,
  });

  const leads: Lead[] = Array.isArray(data) ? (data as Lead[]) : (data?.leads ?? []);

  return {
    count: leads.length,
    tier: data?.tier ?? tier,
    tier_label: data?.tier_label ?? '',
    query: data?.query ?? query,
    saved: data?.saved ?? leads.length,
    with_email: data?.with_email ?? 0,
    hot: data?.hot ?? 0,
    leads,
    field_contract: {
      company: 'Company name',
      website: 'Website',
      email: 'Email',
      phone: 'Phone (C+ only)',
      contact_name: 'Contact name (C+ only)',
      country: 'Country',
      industry: 'Industry',
      score: 'DiggerKit C+ intent score, 0 to 100',
    },
    consumed:
      '1 mining action from the mining pool (10 credits), separate from the API pool',
    actions_left: data?.dig_actions_left,
    note: 'Results are stored in your own lead pool. GoldDigger does not keep buyer data.',
  };
};

export default defineLogicFunction({
  universalIdentifier: MINE_LEADS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'diggerkit-mine-leads',
  description:
    'Run a DiggerKit C or C+ mining action: find potential buyers by product keywords, country and industry, store them in your own lead pool and return them. Costs 1 mining action (10 credits) from the mining pool. C returns up to 8 leads, C+ up to 15 with phone, contact and intent score.',
  timeoutSeconds: 180,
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
          description: 'Target country, for example Germany or DE.',
        },
        industry: {
          type: 'string',
          description: 'Industry, for example textile or building.',
        },
        tier: {
          type: 'string',
          description: 'C for basic, C+ for enhanced.',
          enum: ['C', 'C+'],
        },
        limit: {
          type: 'integer',
          description: 'Number of leads to return. C allows 8, C+ allows 15.',
          minimum: 3,
          maximum: 20,
        },
      },
      required: ['query'],
    },
  },
});
