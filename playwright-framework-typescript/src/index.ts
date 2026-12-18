export {
  BaseUiObject,
  BaseComponent,
  BasePage,
  type NavigationRecoveryOptions,
} from './base-page';
export { currentTestInfo, step } from './step';
export { attachLog, logger, redactLogText, type LogLevel } from './logger';
export { pollUntil, type PollOptions } from './wait';
export { standardReporters, type StandardReportersOptions } from './reporting';
export {
  BaseApiClient,
  createApiFixture,
  resolveApiProxy,
  type ApiClientConstructor,
  type ApiFixtureOptions,
  type ApiFixtures,
  type ApiProxy,
  type ApiProxyOption,
  type ApiRequestOptions,
} from './api';
export {
  assertConsumerSourceStandards,
  auditConsumerSourceStandards,
  type ConsumerStandardsOptions,
  type StandardsViolation,
} from './standards-guard';
export { ConfigurationError, loadEnvFiles, normalizeUiText, optionalEnv, requireEnv } from './env';
export { test, expect, type CoreWebFixtures, type PageConstructor } from './fixtures';
export { isStorageStateValid, saveStorageStateAtomically } from './storage-state';
export {
  captureDownloadedFile,
  parseCsvRows,
  type CaptureExportOptions,
  type DownloadedExportFile,
} from './download';
export {
  assertAccessible,
  auditAccessibility,
  DEFAULT_BLOCKING_IMPACTS,
  DEFAULT_WCAG_TAGS,
  type AccessibilityAuditOptions,
  type AccessibilityAuditResult,
  type AccessibilityImpact,
  type AccessibilityViolationSummary,
} from './accessibility';
export {
  role,
  label,
  text,
  testId,
  css,
  eitherVariant,
  dynamicLocator,
  type LocatorStrategy,
} from './locators';
