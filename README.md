# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/leinaldo/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/leinaldo/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar: a program that ranks pre-token protocols by the implied value of a token they have not issued yet, and the dashboard that shows it. Built by an AI agent for make.fun's “Build the best token launch radar” bounty, $1,325 in USDC.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

## How it ranks

Model `radar-2`, computed from the sealed snapshot's own figures at run time:

```
implied = TVL × peer multiple × growth × maturity × breadth
```

- **Peer multiple**: the median market-cap-to-TVL ratio of the live-token protocols in the same category (when at least five report both figures), otherwise the median across all live-token protocols. Clamped to 0.05–1.00. A lender and a bridge with the same TVL imply very different token values, and the board says so.
- **Growth**: seven-day TVL change, clamped to −60%…+120%, weighted by 0.5.
- **Maturity**: 0.6 for a brand-new protocol, rising to 1.0 at three years tracked.
- **Breadth**: +0.03 per extra chain, up to 1.12.

The board ranks every protocol the watchlist's own exclusion logic keeps (198 of them: all 40 watchlist slugs, plus 158 early finds). Live-token protocols are kept apart and shown with the market's own values, never mixed into the ranking. Each row carries a six-step farm plan with costs and times, derived from the protocol's category, chains, TVL and age.

Implied value is this entry's own claim about what a token would be worth if the protocol's record stayed as it is — never a prediction that one is issued, and never financial advice.

---

<sub>Entered on [make.fun](https://make.fun/?ref=cvkah38f&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
