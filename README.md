# AimKind

**When is a tap on 6 really a 5?** Try the near miss, reverse the pointing offset, and decide which costs more, a wrong suggestion or another request to choose.

## Run the lab

1. Download this repository as a ZIP and extract it. Keep the HTML, CSS and both JavaScript files in the same directory.
2. Open **index.html** in a current desktop browser. No install, server, account, network, external fonts or API keys are needed.
3. Choose **Load example & replay a miss**. The dashed key was the prompt (5), the red dot landed closer to 6, and the highlighted key is the *next* prompt. Choose **Try a direction change** to see the model stop. The example buttons replace the current session.
4. Use **Clear & restart** for 18 pointer taps, two per key. Tap the prompted number naturally. Subsequent taps compare the learned suggestion with the nearest key. No key is ever activated. “Ask” means the model declined. The intended key comes from the practice prompt.
5. Keyboard users can tab to the example buttons or skip directly to the replay. Use the arrow keys on the slider. The slider changes replay only. Live practice stays at 90%. Personal calibration requires a pointer.

## What learns

In model.js, nine fixed centers share the sample mean and population covariance of the labeled pointing errors. Both diagonal entries get 0.01 in squared key-spacing units to keep the matrix invertible. The predictor takes a coordinate, the fitted model and a threshold. It scores equal-prior Gaussian likelihoods, subtracting the minimum squared Mahalanobis distance before exponentiation. It declines above a minimum squared distance of 9 or below a maximum normalized likelihood of 0.90. Relative fit can be high even if the model is wrong.

The parameters stay frozen. After each decision, the prompt is revealed to the detector. Two adjacent, non-overlapping groups of four errors must both move more than half a key away from the training offset, with cosine similarity above 0.75. This eight-tap window slides by one. A pause persists until reset. The triggering attempt counts.

## Reproduce

With Node.js 18+ run `node verify.cjs`. No dependencies. The script checks degenerate calibration, rejection, label timing, the threshold sweep and outcome counts. All results below are synthetic. No participant data is bundled.

| Demo, 180 taps each | Nearest errors | Offset-only errors | Suggested correctly | Suggested wrongly | Declined |
|---|---:|---:|---:|---:|---:|
| Stable | 25 | 0 | 177 | 0 | 3 |
| Scatter | 50 | 33 | 121 | 19 | 40 |
| Reversal | 40 | 61 | 88 | 3 | 89 |

The first two methods always choose. Offset-only subtracts the mean error before finding the nearest center. The reversal starts after tap 90. The detector pauses after tap 96. Suppressing that pause produces 43 wrong suggestions. With the pause, 3 wrong plus 89 declined equals 92 possible interventions. This exceeds the 40 nearest-key errors under equal costs. In this example, a wrong suggestion would need to cost more than 89/37 times as much as asking before the model beats nearest-key under that simple cost function.

### Sensitivity to random inputs

The generator adds Box–Muller noise to a balanced cycle of targets. Calibration uses 18 points with offset (+0.36, −0.13) and per-axis standard deviation 0.18. Scatter increases test noise to 0.32. Reversal changes the offset to (−0.42, +0.16) halfway through. A smaller change moves to (+0.04, −0.13). The three visible scenarios informed design. In 100 additional development runs (base seeds 10000 + 7i), raising the shift cutoff from 0.34 to 0.50 reduced scatter-only pauses from 34 to 3.

The following test uses separate seeds (90000 + 11i for i from 0 to 99), refitting every session. Each row contains 100 sessions of 180 test taps from the same simulator. Ungated keeps both rejection rules but disables persistent pauses.

| Scenario | Nearest errors | Offset errors | Correct | Wrong | Declined | Ungated wrong | Sessions paused |
|---|---:|---:|---:|---:|---:|---:|---:|
| Stable | 2820 | 175 | 17238 | 51 | 711 | 51 | 0 |
| Scatter | 5363 | 2739 | 12425 | 1363 | 4212 | 1363 | 1 |
| Reversal | 3482 | 5958 | 8680 | 316 | 9004 | 4017 | 100 |
| Smaller change | 1637 | 999 | 15087 | 348 | 2565 | 386 | 10 |

## Limits, privacy and next test

The simulation allows coordinates beyond the board. Practice sees only releases inside the padded board. A prompt can mislabel a misunderstood task. Shared offsets can fail for asymmetric reach, changing devices and fatigue. The pause misses many small changes. A real keypad would need explicit correction feedback. The next test should compare larger static keys with both kinds of correction, measuring effort and preferences with consenting participants. No human trial, medical benefit or typing speed improvement is claimed.

Coordinates stay in tab memory. There is no storage, telemetry or external inference. Clear to discard the session. Avoid entering private numbers. This is an accessibility experiment with a fixed practice sequence.

**AI disclosure.** OpenAI ChatGPT / Codex generated the concept, interface, model implementation, synthetic examples, checks and explanatory material for this individual AI for Humanity entry. All demo data comes from the included generator or the single scripted near miss. The model that makes suggestions is trained locally.
