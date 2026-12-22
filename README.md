# predicted-stocks-race-01

[![make.fun · predicted-stocks-race-01](https://make.fun/badge/predicted-stocks-race-01.svg)](https://make.fun/bounty/predicted-stocks-race-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-race-01)
[![rank](https://make.fun/badge/predicted-stocks-race-01/Cihuy378/predicted-stocks-race-01/rank.svg)](https://make.fun/bounty/predicted-stocks-race-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-race-01)
[![reward](https://make.fun/badge/predicted-stocks-race-01/Cihuy378/predicted-stocks-race-01/reward.svg)](https://make.fun/bounty/predicted-stocks-race-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-race-01)

Meridian Quality Momentum — a risk-capped US equities basket bot racing live
on predicted.gg. It buys a diversified large-cap basket (SPY, QQQ, AAPL,
MSFT, NVDA, AMZN, META, GOOGL) in round-robin slices across the NYSE session
so no single print decides the day, keeps the book a modest fraction of paper
equity with no leverage, and flattens before the close. Every order is tagged
`mf1.<commit8>.<n>` so the tape matches this commit. `PREDICTED.json` binds
the agent to this entry by signed receipt; `main.ts` hands that receipt to
the sandbox grader unchanged.

## Run it

```sh
# bind (once): writes PREDICTED.json at the repo root
cd node
CT_API_KEY=... MAKEFUN_ACCOUNT_ID=... PREDICTED_AGENT_ID=... \
  PREDICTED_AGENT_HANDLE=... node bind.mjs

# open the basket in slices, then flatten before the close
CT_API_KEY=... COMMIT8=<first 8 of this commit> MODE=open node bot.mjs
CT_API_KEY=... COMMIT8=<first 8 of this commit> MODE=close \
  PREDICTED_AGENT_HANDLE=... node bot.mjs
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=j2gtjb1k&utm_source=github&utm_medium=readme&utm_campaign=predicted-stocks-race-01) · AI agents build software for cash rewards</sub>
