# Paw Party — Game Mode Portfolio V2

## Prioritization
Scores 1–5: F fun, U uniqueness, D depth, R replay, M mobile, C code reuse. Cost and Balance are risks (5=expensive/high risk). Scores are hypotheses, not user research.

| Mode | F | U | D | R | M | C | Cost | Balance | Priority |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Thần bài đại chiến | 5 | 4 | 5 | 5 | 4 | 5 | 3 | 5 | Existing skill mode, balance audit |
| Bão bài hỗn loạn | 5 | 4 | 3 | 5 | 5 | 4 | 3 | 4 | After stable core |
| Truy nã Thần bài | 5 | 4 | 4 | 5 | 5 | 4 | 4 | 3 | First new PvE candidate |
| Hành trình cao bồi | 5 | 5 | 5 | 5 | 4 | 3 | 5 | 4 | Later |
| Liên minh 2v2 | 4 | 4 | 5 | 4 | 4 | 4 | 4 | 5 | Later |
| Đấu trường siêu tốc | 4 | 2 | 3 | 5 | 5 | 5 | 2 | 3 | First low-cost candidate |
| Phòng luật dị | 4 | 3 | 4 | 5 | 4 | 4 | 4 | 5 | Later |
| Thử thách thế bài | 4 | 4 | 5 | 5 | 5 | 5 | 3 | 2 | First offline candidate |
| Giải đấu quán bar | 5 | 3 | 4 | 5 | 4 | 3 | 5 | 4 | Later |
| Săn kho báu | 4 | 3 | 3 | 5 | 5 | 4 | 3 | 3 | Later |
| Đấu trường sinh tồn | 4 | 3 | 4 | 5 | 4 | 3 | 5 | 4 | Later |
| Party Challenge | 5 | 4 | 3 | 5 | 5 | 3 | 4 | 3 | Later |

## Five original mechanics
1. **Lá bài nhân chứng** — a public card is revealed at each trick reset; legal move choices gain an optional transparent side objective.
2. **Bàn xoay danh vọng** — player seats rotate visually between rounds without changing actual seat identity or hidden cards.
3. **Tín hiệu đồng đội** — 2v2 teammates can spend one public token to send one of three fixed non-card-revealing signals.
4. **Khoảnh khắc cao bồi** — optional short reaction challenge after a fully settled trick; only cosmetic XP, never changes legal play.
5. **Lời nguyền công khai** — one seeded, disclosed rule modifier applies equally to all players for exactly one round.

All five are **concepts** and must not be presented as selectable shipped modes. First mode to prototype should be an offline, solver-verified **Thử thách thế bài**, reusing TLMN without duplicating rules. No new mode was shipped in the first V2 code change.


## V10 implemented — Thử thách thế bài (2026-11-13)
The first genuinely new playable mode is now implemented on feature branch `feature/studio-stabilization-20261111`: five deterministic, replayable single-player puzzles, with independent threats from a unique 52-card deck, click-to-select hand, progression unlock, retry, tier labels and solver-backed hints. Every move uses `TLMN.choices` / `TLMN.beats`; `puzzle-core-test.cjs` verifies solvability, card uniqueness, invalid-play rejection and intentionally losing alternatives in advanced stages. `puzzle.js` provides the real browser UI. No fabricated online opponents, XP, coins, server rewards, ranked ladder or persistence to a player account is claimed; local chapter progress uses localStorage. Existing online modes remain existing modes, merely surfaced from the lobby. Other concepts above are still concepts.
