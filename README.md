# The World Today — Saturday 5 December 2026

[![make.fun bounty](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/kongkong070/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/kongkong070/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205)

A pure-code front page summing up the world's news of Saturday 5 December
2026 in one 1024x1024 PNG. `main.ts` (Node 22, standard library only, no
network) draws six stories with a hand-built bitmap font and icon set, then
encodes the PNG itself. Output is deterministic: two runs write identical
bytes.

The six stories:

1. Russian strikes kill 25 in Kyiv; Germany's embassy damaged, Berlin
   summons Russia's envoy.
2. Fire kills five at Russia's Sarov nuclear research centre; officials
   say no radiation risk.
3. Kim Jong Un in China for his first state visit, meeting Xi Jinping.
4. Winter rains flood Gaza displacement camps.
5. WMO: a supersized El Nino persists into 2027.
6. World chess title: Gukesh held to a draw by Sindarov, who keeps his
   two-point lead.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
