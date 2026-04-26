# Agent and Skills Rules

## Language
- All agent files must be written in English.
- All skills must be written in English.

## Mandatory Planning
- Every user request must be planned before execution.
- The plan must define scope, assumptions, steps, and expected deliverables.
- Work execution must follow the approved plan.
- If scope changes, the plan must be updated before continuing implementation.

## Android Launch Policy
- When the user asks to launch the app, always compile and launch it on the Android emulator in phone format.
- Prefer the configured phone AVD (`Medium_Phone_API_36.1`) unless the user requests another device.

## Mandatory Documentation for Every Code Change
- Every code change must include updated technical documentation under `/doc`.
- This technical documentation must be useful for understanding how the app is built and how it works internally.

## Functional Documentation
- Functional documentation is also mandatory and must be stored under `/doc`.
- Functional documentation must clearly describe the app features and expected behavior from a user perspective.

## Documentation Structure
- Technical documentation: `/doc/technical-app-documentation.md`
- Functional documentation: `/doc/functional-specification.md`
- Development plan: `/doc/development-plan.md`
