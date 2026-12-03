import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const repositoryRoot = resolve(dirname(new URL(import.meta.url).pathname), '../..');
const workflow = readFileSync(resolve(repositoryRoot, '.github/workflows/ci.yml'), 'utf8');

// Gradle is invoked through the transient-failure retry helper (see #1207), so the
// contracts below assert ordering against that invocation rather than a bare ./gradlew.
const GRADLE_RUN = 'scripts/ci/gradle_with_retry.sh';

function jobSection(jobId) {
  const match = workflow.match(new RegExp(`\\n  ${jobId}:\\n([\\s\\S]*?)(?=\\n  [a-z0-9-]+:\\n|$)`));
  expect(match, `missing workflow job: ${jobId}`).not.toBeNull();
  return match[1];
}

describe('CI workflow contracts', () => {
  it('publishes one immutable web-dist artifact from Web Build', () => {
    const webBuild = jobSection('web-build');
    expect(webBuild).toContain('name: Web Build');
    expect(webBuild).toMatch(/uses: actions\/upload-artifact@[a-f0-9]{40}\b/);
    expect(webBuild).toMatch(/name: web-dist[\s\S]*path: dist/);
    expect(webBuild).toContain('if-no-files-found: error');
  });

  it('runs the default dependency audit policy and uploads temp evidence', () => {
    const audit = jobSection('dependency-audit');
    expect(audit).toContain('pnpm exec node scripts/ci/audit_with_exceptions.mjs --evidence "$RUNNER_TEMP/conxius-dependency-audit.json"');
    expect(audit).toMatch(/uses: actions\/upload-artifact@[a-f0-9]{40}\b/);
    expect(audit).toContain('path: ${{ runner.temp }}/conxius-dependency-audit.json');
    expect(audit).toContain('if-no-files-found: error');
  });

  it.each(['android-lint', 'android-unit-tests'])('makes %s consume Web Build assets before sync', (jobId) => {
    const job = jobSection(jobId);
    expect(job).toContain('needs: web-build');
    expect(job).toMatch(/uses: actions\/download-artifact@[a-f0-9]{40}\b/);
    expect(job).toMatch(/name: web-dist[\s\S]*path: dist/);
    expect(job.indexOf('Download web assets')).toBeLessThan(job.indexOf('pnpm exec cap sync android'));
  });

  it('derives VERSION_CODE before Android release lint', () => {
    const lintJob = jobSection('android-lint');
    expect(lintJob.indexOf('echo "VERSION_CODE=$VERSION_CODE"')).toBeLessThan(
      lintJob.indexOf(`${GRADLE_RUN} :app:lintRelease`),
    );
  });

  it.each(['android-lint', 'android-unit-tests'])('validates the native Cargo contract before %s runs Gradle', (jobId) => {
    const job = jobSection(jobId);
    expect(job).toContain('node scripts/ci/validate_silent_payments_native_build.mjs');
    expect(job).toContain(GRADLE_RUN);
    expect(job.indexOf('Validate silent-payment native build contract')).toBeLessThan(
      job.indexOf(GRADLE_RUN),
    );
  });
});
