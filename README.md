# Ledger Radar (token-radar-01)

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/YIYI663-netizen/token-radar-v3/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/YIYI663-netizen/token-radar-v3/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token protocol radar fitted entirely from the sealed DefiLlama snapshot at run time.

- **758 accounted**: 198 pre-token products ranked, 244 launched peers as evidence,
  316 set aside as not-a-product (wrapped/staked/bridged/exchange/versioned rows).
- **Value if launched**: Huber size curve, log mcap on log TVL over 92 launched mcap
  peers (slope ~0.43: implied multiple falls with size).
- **Peer odds**: logistic fit of "already carries a token" on 442 product peers.
- **Rank key**: expected value = value x odds. Bootstrap rank ranges from 200 refits.
- **Validation computed, not asserted**: 5-fold out-of-fold and walk-forward for both
  models; every extra value term kept only if it improves both held-out tests.
- **Farm plans**: costed steps with capital, gas, hours, pro-rata expected reward,
  T-bill carry hurdle and net $/hour verdicts, assumptions stated on the page.

Run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>`
(Node 22+, standard library only, no network.)
