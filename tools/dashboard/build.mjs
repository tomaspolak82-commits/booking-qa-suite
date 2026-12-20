#!/usr/bin/env node
/**
 * Deterministic static dashboard generator for booking-qa-suite.
 * Reads repository reports, coverage, user stories, test cases, bugs, and test tags.
 * Fails loudly on any missing or invalid input (no silent defaults, no swallowed errors).
 *
 * Usage: node tools/dashboard/build.mjs
 */

import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parseBugs,
  parseCoreSelection,
  parseCoverageMd,
  parseTestCases,
  parseUserStories,
  readFullSuiteRuns,
  readRequiredJson,
  readRequiredText,
  requireNumber,
  requireString,
  walkSpecFiles,
} from './parsers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, '../..');

function parseCurrentSpecTags(specFiles) {
  const specSources = new Map();
  for (const rel of specFiles) {
    specSources.set(rel.replace(/^tests\//, ''), readRequiredText(ROOT, rel));
  }
  return specSources;
}

function testStillExistsInSpec(testRecord, specSources) {
  const src = specSources.get(testRecord.file);
  if (!src) return false;
  if (src.includes(testRecord.title)) return true;
  if (/test\s*\(\s*`/.test(src) || /test\s*\(\s*[a-zA-Z_$][a-zA-Z0-9_$]*\s*,/.test(src)) {
    return true;
  }
  return false;
}

function resolveTierTags(testRecord, specSources, coreSelectionSet) {
  const tiers = new Set();
  for (const tag of testRecord.tags ?? []) {
    if (tag === '@smoke' || tag === 'smoke') tiers.add('smoke');
    if (tag === '@core' || tag === 'core') tiers.add('core');
  }
  const key = `${testRecord.file} :: ${testRecord.title}`;
  if (coreSelectionSet.has(key)) tiers.add('core');

  const src = specSources.get(testRecord.file);
  if (src && src.includes(testRecord.title)) {
    const idx = src.indexOf(testRecord.title);
    const snippet = src.slice(idx, idx + 250);
    if (snippet.includes('@smoke')) tiers.add('smoke');
    if (snippet.includes('@core')) tiers.add('core');
  }
  return [...tiers].sort((a, b) => a.localeCompare(b, 'en'));
}

function buildData() {
  const lastRun = readRequiredJson(ROOT, 'reports/last-run.json');
  const gateLast = readRequiredJson(ROOT, 'reports/gate-last.json');
  const coverage = parseCoverageMd(readRequiredText(ROOT, 'docs/coverage.md'));
  const stories = parseUserStories(ROOT);
  const testCases = parseTestCases(ROOT);
  const bugs = parseBugs(ROOT);
  const fullRuns = readFullSuiteRuns(ROOT);
  const specFiles = walkSpecFiles(ROOT, 'tests');
  const specSources = parseCurrentSpecTags(specFiles);
  const coreSelectionSet = parseCoreSelection(ROOT);
  const variantsCs = readRequiredJson(ROOT, 'tools/dashboard/test-title-variants-cs.json');

  const lastFullRun = fullRuns.at(-1);

  const bugLookup = new Map();
  for (const bug of bugs) {
    for (const t of bug.tests) {
      bugLookup.set(`${t.file}::${t.title}`, bug.id);
    }
  }

  const currentTests = [];
  for (const t of lastFullRun.tests) {
    if (!testStillExistsInSpec(t, specSources)) continue;
    const cleanTags = (t.tags ?? []).map((tag) => tag.replace(/^@/, ''));
    const tiers = resolveTierTags(t, specSources, coreSelectionSet);
    const status = requireString(t.status, `test status for ${t.file} :: ${t.title}`);
    const bugId = bugLookup.get(`${t.file}::${t.title}`) ?? null;
    const rawTitle = requireString(t.title, `test title in ${t.file}`);
    const tcTags = cleanTags.filter((tag) => /^TC-\d{2}-\d{2}$/.test(tag));
    let csTitle = variantsCs[rawTitle];
    if (!csTitle && tcTags.length > 0) {
      csTitle = testCases.get(tcTags[0])?.title;
    }
    if (!csTitle) {
      throw new Error(`Missing Czech title for test ${t.file} :: ${rawTitle}`);
    }
    currentTests.push({
      file: `tests/${t.file}`,
      shortFile: t.file,
      title: csTitle,
      tags: cleanTags,
      tiers,
      status,
      bugId,
    });
  }

  const smokeCount = currentTests.filter((t) => t.tiers.includes('smoke')).length;
  const coreCount = currentTests.filter((t) => t.tiers.includes('core')).length;

  const testsByAk = new Map();
  for (const t of currentTests) {
    const akRefs = new Set();
    const tcRefs = [];
    for (const tag of t.tags) {
      if (/^(US|TK)-\d{2}\/AK\d+$/.test(tag)) akRefs.add(tag);
      if (/^TC-\d{2}-\d{2}$/.test(tag)) {
        tcRefs.push(tag);
        const tc = testCases.get(tag);
        if (tc) {
          for (const ak of tc.ak) akRefs.add(ak);
        }
      }
    }
    for (const ak of akRefs) {
      if (!testsByAk.has(ak)) testsByAk.set(ak, []);
      testsByAk.get(ak).push({
        title: t.title,
        file: t.file,
        tc: tcRefs.sort((a, b) => a.localeCompare(b, 'en')),
        tiers: t.tiers,
        status: t.status,
        bugId: t.bugId,
      });
    }
  }

  const areaOrder = ['Klient', 'Majitelka', 'Technická kritéria'];
  const areaMap = new Map(areaOrder.map((a) => [a, []]));

  for (const story of stories) {
    const covRow = coverage.itemRows.get(story.id);
    if (!covRow) {
      throw new Error(`Missing coverage.md row for ${story.id}`);
    }

    const criteria = story.criteria.map((ak) => {
      const linkedTests = (testsByAk.get(ak.id) ?? []).sort((a, b) =>
        `${a.file}::${a.title}`.localeCompare(`${b.file}::${b.title}`, 'en')
      );
      let status = 'deferred';
      if (linkedTests.length > 0) {
        status = linkedTests.some((t) => t.status !== 'passed') ? 'failed' : 'passed';
      }
      return { id: ak.id, label: ak.label, text: ak.text, status, tests: linkedTests };
    });

    const itemStatus = criteria.some((c) => c.status === 'failed')
      ? 'failed'
      : criteria.some((c) => c.status === 'passed')
        ? 'passed'
        : 'deferred';

    areaMap.get(story.area).push({
      id: story.id,
      title: story.title,
      file: story.file,
      status: itemStatus,
      akTotal: covRow.akTotal,
      akClosed: covRow.akClosed,
      akDeferred: covRow.akDeferred,
      tcTotal: covRow.tcTotal,
      criteria,
    });
  }

  const coverageMap = areaOrder.map((areaName) => ({
    area: areaName,
    items: areaMap.get(areaName).sort((a, b) => a.id.localeCompare(b.id, 'en')),
  }));

  const trend = fullRuns.slice(-20).map((r) => ({
    runId: r.runId,
    startedAt: r.startedAt,
    total: r.expected,
    passed: r.passed,
    failed: r.failed,
    passRatePct: Number(((r.passed / r.expected) * 100).toFixed(2)),
  }));

  const bugsMedium = bugs.filter((b) => b.severity === 'střední').length;
  const bugsLow = bugs.filter((b) => b.severity === 'nízká').length;

  return {
    meta: {
      project: 'booking-qa-suite',
      appName: 'massage-booking',
      appRepoUrl: 'https://github.com/tomaspolak82-commits/massage-booking',
      suiteRepoUrl: 'https://github.com/tomaspolak82-commits/booking-qa-suite',
      appCommitShort: lastFullRun.appCommit.slice(0, 7),
      lastFullRun: {
        runId: lastFullRun.runId,
        startedAt: lastFullRun.startedAt,
        finishedAt: lastFullRun.finishedAt,
        total: lastFullRun.expected,
        passed: lastFullRun.passed,
        failed: lastFullRun.failed,
        skipped: lastFullRun.skipped,
      },
      lastRun: {
        runId: requireString(lastRun.runId, 'reports/last-run.json runId'),
        finishedAt: requireString(lastRun.finishedAt, 'reports/last-run.json finishedAt'),
        tag: lastRun.args?.tag ?? null,
        expected: requireNumber(lastRun.summary?.expected, 'reports/last-run.json summary.expected'),
        passed: requireNumber(lastRun.summary?.passed, 'reports/last-run.json summary.passed'),
        failed: requireNumber(lastRun.summary?.failed, 'reports/last-run.json summary.failed'),
      },
      gateLastPassedAt: requireString(gateLast.passedAt, 'reports/gate-last.json passedAt'),
      coverageGeneratedAt: coverage.generatedAt,
      executionNote: 'Testy běží lokálně proti izolované databázi, data jsou k datu posledního lokálního běhu.',
    },
    kpi: {
      currentTestsTotal: currentTests.length,
      smokeTests: smokeCount,
      coreTests: coreCount,
      lastFullRunTotal: lastFullRun.expected,
      lastFullRunPassed: lastFullRun.passed,
      lastFullRunFailed: lastFullRun.failed,
      criteriaTotal: coverage.criteriaTotal,
      criteriaClosed: coverage.criteriaClosed,
      criteriaDeferred: coverage.criteriaDeferred,
      criteriaCoveragePct: coverage.criteriaCoveragePct,
      testCasesTotal: coverage.testCasesTotal,
      testCasesAutomated: coverage.testCasesAutomated,
      testCasesWithTests: coverage.testCasesWithTests,
      bugsTotal: bugs.length,
      bugsMedium,
      bugsLow,
    },
    trend,
    bugs: bugs.sort((a, b) => a.id.localeCompare(b.id, 'en')),
    coverageMap,
  };
}

function main() {
  const data = buildData();
  const siteDir = join(ROOT, 'site');
  mkdirSync(siteDir, { recursive: true });

  const jsonText = JSON.stringify(data, null, 2) + '\n';
  writeFileSync(join(siteDir, 'data.json'), jsonText, 'utf8');

  copyFileSync(join(__dirname, 'styles.css'), join(siteDir, 'styles.css'));
  copyFileSync(join(__dirname, 'coverage-tree.css'), join(siteDir, 'coverage-tree.css'));
  copyFileSync(join(__dirname, 'core-link.js'), join(siteDir, 'core-link.js'));
  copyFileSync(join(__dirname, 'app.js'), join(siteDir, 'app.js'));

  const template = readRequiredText(ROOT, 'tools/dashboard/template.html');
  const safeJsonForHtml = JSON.stringify(data).replaceAll('<', '\\u003c');
  const marker = '<!--DASHBOARD_DATA-->';
  if (!template.includes(marker)) {
    throw new Error(`tools/dashboard/template.html missing ${marker} placeholder`);
  }
  const html = template.replace(
    marker,
    () => `<script id="dashboard-data" type="application/json">${safeJsonForHtml}</script>`
  );
  writeFileSync(join(siteDir, 'index.html'), html, 'utf8');

  console.log(
    `Dashboard built: ${data.kpi.currentTestsTotal} tests (${data.kpi.smokeTests} @smoke, ${data.kpi.coreTests} @core), ` +
    `${data.kpi.criteriaClosed}/${data.kpi.criteriaTotal} AK, ${data.kpi.bugsTotal} bugs.`
  );
}

main();
