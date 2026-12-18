import type { Page } from '@playwright/test';
import { currentTestInfo } from './step';

export type AccessibilityImpact = 'minor' | 'moderate' | 'serious' | 'critical';

export interface AccessibilityAuditOptions {
  /** WCAG tag set to evaluate. Defaults to WCAG 2.0/2.1/2.2 Level A & AA. */
  tags?: string[];
  /** CSS selectors to scope the audit to (optional). */
  include?: string[];
  /** CSS selectors to exclude (e.g. third-party widgets outside team control). */
  exclude?: string[];
  /** Specific axe-core rule IDs to disable temporarily (e.g. legacy tech debt). */
  disableRules?: string[];
  /** Impact levels that fail `assertAccessible`. Defaults to `['critical', 'serious']`. */
  failOnImpacts?: AccessibilityImpact[];
  /** Attach a JSON summary to the active Playwright/Allure test report. Defaults to `true`. */
  attachReport?: boolean;
  /** Optional custom attachment name. */
  reportName?: string;
}

export interface AccessibilityViolationSummary {
  id: string;
  impact: AccessibilityImpact | 'unknown';
  description: string;
  help: string;
  helpUrl: string;
  targets: string[];
}

export interface AccessibilityAuditResult {
  allViolations: AccessibilityViolationSummary[];
  blockingViolations: AccessibilityViolationSummary[];
  passesCount: number;
  incompleteCount: number;
}

export const DEFAULT_WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] as const;
export const DEFAULT_BLOCKING_IMPACTS: readonly AccessibilityImpact[] = ['critical', 'serious'];

interface AxeNodeLike {
  target?: unknown[];
}

interface AxeViolationLike {
  id: string;
  impact?: string | null;
  description: string;
  help: string;
  helpUrl: string;
  nodes: AxeNodeLike[];
}

interface AxeResultsLike {
  violations: AxeViolationLike[];
  passes: unknown[];
  incomplete: unknown[];
}

interface AxeBuilderLike {
  withTags(tags: string[]): AxeBuilderLike;
  include(selector: string): AxeBuilderLike;
  exclude(selector: string): AxeBuilderLike;
  disableRules(rules: string[]): AxeBuilderLike;
  analyze(): Promise<AxeResultsLike>;
}

type AxeBuilderCtor = new (options: { page: Page }) => AxeBuilderLike;

async function loadAxeBuilder(): Promise<AxeBuilderCtor> {
  try {
    const mod = (await import('@axe-core/playwright')) as {
      default?: AxeBuilderCtor;
      AxeBuilder?: AxeBuilderCtor;
    };
    const ctor = mod.default ?? mod.AxeBuilder;
    if (!ctor) {
      throw new Error('Export AxeBuilder not found in @axe-core/playwright.');
    }
    return ctor;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Optional dependency '@axe-core/playwright' is required for accessibility audits. ` +
        `Install it in your consumer repository with: npm install -D @axe-core/playwright. (${message})`,
    );
  }
}

function normalizeImpact(raw: string | null | undefined): AccessibilityImpact | 'unknown' {
  if (raw === 'minor' || raw === 'moderate' || raw === 'serious' || raw === 'critical') {
    return raw;
  }
  return 'unknown';
}

function summarizeViolations(raw: AxeViolationLike[]): AccessibilityViolationSummary[] {
  return raw.map((v) => ({
    id: v.id,
    impact: normalizeImpact(v.impact),
    description: v.description,
    help: v.help,
    helpUrl: v.helpUrl,
    targets: v.nodes.map((n) => (Array.isArray(n.target) ? n.target.map(String).join(' > ') : '')).filter(Boolean),
  }));
}

/**
 * Runs an axe-core accessibility scan on the current Playwright page without throwing.
 * Useful for non-blocking reporting or custom assertions.
 */
export async function auditAccessibility(
  page: Page,
  options: AccessibilityAuditOptions = {},
): Promise<AccessibilityAuditResult> {
  const AxeBuilder = await loadAxeBuilder();
  const tags = options.tags ?? [...DEFAULT_WCAG_TAGS];
  const blockingImpacts = new Set<string>(options.failOnImpacts ?? DEFAULT_BLOCKING_IMPACTS);

  let builder = new AxeBuilder({ page }).withTags(tags);
  for (const selector of options.include ?? []) {
    builder = builder.include(selector);
  }
  for (const selector of options.exclude ?? []) {
    builder = builder.exclude(selector);
  }
  if (options.disableRules && options.disableRules.length > 0) {
    builder = builder.disableRules(options.disableRules);
  }

  const raw = await builder.analyze();
  const allViolations = summarizeViolations(raw.violations);
  const blockingViolations = allViolations.filter((v) => blockingImpacts.has(v.impact));

  const result: AccessibilityAuditResult = {
    allViolations,
    blockingViolations,
    passesCount: raw.passes.length,
    incompleteCount: raw.incomplete.length,
  };

  if (options.attachReport !== false) {
    const info = currentTestInfo();
    if (info) {
      await info.attach(options.reportName ?? 'accessibility-audit.json', {
        body: Buffer.from(JSON.stringify(result, null, 2), 'utf8'),
        contentType: 'application/json',
      });
    }
  }

  return result;
}

/**
 * Runs an axe-core scan and fails if any violation matches `failOnImpacts`
 * (defaults to `['critical', 'serious']`).
 */
export async function assertAccessible(
  page: Page,
  options: AccessibilityAuditOptions = {},
): Promise<AccessibilityAuditResult> {
  const result = await auditAccessibility(page, options);
  if (result.blockingViolations.length > 0) {
    const details = result.blockingViolations
      .map(
        (v) =>
          `- [${v.impact.toUpperCase()}] ${v.id}: ${v.help} (${v.targets.slice(0, 3).join(', ') || 'page'}) — ${v.helpUrl}`,
      )
      .join('\n');
    throw new Error(
      `Accessibility audit failed with ${result.blockingViolations.length} blocking violation(s):\n${details}`,
    );
  }
  return result;
}
