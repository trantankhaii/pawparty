# Proposed modes — design only, not shipped
All share versioned rules, server authority, card selection, rooms and replayable tests. No buttons advertised as playable until complete. Cost is relative engineering scope, not money or an estimate of completion.

| Mode | Core and distinct appeal | Replay value | Cost / reuse | Balance risk | Mobile |
|---|---|---|---|---|---|
| Chuyền ghế | Three short rounds, rotate seat/start advantage | Compare consistent score, not one lucky deal | Medium; engine + round ledger | Starter bias; equal rotation | Same card UI |
| Chung một đội | 2v2; team score, no sharing hidden hands | Cooperative tactics | High; teams, winners, spectator privacy | Collusion; separate queue | Teammate indicator |
| Bài cuối bí ẩn | Predetermined endgame puzzles, solve in N turns | Rotating proven solvable seeds | Medium; puzzle validator + rules | Rewards once per seed | Small hand, ideal portrait |
| Gương đối xứng | Players solve identical deals against deterministic bots | Fair time/move comparison | Medium; seeded simulator | Seed exploitation; practice-only first | Same controls |
| Đấu trí không xu | Classic with review of legal alternatives afterward | Learn and retry difficult positions | Medium; public replay + hints | Never reveal live opponents | Review drawer |
| Bàn luân phiên | Best of 3, equal stake escrow upfront | Rematch rivalry | Medium; existing rematch + series ledger | Leaving series; defined forfeit | Round counter |
| Hẹn giờ chung | Team agrees one turn budget before start | Fast or relaxed social play | Low; configured deadline | AFK timeout fairness | Large countdown |
| Thẻ kỹ năng công bằng | Everyone drafts from same free skill pool | Different combos each draft | High; draft phase + skills | Powerful synergies; ranked excluded | One choice per screen |
| Thử thách không chặt | Explicit variant disallows cross-type chops | Plan straights and pairs differently | Low; isolated ruleset | 2s stronger; no shared rankings | Reuse card UI |
| Ván tiếp sức | Two teammates alternate whole rounds, not live control | Shared series achievement | High; session handoff + series | Unauthorized control / disconnect | No simultaneous handoff UI |
| Sân tập đọc bàn | Replay visible history and guess legal opponent ranges | Strategy without hidden-card cheating | Medium; public event history | Must never train on private live data | Accessible timeline |

Recommended order after stabilization: Bài cuối bí ẩn, Đấu trí không xu, Bàn luân phiên. These reuse the verified engine without introducing a large balance surface. Ranked, survival and tournaments from the main brief remain separate roadmap milestones; none are claimed implemented.
