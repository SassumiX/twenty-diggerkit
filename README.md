# DiggerKit for Twenty

DiggerKit gives the AI in your Twenty workspace five read-only tools to check
quota and mine B2B buyers, using your own GoldDigger API key. No token is
provided by us, no buyer data is kept by us.

## What you get

| Tool | What it does | Cost |
| --- | --- | --- |
| diggerkit-check-readiness | Connection, API key, backend and quota check in one call | free |
| diggerkit-check-quota | Remaining quota and plan for both pools | free |
| diggerkit-check-answerable | Tells whether a mining request can run before you spend quota | free |
| diggerkit-search-leads | Search buyers by product keywords, country and industry | 1 API call |
| diggerkit-mine-leads | DiggerKit C or C+ mining action, stored in your own lead pool | 1 mining action |

## Connect your key

1. Open Settings, then Apps, then DiggerKit.
2. Click Add connection and paste your GoldDigger API key (gds_ for suppliers,
   gdb_ for buyers). The key is validated before it is saved and is stored
   encrypted by Twenty.
3. Ask the AI to run diggerkit-check-readiness.

Keys are issued in your GoldDigger dashboard: https://golddigger.gold/dashboard.html

## Two quota pools, do not mix them

- API pool: diggerkit-search-leads costs 1 call.
- Mining pool: diggerkit-mine-leads costs 10 credits per action.
- The pools do not share quota. Both reset at 00:00 UTC.

## Boundaries

- GoldDigger does not hold buyer data. Leads are returned to your workspace.
- Agent tokens are yours: we do not provide Claude, OpenAI or DeepSeek tokens.
- The tools are read-only: they never send email or write CRM records.

## Support

- Website: https://golddigger.gold
- Email: factorihub@outlook.com
- Issues: https://github.com/SassumiX/twenty-diggerkit/issues

Golddigger distillation service. ICP filing: 浙ICP备2026078906号-1.
