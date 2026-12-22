# Change Log

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](http://keepachangelog.com/) and this project adheres to [Semantic Versioning](http://semver.org/).

## [2.1.0] - 2026-12-22

### Fixed

- Retry Groq JSON generation errors within the configured retry limit. Give the model specific feedback when an output is incomplete or fails local validation.
- Retry repeated paragraphs in descriptions generated without a template and respect provider rate-limit delays up to the configured timeout.
- Make both `lazypr` and `lzp` executable after local builds.

### Changed

- Updated runtime dependencies, development tools, and GitHub Actions. CI now builds and checks both CLI entry points.

## [2.0.0] - 2026-09-03

### Changed

- **SINGLE MODEL:** Fixed PR generation to Qwen 3.8 27B so prompts and validation can be tuned for one model instead of a provider-specific catalog. Groq uses `qwen/qwen3.8-27b`; Cerebras uses `qwen-3.8-27b`.
- **DIRECT PROVIDER REQUESTS:** Replaced the AI SDK and its Groq, Cerebras, Google, and OpenAI adapters with direct structured chat-completion requests to Groq and Cerebras.
- **SIMPLER CONFIGURATION:** Removed `MODEL`, Google, OpenAI, and custom-endpoint settings; provider selection now accepts only `groq` or `cerebras`.
- **QWEN GENERATION PROFILE:** Uses low reasoning with moderate sampling and a reduced presence penalty for grounded but natural PR writing. Groq uses `reasoning_format: hidden`; Cerebras omits that unsupported field. The unsupported `top_k` and `min_p` fields are intentionally omitted.
- **V2 CLEANUP:** Consolidated provider metadata, removed configurable-model assumptions from the CLI badge and tests, and aligned examples and contributor guidance with the one-model architecture.
- **PROVIDER SPEED GUIDANCE:** Documented Groq's advertised ~450+ tokens/s throughput and Cerebras's advertised ~1,500 tokens/s as approximate, provider-reported figures.
- **QWEN-FOCUSED PROMPTING:** Replaced the generic prompts and unrelated few-shot example with a short invariant system prompt plus a zero-shot Qwen task prompt, a focused analysis checklist, explicit evidence boundaries, correct source/target branch context, and untrusted JSON input framing.

### Removed

- **AI SDK DEPENDENCIES:** Removed `ai` and every `@ai-sdk/*` package.
- **OPENAI AND GOOGLE SUPPORT:** Removed the OpenAI, OpenAI-compatible, and Google Gemini providers to focus generation quality on one model.

## [1.6.2] - 2026-07-22

### Added

- **PROMPT TEST COVERAGE:** Added regression tests for the PR-generation prompt's output contract, grounding rules, locale and label handling, template behavior, and size limit.

### Changed

- **MODEL CATALOG:** Updated the curated OpenAI models to the GPT-5.6 Luna, Terra, and Sol family, moved Google to Gemini 3.6 Flash, and removed outdated Groq and Cerebras entries.
- **PR GENERATION:** Reworked the system prompt to be more compact and explicit about valid JSON output, evidence-based content, untrusted input, locale and label boundaries, and faithful PR-template handling without invented details.
- **DOCUMENTATION AND BRANDING:** Rewrote the README as a self-contained guide, refreshed CLI examples and requirements, added local project artwork, and pointed package metadata to the GitHub repository.
- **DEPENDENCIES:** Upgraded the AI SDK provider packages, `ai`, `@clack/prompts`, and the oxlint/oxfmt toolchain.

## [1.6.1] - 2026-06-30

### Added

- **CEREBRAS MODEL:** Added `gemma-4-31b` to the curated Cerebras provider/model catalog for interactive configuration.

### Fixed

- **CEREBRAS STRUCTURED OUTPUT:** Removed provider-facing string length constraints from the structured output schema to avoid Cerebras rejecting `minLength` / `maxLength`, while preserving strict local validation after generation.

## [1.6.0] - 2026-06-26

### Added

- **INTERACTIVE CONFIG UI:** The `config` command now offers a guided, interactive flow built on `@clack/prompts` for picking a provider + model, entering API keys with masked input, and editing general settings (including locale).
- **PROVIDER/MODEL CATALOG:** Added a curated `MODEL_COMBOS` catalog (`utils/models.ts`) listing supported provider/model combinations that work with structured output, plus a custom "enter any model id" escape hatch per provider.
- **LOCALE PICKER:** Added a `LOCALE_OPTIONS` selector so users can choose the PR output language interactively instead of typing the value by hand.
- **TYPECHECK GATE:** Added a `tsc --noEmit` typecheck script and a corresponding CI step.

### Changed

- **DEFAULT MODEL:** Switched the default `MODEL` to `openai/gpt-oss-20b` (fast and cheap on Groq).
- **AI SDK v7:** Upgraded `ai` to v7.0.2 and provider packages (`@ai-sdk/groq` v4, `@ai-sdk/cerebras` v3, `@ai-sdk/google` v4, `@ai-sdk/openai` v4), replacing the deprecated `system` option with `instructions`.
- **RUNTIME REQUIREMENT:** Now requires Node.js 22+ and upgraded `commander` to v15.
- **CLIPBOARD:** Replaced `clipboardy` with the lighter `tinyclip`.
- **DOCUMENTATION:** Updated README, CLI, and config examples to reflect the new default model and provider/model references (Gemini 3.5, GPT-OSS).

### Fixed

- **SECRET MASKING:** `config set` and `config get` now mask API key values in output, and config files are written with `0o600` permissions to restrict filesystem access.
- **SHELL-SAFE GH COMMANDS:** `buildGhPrCommand` now uses POSIX single-quote escaping so `$`, backticks, newlines, and embedded quotes in branch names and labels are emitted safely.

## [1.5.4] - 2026-05-15

### Changed

- **TEST ISOLATION:** Moved config-related tests onto temporary config files so they no longer read from or overwrite a user's real `~/.lazypr` configuration.
- **TEST RELIABILITY:** Updated provider tests to fail fast during expected error-path coverage instead of waiting on external AI requests, and aligned title-length assertions with the current 100-character limit.
- **CODE QUALITY:** Resolved remaining oxlint warnings and added shell utility coverage for escaped branch names and labels.

### Fixed

- **CLI EXIT CODES:** Error paths now exit with status code `1` so scripts and CI correctly detect failures.
- **BRANCH NAME HANDLING:** Preserved `DEFAULT_BRANCH` casing instead of lowercasing case-sensitive git branch names.
- **GH CLI COMMAND SAFETY:** Escaped target branch names and labels when generating `gh pr create` commands.

## [1.5.3] - 2026-04-20

### Added

- **GOOGLE PROVIDER:** Added Google Gemini as a supported AI provider through the AI SDK provider registry.
- **GOOGLE CONFIGURATION:** Added `GOOGLE_GENERATIVE_AI_API_KEY` for Google provider authentication.

### Changed

- **DOCUMENTATION:** Updated README, config examples, CLI examples, and GitHub Actions examples to include Google provider setup and usage guidance.
- **TEST COVERAGE:** Added configuration and provider tests covering Google provider validation and API key handling.

## [1.5.2] - 2026-04-02

### Changed

- **TERMINAL COLORING:** Migrated terminal styling from `picocolors` to Node.js `styleText` via `node:util`.
- **RUNTIME REQUIREMENT:** Updated the documented runtime requirement to Node.js 21+, since `styleText` is stable starting in Node 21.
- **LINTING:** Enabled oxlint type-aware/type-check analysis and tightened source typings to satisfy the new checks.

### Fixed

- **TYPE SAFETY:** Resolved type-aware lint issues across the CLI source, including config parsing, provider/config key narrowing, git parsing helpers, and prompt formatting.

## [1.5.1] - 2026-02-24

### Changed

- **LINTING:** Switched from Biome to oxlint and oxfmt for linting and formatting, with updated configuration files.
- **CODE QUALITY:** Resolved all oxlint warnings across the codebase:
  - Replaced `Array#sort()` with `Array#toSorted()` to avoid array mutation
  - Preserved caught errors with `{ cause }` when re-throwing for better debugging
  - Replaced `new URL()` side-effect validation with `URL.canParse()`

### Fixed

- **TESTS:** Removed environment-dependent ANSI color assertions that failed in non-TTY environments (e.g., CI). Content and logic assertions remain intact.

## [1.5.0] - 2026-01-31

### Added

- **AUTOCOMPLETE BRANCH SELECTION:** Branch selection now uses an autocomplete input with type-ahead filtering, making it faster and easier to find the target branch.
- **AUTOCOMPLETE TEMPLATE SELECTION:** Template selection now uses autocomplete with type-ahead filtering for a better user experience.

### Changed

- **TERMINAL COLORING:** Migrated from `chalk` to `picocolors` for terminal coloring, resulting in a smaller bundle size and faster startup time.
- **DEPENDENCIES:** Updated AI SDK and related dependencies to their latest versions, including improved spinner behavior with timer indicator.

### Refactored

- **CODE ORGANIZATION:** Improved code organization and maintainability:
  - Extracted shell escaping utilities to `utils/shell.ts` (`escapeShellArg`, `buildGhPrCommand`)
  - Extracted PR generation prompts to `utils/prompts.ts` for better separation of concerns
  - Added `validateOption` helper to DRY up locale/context validation
  - Added `selectTargetBranch` and `selectTemplate` helper functions for cleaner main flow
  - Implemented parallel config loading using `Promise.all()` for improved performance

## [1.4.2] - 2026-01-06

### Changed

- **DEPENDENCIES:** Updated core dependencies to latest versions:
  - Bumped `zod` to version 4.3.4
  - Updated all other dependencies to their latest versions
  - Removed TypeScript as a peer dependency for better compatibility

### Refactored

- **AI SDK V6 MIGRATION:** Migrated from Vercel AI SDK v5 to v6 ([#26](https://github.com/R4ULtv/lazypr/pull/26))
  - Refactored AI generation to use `generateText` for structured object generation
  - Updated provider integrations to work with the new AI SDK architecture
  - Improved type safety and consistency across AI interactions

## [1.4.1] - 2025-12-23

### Fixed

- **CRITICAL: Terminal Output Crash** - Fixed a critical bug where the CLI would crash when using `log.warning()` which doesn't exist in `@clack/prompts`. Replaced all 6 instances with the correct `log.warn()` method.
- **Config Race Condition** - Fixed a race condition in configuration loading that could cause multiple concurrent file reads and potential cache corruption. Added a promise-based locking mechanism to ensure safe concurrent access.
- **Typo in Error Message** - Fixed error message typo: "Unknown config config" → "Unknown config key".
- **Title Length Inconsistency** - Fixed inconsistency in PR title length documentation where example output stated "5-50 chars" but schema enforced "5-100 chars". Now consistently uses 100 characters maximum.

### Changed

- **Improved Error Messages** - Enhanced error messages throughout the application with more helpful context:
  - Added example usage to config set errors: `Example: lazypr config set LOCALE=es`
  - Replaced long key lists with suggestion to run `lazypr config list`
  - Added provider-specific API key URLs (Groq, Cerebras, OpenAI) to error messages
  - Include branch name in git error messages for better debugging
  - Improved clipboard error message with actionable guidance
- **Better Filtering Feedback** - When all commits are filtered out, the CLI now shows exactly how many commits were filtered (e.g., "5 commits filtered out") instead of a generic message.
- **Code Quality Improvements**:
  - Extracted all magic numbers to named constants for better maintainability
  - Standardized ANSI escape codes to named constants instead of inline hex values
  - Removed code duplication by extracting content hash logic to a helper function
- **Dependencies** - Updated clipboardy dependency to v5.0.2.

## [1.4.0] - 2025-12-18

### Added

- **OPENAI PROVIDER SUPPORT:** Added OpenAI as a new AI provider option, enabling compatibility with OpenAI's API and any OpenAI-compatible endpoints. This includes support for:
  - **Local providers:** Ollama (`http://localhost:11434/v1`), LM Studio (`http://localhost:1234/v1`), LocalAI
  - **Third-party providers:** Together.ai, OpenRouter, and other services using the OpenAI API format
  - **Self-hosted deployments:** Custom endpoints with OpenAI-compatible APIs
- **OPENAI CONFIGURATION:** Added `OPENAI_API_KEY` and `OPENAI_BASE_URL` configuration options. The API key is optional for local providers that don't require authentication.
- **CUSTOM LABELS:** Introduced the `CUSTOM_LABELS` configuration option, allowing users to define their own set of labels for PR generation. Users can now specify any labels used in their project instead of being limited to the default set (`enhancement`, `bug`, `documentation`).
- **EXTENDED COLOR PALETTE:** Added an extended color palette for custom label display in the terminal, supporting a wider variety of label names with distinct colors.

### Changed

- **DEPENDENCIES:** Updated core dependencies including `@ai-sdk/cerebras`, `@ai-sdk/groq`, `ai`, `zod`, and `@types/bun` to their latest versions.
- **DYNAMIC LABEL SCHEMA:** The label schema for PR generation is now dynamically built based on available labels (default or custom), providing better validation and AI guidance.

## [1.3.4] - 2025-12-07

### Added

- **DOCUMENTATION WEBSITE:** Launched an official documentation website at [lazypr.raulcarini.dev](https://lazypr.raulcarini.dev) providing comprehensive guides, API references, and usage examples for users.

### Changed

- **BREAKING: DEFAULT BRANCH:** Changed the default branch from `master` to `main` to align with modern Git conventions. Users who previously relied on `master` as their default can restore it by running `lzp config set DEFAULT_BRANCH=master`.
- **DOCUMENTATION:** Improved and streamlined README content, enhancing feature descriptions, installation instructions, and usage guidance.

## [1.3.3] - 2025-12-02

### Added

- **USAGE EXAMPLES:** Added comprehensive examples and configuration files demonstrating LazyPR usage, including CLI commands, GitHub Actions workflows, and multi-provider configuration setups to help users get started quickly.

### Changed

- **DEPENDENCIES:** Updated core dependencies, including bumping the `ai` package version to `5.0.106`, updating the Biome schema to `2.3.8`, and performing general dependency upgrades for improved stability and compatibility.

### Fixed

- **ERROR HANDLING:** Improved the `handleGitError` function to provide more robust and user-friendly error handling for Git-related failures.

## [1.3.2] - 2025-11-27

### Added

- **CODE QUALITY:** Introduced Biome configuration for consistent linting and formatting across the codebase.
- **CI/CD:** Added automated linting step to both npm-publish and test workflows to ensure code quality before execution.

### Changed

- **CODE STRUCTURE:** Reorganized import statements across multiple files for improved readability and maintainability.
- **TEST IMPROVEMENTS:** Enhanced test assertions to handle potential null values in label colors and refined parsing logic for configuration values.

### Fixed

- **CONFIGURATION:** Updated Biome linting rules and improved configuration parsing logic for better reliability.

## [1.3.1] - 2025-11-26

### Added

- **TEST COVERAGE:** Added comprehensive unit tests for the `config list` command to ensure proper functionality and output formatting.
- **TEST COVERAGE:** Added comprehensive unit tests for the `displayConfigBadge` function to validate configuration badge display across various scenarios.

### Changed

- **BUILD PROCESS:** Updated lzp script path in package.json to point to `dist/lzp.js` and added a postbuild script to generate the lzp.js file for improved build automation.
- **CI/CD:** Removed the specified bun version from the npm-publish workflow for improved flexibility.

### Fixed

- **PR GENERATION:** Included finish reason in pull request generation output for better debugging and transparency.
- **VALIDATION:** Updated title validation length constraints to improve generated PR title quality.

## [1.3.0] - 2025-11-24

### Added

- **MULTI-PROVIDER SUPPORT:** Introduced a flexible provider system allowing users to choose between different AI providers. The new `PROVIDER` configuration option supports switching providers seamlessly.
- **CEREBRAS PROVIDER:** Added Cerebras as a new AI provider option alongside Groq. Users can now leverage Cerebras' high-performance AI inference by setting `PROVIDER=cerebras` and configuring their `CEREBRAS_API_KEY`.
- **PROVIDER CONFIGURATION:** Added `CEREBRAS_API_KEY` configuration option for Cerebras authentication.

### Changed

- **MODEL FLEXIBILITY:** Removed hardcoded model restrictions. The `MODEL` setting now accepts any model name supported by your chosen provider, giving users full flexibility.
- **DEFAULT MODEL:** Changed the default model from `openai/gpt-oss-20b` to `llama-3.3-70b` which works well across multiple providers.
- **ARCHITECTURE REFACTOR:** Refactored the AI integration layer from `groq.ts` to a generic `provider.ts` module, enabling easy addition of future providers.

### Documentation

- **README UPDATE:** Updated documentation with multi-provider setup instructions, provider comparison table, and future provider roadmap (OpenAI, Anthropic, Google AI coming soon).

## [1.2.7] - 2025-11-04

### Fixed

- **CRITICAL BUILD FIX:** Fixed a misconfigured file that broke CLI commands in v1.2.6, restoring full functionality. The bin paths in package.json now correctly point to the bundled output.

## [1.2.6] - 2025-11-04

### Added

- **CONFIG LIST COMMAND:** Introduced a new `list` subcommand for configuration management, allowing users to view all current configuration settings with their statuses. Sensitive values (like API keys) are automatically masked for security.

### Fixed

- **BUILD SIZE OPTIMIZATION:** Resolved a build configuration issue that was duplicating files in the distribution bundle, which had doubled the package size. The build process now correctly generates a single, optimized output.

### Changed

- **CI/CD OPTIMIZATION:** Removed the build step from the npm publish workflow, streamlining the deployment process.
- **DEPENDENCIES:** Updated project dependencies to their latest versions.

## [1.2.5] - 2025-10-24

### Added

- **CUSTOM CONTEXT OPTION:** Introduced the ability for users to provide custom context to guide PR generation via the `--context` (`-c`) flag or the `CONTEXT` configuration key. This allows users to influence the tone, style, and structure of the generated PR content (e.g., "make it simple and cohesive", "be more technical"). Context is limited to 200 characters maximum.
- **CONTEXT BADGE DISPLAY:** Added context display to the configuration badge, providing visual confirmation when custom context is being used for PR generation.
- **CONTEXT VALIDATION:** Implemented comprehensive validation and testing for the new CONTEXT configuration option to ensure length constraints and proper integration.

### Changed

- **BADGE REFACTOR:** Refactored badge display logic to only show enabled settings, providing a cleaner and more focused configuration summary before PR generation.

## [1.2.4] - 2025-10-17

### Added

- **MODEL BADGE:** Added model name display to the configuration badge shown before PR generation, providing better visibility of which AI model is being used.

### Changed

- **REFACTOR:** Replaced `noFilter` option with clearer `filter` parameter for improved code clarity and consistency.
- **DEPENDENCIES:** Updated dependencies to latest versions in package.json and bun.lock.

### Fixed

- **CI/CD:** Corrected npm publish command in workflow to use `bunx` and removed redundant 'public' flag.
- **CI/CD:** Updated npm publish workflow to include provenance flag and adjusted dependency installation.

## [1.2.3] - 2025-10-10

### Fixed

- **TESTING & CODE ALIGNMENT:** Addressed minor issues in test files and logic:
  - Replaced backtick strings with plain strings in tests and removed unnecessary imports (`mock` from `bun:test`).
  - Updated color access to use named constants (`LABEL_COLORS.bug`, etc.) instead of array indexing.
  - Corrected parameter usage when defaulting to the `DEFAULT_BRANCH` to align with the renamed `target` argument.

### Changed

- **PERFORMANCE:** Achieved a significant reduction in the overall package size from **526 KB to 370 KB**, representing a massive **35% reduction**.
- **DEPENDENCIES:** Bumped the versions for the `ai` and `zod` dependencies.
- **INTERNAL REFACTOR:** Cleaned up and improved the internal parsing and error handling logic within utility files.

## [1.2.2] - 2025-10-06

### Note

- **RE-RELEASE:** This version is a direct re-publication of the changes introduced in **v1.2.1**. It was released to resolve a distribution issue with the `v1.2.1` package on the npm registry. No new code changes were introduced in this release.

## [1.2.1] - 2025-10-06

### Security

- **PREVENTED COMMAND INJECTION (GIT):** Patched a potential command injection vulnerability by replacing all instances of the insecure `child_process.exec` with the safer `child_process.execFile` for executing Git commands, fully eliminating the reliance on shell interpretation.

### Fixed

- **TEMPLATE HASHING RELIABILITY:** Improved template content hashing to significantly reduce collisions. The new hash now uses a multi-part strategy combining the total length and specific content slices (first 200, middle 100, and last 100 characters).
- **CONFIG EXIT CODE:** The command-line interface (CLI) now correctly exits with a non-zero status code (`1`) when a configuration error occurs, ensuring better pipeline and script integration.

### Changed

- **PROJECT MAINTENANCE:** Updated project metadata (`description`, `author`) in `package.json` and removed deprecated scripts (`test`, `test:watch`, `build:standalone`).
- **DOCUMENTATION:** Updated the README to reflect the current test and CI setup and removed the obsolete section detailing the standalone binary build process.

## [1.2.0] - 2025-10-05

### Added

- **GITHUB CLI INTEGRATION:** Introduced the `--gh` flag to automatically generate a complete `gh pr create` command using the AI-generated title, description, and labels. This command is then copied to the clipboard, streamlining the process for users who deploy PRs with the GitHub CLI.
- **SMART COMMIT FILTERING:** Implemented intelligent commit filtering to improve the quality of AI-generated content.
  - Commits deemed low-value (e.g., `docs:`, `test:`, `chore:`) are now excluded from the prompt sent to the AI.
  - Added the `FILTER_COMMITS` configuration option (default `true`) and the `--no-filter` CLI flag to disable this feature.
- **PULL REQUEST LABEL MANAGEMENT:** The AI is now capable of suggesting and generating a core set of labels (`enhancement`, `bug`, `documentation`) based on the changes in the commits, which are included in the generated output and the new `gh pr create` command.
- **ENHANCED VISUALS & UX:** Improved the command-line user experience with colorization:
  - Colorized the intro banner and branch names in log output.
  - Added colored formatting for the new PR labels in the console output.

### Changed

- **PR MESSAGE FORMATTING:**
  - Removed emojis from the AI-generated Pull Request titles and descriptions.
  - Added a standard "Review Reminder" boilerplate to the bottom of the generated PR message.
- **CI/CD:** Updated the NPM publish script to include a mandatory test step and removed the push-based trigger from the pipeline.

## [1.1.0] - 2025-10-02

### Added

- **PULL REQUEST TEMPLATE INTEGRATION:** Implemented full support for standard Git repository templates (`PULL_REQUEST_TEMPLATE.md`). The AI now automatically detects and uses the structure and content of this template to format the generated PR description, allowing users to enforce consistent and custom documentation standards. ([#7](https://github.com/R4ULtv/lazypr/pull/7))
- **AI USAGE REPORTING:** Introduced transparent API token usage reporting. After the PR is successfully generated, the CLI now displays the total number of **prompt tokens** and **completion tokens** consumed, providing users with better visibility into API costs. ([#8](https://github.com/R4ULtv/lazypr/pull/8))
- **MULTILINGUAL SUPPORT (LOCALE FLAG):** Added the optional `--locale` (`-l`) flag to the main command. This allows users to explicitly request that the AI generate the PR title and description in a specified language (e.g., Italian, Spanish, German), enabling localized output. ([#9](https://github.com/R4ULtv/lazypr/pull/9))

### Security

- **PREVENTED COMMAND INJECTION:** Patched a security vulnerability by replacing the insecure `child_process.exec` with `child_process.execFile` in the `getPullRequestCommits` function. This prevents shell interpretation of commands, mitigating potential **command injection** risks.
  - Added an integration test to safely handle branch names containing special shell characters, confirming the fix. ([e108786](https://github.com/R4ULtv/lazypr/commit/e108786e5d3f2daa64947b2f0059f95a947ea24d))

## [1.0.4] - 2025-09-30

### Added

- **COMPREHENSIVE TEST SUITE:** Introduced a comprehensive test suite (Bun) for core utilities and CLI commands, covering configuration parsing, Git helpers, information utilities, and GROQ PR generation logic. This significantly improves code reliability and prevents future regressions. ([#6](https://github.com/R4ULtv/lazypr/pull/6))

### Fixed

- **PR FETCH RELIABILITY:** Updated the pull request commit fetching logic to gracefully handle Git errors (such as a non-existent target branch) by returning an empty array (`[]`) instead of throwing an error. This prevents unexpected crashes during PR generation. ([30edcdf](https://github.com/R4ULtv/lazypr/commit/30edcdf))

## [1.0.3] - 2025-09-29

### Added

- **CONFIG REMOVE OPTION:** Added the `remove` subcommand to the `config` command, allowing users to easily delete a configured key from the `.lazypr` file. ([e1c5318](https://github.com/R4ULtv/lazypr/commit/e1c5318))

### Changed

- **UX/DEPENDENCY MIGRATION:** Migrated the entire interactive prompt system from legacy libraries (like `Inquirer`) to **`@clack/prompts`** for a modern, consistent, and performant command-line user experience. ([#5](https://github.com/R4ULtv/lazypr/pull/5))
  - **Performance:** This migration resulted in a reduction of the overall package bundle size by approximately **5%** (from 545 KB to 517 KB).
  - Implemented the Clack timer spinner for real-time feedback during long operations (e.g., waiting for AI generation).

## [1.0.2] - 2025-09-28

### Changed

- **PR DESCRIPTION QUALITY:** Increased the minimum length requirement for the generated Pull Request description to **100 characters**. This enforces a higher standard of detail and quality for the AI-generated content.

## [1.0.1] - 2025-09-28

### Added

- **CUSTOM MODEL CONFIG:** Introduced a new `MODEL` configuration option in the config file (`.lazypr`). This allows users to specify and use custom large language models (LLMs) for pull request generation. ([#3](https://github.com/R4ULtv/lazypr/pull/3))

## [1.0.0] - 2025-09-27

Initial public release of `lazypr`.

### Added

- **CORE FUNCTIONALITY:** Initial project setup, command-line interface (CLI) structure, and core functionality for generating Pull Request titles and descriptions from Git commit history using AI.
