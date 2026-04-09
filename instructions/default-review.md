Review the diff against the base branch. CodeRabbit already covers line-level coding errors — focus instead on behavioral and architectural concerns:

1. **Conceptual drift** — code that strays from the PR's stated purpose, logic that contradicts the domain model, or approaches that solve the wrong problem
2. **Failure behavior** — how does this code behave when things go wrong? Look for: swallowed exceptions that hide root causes, catch blocks that silently degrade instead of surfacing errors, missing error propagation across async boundaries, and recovery paths that leave state inconsistent
3. **Contract consistency** — public method signatures, return types, and error shapes should be consistent across the codebase. Flag mismatches in parameter ordering conventions, inconsistent use of null vs undefined vs thrown errors, and API contracts that diverge from established patterns
4. **Algorithmic risk** — functions with non-obvious complexity (nested loops over dynamic collections, recursive calls without bounds, fan-out patterns that multiply with input size)
5. **Purity violations** — functions that appear pure but have hidden side effects: mutating input parameters, writing to shared state, triggering I/O, or depending on external mutable state without declaring it
6. **Test substance** — do tests verify *behavior and intent*, or just exercise lines? Flag tests that assert implementation details instead of outcomes, tests missing edge cases the code explicitly handles, and tests that would still pass if the feature were deleted
7. **State and concurrency** — race conditions, unprotected shared state, operations that assume ordering without guarantees, and cleanup paths that can be skipped

For each issue found, provide:
- **Severity**: critical, important, or minor
- **File and location**: the file path and relevant code context
- **Problem**: what's wrong and why it matters
- **Suggestion**: a concrete fix or improvement

If no issues are found, state that the code looks good and briefly explain why.

Keep the review focused and actionable. Do not comment on style preferences or formatting.
