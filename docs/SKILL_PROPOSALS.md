# Proposed skill backlog — specifications, not implemented tests
These 20 proposals are not in shop or gameplay. Before each ships: add data definition, server validation, animation/sound, unit tests below and combination tests. No ranked use. Default budget proposal: 3 energy per match, no replenishment; each effect once/match, only own turn after first opening unless stated. “Shield” below is the proposed shield skill, not an existing mechanic. State must never disclose private cards.

| Skill / rarity / cost | Exact effect and condition | Visual / sound | Interaction and counter | Risk | Required tests (pending) |
|---|---|---|---|---|---|
| Lá chắn / C / 1 | Cancel next targeted hostile skill before next own turn | Bubble / pop | Blocks one swap, boxing or water; attackers can wait | Medium | expiry, once only, no energy double debit |
| Áo mưa / D / 1 | Cancel one water removal this trick | Umbrella / drip | Water only; boxing bypasses | Low | no card lost, expiry, other skills unaffected |
| Giày vững / C / 1 | Remove one existing skip token on self | Foot stomp / thud | Counters boxing; no immunity afterward | Medium | max one token, zero-token rejection |
| Găng mềm / D / 1 | Next boxing gives visual feedback only | Plush glove / squeak | Like shield but boxing only | Low | no skip, water unchanged |
| Khóa túi / C / 1 | Prevent one swap involving self until next turn | Padlock / click | Stops secret swap and transform; water bypasses | Medium | both swap paths atomic, no duplicate cards |
| Kính mờ / C / 1 | Deny next peek against self until next turn | Fog / puff | Peek consumes opposing use only under documented rule | Medium | no reveal payload, no hidden event leak |
| Đồng hồ cát / D / 1 | Add 5 seconds to own live deadline, once | Sand / tick | No effect after deadline processed | Low | stale-revision reject, timeout race |
| Chuông nhắc / D / 0 | Play opt-in turn reminder for self, no game change | Bell / ding | Respects mute and reduced effects | Low | no state/coin mutation, rate limit |
| Kẹp bài / D / 0 | Save one local candidate group for own next turn | Clip / tap | Revalidate after swap or water | Low | cannot submit missing card |
| Sổ tay / D / 0 | Show ranks of publicly played cards only | Notebook / page | Never includes hidden/discard-self cards | Low | public-source-only, spectator parity |
| Đèn sân khấu / D / 0 | Cosmetic spotlight on target for 1 second | Light / chime | Reduced motion disables camera movement | Low | no turn or hand mutation, spam cap |
| Bóng bay / D / 0 | Target receives optional balloon animation | Balloon / pop | Mute-effects setting suppresses it | Low | effect count bounded, target valid |
| Còi nghỉ / C / 2 | Propose 15-second pause; all seats must accept | Pause sign / whistle | Anyone may reject; one proposal/match | High | vote expiry, frozen deadline, reconnect |
| Đổi gió / B / 2 | Offer chosen card trade; target must consent and choose theirs | Two cards / swish | Lock bag blocks; declined trade changes nothing | High | consent binding, atomic swap, timeout |
| Bắt tay / D / 0 | Mutual cosmetic handshake | Hands / clap | No inventory or stake consequence | Low | both consent, no arbitrary messaging |
| Gương nước / B / 2 | First water attack canceled; no reflected damage | Mirror / splash | Consumes water use and shield once | Medium | no recursive effect, conservation |
| Dấu chân / C / 1 | Announce which public skill last affected self | Footprints / tap | No identity of secretly held cards | Low | data from own receipt only |
| Hòa nhịp / C / 1 | Trade 5 seconds of own turn to refill ally timer by 5, team mode only | Metronome / tick | Neither timer may exceed configured cap | High | team membership, no negative deadline |
| Niêm phong / B / 2 | Self cannot use or receive hostile skills until next own turn | Seal / stamp | Symmetric restriction, not global silence | Medium | own activation blocked, expiry |
| Pháo giấy / D / 0 | Unique cosmetic celebration after server confirms win | Confetti / cheer | Reduced-effects fallback | Low | winner validation, bounded particles |

Combination matrix to implement before release: shield + water, shield + swap, lock + transform, boxing + giày vững, niêm phong + outgoing skill, pause + timeout, trade + opponent disconnect. Rejection must preserve hands, energy and cooldown. Avoid inventing effects that generate duplicate cards or guarantee a win.
