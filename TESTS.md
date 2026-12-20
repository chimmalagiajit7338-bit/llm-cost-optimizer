# TESTS.md

## Automated Test Suite

The project uses **Vitest** for automated testing.

### Run the tests

Run the following command from the project root:

```bash
npm test
```

### Test files and coverage

#### 1. `src/engine/costCalculator.test.ts`

**6 tests**

| Test | What it verifies |
|---|---|
| Calculates monthly input tokens | Correct monthly input-token calculation |
| Calculates monthly output tokens | Correct monthly output-token calculation |
| Calculates input cost correctly | Correct input-token pricing |
| Calculates output cost correctly | Correct output-token pricing |
| Calculates total monthly cost correctly | Correct combined input and output cost |
| Returns zero cost for zero requests | Handles zero-request workloads |

#### 2. `src/engine/optimizationEngine.test.ts`

**31 tests**

| Test | What it verifies |
|---|---|
| Calculates baseline cost correctly | Calculates cost without optimizations |
| Calculates caching savings | Calculates savings from prompt caching |
| Calculates batch savings | Calculates savings from batch processing |
| Calculates routing savings | Calculates savings from model routing |
| Does not apply batch and caching to the same requests | Prevents overlapping optimization benefits |
| Returns zero savings when no optimization is available | Handles workloads without applicable savings |
| Does not produce caching savings when repeated prefix share is zero | Handles zero cacheable input |
| Calculates maximum caching savings at 100% repeated prefix share | Handles full repeated-prefix usage |
| Does not apply routing when easy request share is zero | Handles disabled routing |
| Routes all regular requests when easy request share is 100% | Handles full routing share |
| Uses standard pricing when batch prices are unavailable | Falls back to standard prices |
| Uses standard pricing if only one batch price is available | Avoids incomplete batch pricing |
| Does not count cache savings when cache pricing is unavailable | Avoids unsupported cache savings |
| Keeps batch, routing, and caching savings mathematically consistent | Checks combined optimization calculations |
| Rejects negative monthly requests | Validates monthly request count |
| Rejects negative batch requests | Validates batch request count |
| Rejects negative token counts | Validates token inputs |
| Rejects models without standard pricing | Rejects unsupported model calculations |
| Rejects invalid routing percentages | Validates routing percentages |
| Does not apply committed capacity savings when share is zero | Handles disabled committed capacity |
| Applies a 20% discount when all regular usage uses committed capacity | Checks the assumed committed-capacity discount |
| Applies a proportional discount for partial committed capacity | Checks partial committed-capacity usage |
| Rejects negative committed capacity percentages | Validates committed-capacity input |
| Rejects repeated prefix percentages above 100 | Validates cacheable input share |
| Rejects negative repeated prefix percentages | Validates repeated-prefix input |
| Rejects cache write percentages above 100 | Validates cache-write share |
| Rejects committed capacity percentages above 100 | Validates committed-capacity share |
| Rejects routing percentages above 100 | Validates routing share |
| Rejects batch requests exceeding monthly requests | Validates batch request limits |
| Rejects infinite monthly requests | Rejects non-finite request values |
| Accepts zero monthly requests | Handles zero-request input |

#### 3. `src/engine/recommendations.test.ts`

**3 tests**

| Test | What it verifies |
|---|---|
| Selects the cheapest model | Identifies the lowest-cost eligible model |
| Returns null when no models are available | Handles an empty model list |
| Calculates the estimated cost correctly | Verifies recommendation cost estimation |

## Test Coverage Summary

| Test file | Number of tests |
|---|---:|
| `costCalculator.test.ts` | 6 |
| `optimizationEngine.test.ts` | 31 |
| `recommendations.test.ts` | 3 |
| **Total** | **40** |

## Assignment Requirement Checklist

- [x] More than 8 automated tests.
- [x] At least 5 cost-engine tests.
- [x] A test checking that batch processing and caching are not applied to the same requests.
- [ ] At least 2 automated tests specifically validating LLM-generated output.

**Important:** The three test files listed above do not show two dedicated LLM-output validation tests. The AI intake uses structured output validation, but dedicated automated tests for valid and invalid LLM output must be added and run before this requirement can be marked complete.

## Test Execution

Run all automated tests:

```bash
npm test
```

Run the production build and TypeScript checks:

```bash
npm run build
```

The test suite should pass before changes are committed and pushed to the GitHub repository.