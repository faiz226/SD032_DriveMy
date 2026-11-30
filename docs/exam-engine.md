# Exam engine: question bank v2, mock realism, daily streak

For the UI work that wires these up. Data and services only; no UI here.

## The real KPP01 (checked 30 Nov 2026)

| Test | Questions | Time | Pass |
|---|---|---|---|
| KPP01 Gabungan (car + motorcycle, since Aug 2025) | 70 | 75 min | 56/70 |
| Single-class KPP01 (older) | 50 | 45 min | 42/50 |

`MOCK_TOTAL_QUESTIONS = 70`, `MOCK_TIME_LIMIT = 4500` and `MOCK_PASS_MARK = 56` in `src/lib/constants.ts` already
match. The combined test includes motorcycle content, so the bank now has motorcycle questions (topic `motorcycle`).
Sources: Paultan, 21 Apr 2025 (combined module from 1 Aug 2025); kpped.com and open-exam-prep.com (70 / 1 h 15 min /
56, citing JPJ's KPP Gabungan FAQ). The official JPJ FAQ could not be fetched directly; confirm there before release.

## Question bank v2

- 242 new practice questions (EN + BM, four options, explanation, `topic` tag):
  - 112 sign questions built from the official Commons sign files;
  - 130 hand-written from the KPP syllabus topics (`scripts/questions-bank-v2-{a,b,c}.js`).
- 603 unique questions in total (road signs 169, traffic rules 273, safety 161).
- New practice sets: `quiz-v2-signs-N`, `quiz-v2-rules-N`, `quiz-v2-safety-N` (15 each). They are in the practice view,
  so `fetchQuizQuestions()` returns them; filter by `category` or `topic`.
- Rebuild with `npx tsx scripts/build-question-bank-v2.ts`. It writes the migration
  `supabase/migrations/20261130000100_question_bank_v2.sql` and `scripts/questions-bank-v2.generated.json`.
- Audit: `src/services/question-bank-v2.audit.test.ts` checks counts per tag, duplicates, sign files and credits, and
  the mocks.

### `image_url` (finding 17)

Every question row already carries `image_url`: an official sign file path (`/signs/<16-hex>.svg|png`) or `null`. It
is returned by both `fetchQuizQuestions()` and `fetchMockQuestionsBySet()`. Render the image above the question when it
is set. All 169 road-sign questions in the bank have one. Never draw a sign: list any question that needs an image and it
will be added from `docs/sign-sources.md`.

## Mock realism (finding 16)

- Combined mocks per class: `mock-{da,d}-combined-1..8` (`MOCK_COMBINED_SET_COUNT = 8`).
  - Sets 3–8 are new. Each has a different, uneven topic mix (road signs 16–27, rules 25–39, safety 10–26) in random
    order, never grouped by topic.
  - Sets 1–2 are the older sets, ordered by topic.
- `randomMockSetId(track, MOCK_COMBINED_SET_COUNT)` in `src/lib/exam/scoring.ts` picks a set at random. Use it for a
  "Start a mock" button instead of a fixed set 1.
- `shuffleQuestionOrder(questions)` shuffles the order for an attempt. Call it once when an attempt starts, and keep
  that order for a resumed attempt: `useExamSession` resumes only when `questionIds` match in the same order.
- Grading: the server now accepts `mock-(da|d)-combined-<n>`. The pass mark stays 56 for combined sets.

## Daily practice streak

Service: `src/services/daily.service.ts`. Pure logic: `src/lib/exam/daily.ts`.

```ts
const qs = await fetchDailyQuestions();   // KppQuestion[], 5 per Malaysian day, same for everyone, key included
await recordDailyPractice(score);         // 0..5; queued in localStorage when offline
const { current, best, doneToday } = await fetchStreak();
```

- Storage: table `daily_practice` (one row per learner per day, best score kept). Learners can only read their own
  rows. Writes go only through `record_daily_practice(p_score)`, which stamps the server's Malaysia date, so changing
  the device clock cannot fake a streak. pgTAP: `supabase/tests/daily_practice_test.sql`.
- A streak stays "alive" until the end of today: `current` counts up to yesterday when today isn't done yet.
- Offline: a finished set counts on the device straight away and is sent on the next `fetchStreak()` the same day. A
  set queued on an earlier day can't be back-dated on the server, so it counts on that device only.
