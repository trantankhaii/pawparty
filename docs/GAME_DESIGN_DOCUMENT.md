# Paw Party game design
## Product
Social, first-person animal card game. Coins are non-redeemable game points. Preserve playable existing content; do not sell ranked advantages or add payments.
## Existing compatibility ruleset: pawparty-legacy-v1
4 seats, 13 cards. IDs 0–51: rank 3..A,2, suits spade/club/diamond/heart.
First deal: holder of 3 spades opens with that card. Rematch winner opens any legal set.
Singles, pairs, triples, straights (3+, no 2), quads, 3/4 consecutive pairs.
Same shape and size compares highest card; 3 pairs cuts one 2; quad cuts single/pair 2 or 3 pairs; 4 pairs cuts single/pair 2, quad, 3 pairs and may interrupt out of turn, including after pass.
Pass forfeits current trick; last player opens when all others pass.
Instant: four 2s, 13 distinct ranks, >=6 pairs (quad counts as two), 5 consecutive pair ranks. Multiple instant hands: lowest seat wins. Every deal must use same check in bot and online.
First empty hand ends match. Four stakes reserved, winner receives pot; net +3 stakes / -1 stake. No thoi/cong/chop penalties in compatibility mode.
## Boundaries
Classic disables skills. Skill mode uses catalog and server inventory. Boxing skips next turn; water removes one opponent card except last; swaps conserve physical cards. No new skill semantic changes this cycle.
## Future rules
2–4 seats, optional thoi/cong, instant variants and scoring require explicit ruleset ID stored on room and tests. Never silently change active matches.
## Experience
Keep card selection authoritative to latest hand, visible errors and private peek results. Offline practice must use separate nonpersistent points, never award server currency. Online retains Facebook policy.
