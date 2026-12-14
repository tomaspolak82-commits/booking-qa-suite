import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function readRequiredText(root, relPath) {
  const fullPath = join(root, relPath);
  if (!existsSync(fullPath)) {
    throw new Error(`Missing required file: ${relPath}`);
  }
  return readFileSync(fullPath, 'utf8');
}

export function readRequiredJson(root, relPath) {
  return JSON.parse(readRequiredText(root, relPath));
}

export function requireNumber(value, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid or missing number for ${label}: ${String(value)}`);
  }
  return value;
}

export function requireString(value, label) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Invalid or missing string for ${label}: ${String(value)}`);
  }
  return value.trim();
}

export function walkSpecFiles(root, relDir) {
  const absDir = join(root, relDir);
  if (!existsSync(absDir)) {
    throw new Error(`Missing required directory: ${relDir}`);
  }
  const out = [];
  for (const entry of readdirSync(absDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const rel = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      out.push(...walkSpecFiles(root, rel));
    } else if (entry.name.endsWith('.spec.ts')) {
      out.push(rel);
    }
  }
  return out;
}

export function parseCoverageMd(text) {
  const lines = text.split(/\r?\n/);
  const headerMatch = /^# Přehled pokrytí \(([^)]+)\)/.exec(lines[0] ?? '');
  if (!headerMatch) {
    throw new Error('docs/coverage.md: missing expected header "# Přehled pokrytí (<date>)"');
  }

  const akLine = lines.find((l) => l.startsWith('Kritéria (AK) celkem:'));
  if (!akLine) throw new Error('docs/coverage.md: missing "Kritéria (AK) celkem:" summary line');

  const akTotalMatch = /Kritéria \(AK\) celkem:\s*(\d+)/.exec(akLine);
  const akClosedMatch = /Uzavřeno:\s*(\d+)\s*\((\d+)\s*%\)/.exec(akLine);
  const akDeferredMatch = /Odloženo:\s*(\d+)/.exec(akLine);
  if (!akTotalMatch || !akClosedMatch || !akDeferredMatch) {
    throw new Error(`docs/coverage.md: cannot parse AK summary line: ${akLine}`);
  }

  const tcLine = lines.find((l) => l.startsWith('Test casy:'));
  if (!tcLine) throw new Error('docs/coverage.md: missing "Test casy:" summary line');
  const tcMatch = /Test casy:\s*(\d+)\s*\(automatizovaných\s*(\d+),\s*z nich s testem\s*(\d+)\)/.exec(tcLine);
  if (!tcMatch) {
    throw new Error(`docs/coverage.md: cannot parse Test casy summary line: ${tcLine}`);
  }

  const itemRows = new Map();
  for (const line of lines) {
    const m = /^\|\s*((?:US|TK)-\d{2})\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|$/.exec(line);
    if (m) {
      itemRows.set(m[1], {
        akTotal: Number(m[2]),
        akClosed: Number(m[3]),
        akDeferred: Number(m[8]),
        tcTotal: Number(m[9]),
      });
    }
  }
  if (itemRows.size === 0) {
    throw new Error('docs/coverage.md: no story/TK rows parsed');
  }

  return {
    generatedAt: headerMatch[1].trim(),
    criteriaTotal: Number(akTotalMatch[1]),
    criteriaClosed: Number(akClosedMatch[1]),
    criteriaCoveragePct: Number(akClosedMatch[2]),
    criteriaDeferred: Number(akDeferredMatch[1]),
    testCasesTotal: Number(tcMatch[1]),
    testCasesAutomated: Number(tcMatch[2]),
    testCasesWithTests: Number(tcMatch[3]),
    itemRows,
  };
}

export function parseUserStories(root) {
  const dir = 'docs/user-stories';
  const absDir = join(root, dir);
  if (!existsSync(absDir)) throw new Error(`Missing directory: ${dir}`);

  const files = readdirSync(absDir)
    .filter((f) => /^(US|TK)-\d{2}-.+\.md$/.test(f))
    .sort((a, b) => a.localeCompare(b, 'en'));

  if (files.length === 0) throw new Error('No user story files found in docs/user-stories/');

  const stories = [];
  for (const file of files) {
    const relPath = `${dir}/${file}`;
    const text = readRequiredText(root, relPath);
    const lines = text.split(/\r?\n/);
    const idMatch = /^((?:US|TK)-\d{2})-/.exec(file);
    if (!idMatch) throw new Error(`Unexpected story filename: ${file}`);
    const id = idMatch[1];

    const titleLine = lines.find((l) => l.startsWith('# '));
    if (!titleLine) throw new Error(`${relPath}: missing # title`);
    const title = titleLine.replace(/^#\s*(?:(?:US|TK)-\d{2}:\s*)?/, '').trim();

    const criteria = [];
    for (const line of lines) {
      const m = /^- \*\*(AK\d+):\*\*\s*(.+)$/.exec(line);
      if (m) {
        const cleanText = m[2]
          .replace(/\s*\*\(zdroj:[^)]+\)\*/g, '')
          .replace(/\s*\*\(kód:[^)]+\)\*/g, '')
          .trim();
        criteria.push({
          id: `${id}/${m[1]}`,
          label: m[1],
          text: cleanText,
        });
      }
    }
    if (criteria.length === 0) {
      throw new Error(`${relPath}: no acceptance criteria (- **AKn:**) found`);
    }

    let area = 'Technická kritéria';
    if (id.startsWith('US-')) {
      const num = Number(id.slice(3));
      area = num <= 7 ? 'Klient' : 'Majitelka';
    }

    stories.push({ id, title, area, file: relPath, criteria });
  }
  return stories;
}

export function parseTestCases(root) {
  const dir = 'docs/test-cases';
  const absDir = join(root, dir);
  if (!existsSync(absDir)) throw new Error(`Missing directory: ${dir}`);

  const files = readdirSync(absDir)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .sort((a, b) => a.localeCompare(b, 'en'));

  if (files.length === 0) throw new Error('No test case batch files found in docs/test-cases/');

  const tcMap = new Map();
  for (const file of files) {
    const relPath = `${dir}/${file}`;
    const text = readRequiredText(root, relPath);
    const lines = text.split(/\r?\n/);
    let current = null;

    for (const line of lines) {
      const h = /^## (TC-\d{2}-\d{2}):\s*(.*)$/.exec(line);
      if (h) {
        current = { id: h[1], title: h[2].trim(), ak: [], batchFile: relPath };
        tcMap.set(current.id, current);
        continue;
      }
      if (line.startsWith('## ')) {
        current = null;
        continue;
      }
      if (current) {
        const akMatch = /^- \*\*AK:\*\*\s*(.+)$/.exec(line);
        if (akMatch) {
          current.ak = akMatch[1].match(/\b(?:US|TK)-\d{2}\/AK\d+\b/g) ?? [];
        }
      }
    }
  }
  return tcMap;
}

export function parseBugs(root) {
  const dir = 'docs/bugs';
  const absDir = join(root, dir);
  if (!existsSync(absDir)) throw new Error(`Missing directory: ${dir}`);

  const files = readdirSync(absDir)
    .filter((f) => /^BUG-\d{3}-.+\.md$/.test(f))
    .sort((a, b) => a.localeCompare(b, 'en'));

  if (files.length === 0) throw new Error('No bug report files found in docs/bugs/');

  const bugs = [];
  for (const file of files) {
    const relPath = `${dir}/${file}`;
    const text = readRequiredText(root, relPath);
    const lines = text.split(/\r?\n/);

    const titleLine = lines.find((l) => l.startsWith('# '));
    if (!titleLine) throw new Error(`${relPath}: missing # title`);
    const titleMatch = /^#\s*(BUG-\d{3}):\s*(.+)$/.exec(titleLine);
    if (!titleMatch) throw new Error(`${relPath}: invalid bug title format: ${titleLine}`);

    const akLine = lines.find((l) => l.startsWith('- **AK:**'));
    const sevLine = lines.find((l) => l.startsWith('- **Závažnost:**'));
    if (!akLine || !sevLine) {
      throw new Error(`${relPath}: missing required AK or Závažnost field`);
    }

    const ak = akLine.replace('- **AK:**', '').trim();
    const severity = sevLine.replace('- **Závažnost:**', '').trim();

    const affectedTests = [];
    for (let i = 0; i < lines.length; i += 1) {
      const testMatch = /^- \*\*Test:\*\*\s*(.+)$/.exec(lines[i]);
      if (testMatch) {
        const parts = testMatch[1].split('›').map((p) => p.trim());
        if (parts.length !== 2) {
          throw new Error(`${relPath}: invalid Test line format: ${lines[i]}`);
        }
        let failLine = null;
        if (i + 1 < lines.length) {
          const padMatch = /^\s+- \*\*Pád:\*\*\s*řádek\s+(\d+)/.exec(lines[i + 1]);
          if (padMatch) failLine = Number(padMatch[1]);
        }
        affectedTests.push({ file: parts[0], title: parts[1], failLine });
      }
    }

    bugs.push({
      id: titleMatch[1],
      title: titleMatch[2].trim(),
      severity,
      ak,
      file: relPath,
      tests: affectedTests,
    });
  }
  return bugs;
}

export function readFullSuiteRuns(root) {
  const runsDirRel = 'reports/runs';
  const runsDirAbs = join(root, runsDirRel);
  if (!existsSync(runsDirAbs)) {
    throw new Error(`Missing required directory: ${runsDirRel}`);
  }

  const dirs = readdirSync(runsDirAbs).sort((a, b) => a.localeCompare(b, 'en'));
  const fullRuns = [];

  for (const dir of dirs) {
    const recPath = join(runsDirAbs, dir, 'record.json');
    if (!existsSync(recPath)) continue;
    const rec = JSON.parse(readFileSync(recPath, 'utf8'));
    const isFull = rec.args?.tag === null && !(rec.args?.gate?.only?.length > 0) && Array.isArray(rec.tests);
    if (!isFull) continue;

    fullRuns.push({
      runId: requireString(rec.runId, `${dir}/record.json runId`),
      startedAt: requireString(rec.startedAt, `${dir}/record.json startedAt`),
      finishedAt: requireString(rec.finishedAt, `${dir}/record.json finishedAt`),
      appCommit: requireString(rec.app?.commit, `${dir}/record.json app.commit`),
      expected: requireNumber(rec.summary?.expected, `${dir}/record.json summary.expected`),
      passed: requireNumber(rec.summary?.passed, `${dir}/record.json summary.passed`),
      failed: requireNumber(rec.summary?.failed, `${dir}/record.json summary.failed`),
      skipped: requireNumber(rec.summary?.skipped, `${dir}/record.json summary.skipped`),
      tests: rec.tests,
    });
  }

  if (fullRuns.length === 0) {
    throw new Error('No full-suite run records found in reports/runs/');
  }

  fullRuns.sort((a, b) => a.startedAt.localeCompare(b.startedAt, 'en'));
  return fullRuns;
}

export function parseCoreSelection(root) {
  const text = readRequiredText(root, 'docs/core-selection.md');
  const set = new Set();
  for (const line of text.split(/\r?\n/)) {
    const m = /^\|\s*([^|]+\.spec\.ts\s*::\s*[^|]+)\s*\|/.exec(line);
    if (m) set.add(m[1].trim());
  }
  if (set.size === 0) {
    throw new Error('docs/core-selection.md: no core tests parsed');
  }
  return set;
}
