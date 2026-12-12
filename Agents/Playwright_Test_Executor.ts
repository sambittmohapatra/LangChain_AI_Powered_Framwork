
import fs from "node:fs/promises";
import path from "node:path";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

export async function executePlaywrightTests(issueKey: string) {

    // Step 1: Validate Jira issue key
    if (!/^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
        throw new Error(`Invalid Jira issue key: ${issueKey}`);
    }

    const projectRoot = process.cwd();

    // Step 2: Identify generated test directory
    const testDirectory = path.join(
        projectRoot,
        "tests",
        "generated",
        issueKey
    );

    // Step 3: Identify relative test directory
    // This matches the command that works manually.
    const relativeTestDirectory = `tests/generated/${issueKey}`;

    // Step 4: Identify issue-specific JSON report
    const reportPath = path.join(
        projectRoot,
        "test-results",
        `${issueKey}-execution.json`
    );

    // Step 5: Verify test directory and test scripts
    try {
        const files = await fs.readdir(testDirectory);

        const specFiles = files.filter(file =>
            file.endsWith(".spec.ts") ||
            file.endsWith(".spec.js")
        );

        if (specFiles.length === 0) {
            throw new Error(
                `No Playwright test scripts found for ${issueKey}.`
            );
        }

    } catch (error: any) {

        if (error.code === "ENOENT") {
            throw new Error(
                `Test directory not found for ${issueKey}: ${testDirectory}`
            );
        }

        throw error;
    }

    // Step 6: Create report directory
    await fs.mkdir(
        path.dirname(reportPath),
        { recursive: true }
    );

    // Step 7: Remove previous execution report
    await fs.rm(reportPath, { force: true });

    let stdout = "";
    let stderr = "";
    let exitCode = 0;

    // Step 8: Execute Playwright tests
    console.log(`Starting Playwright execution for ${issueKey}...`);

    try {

        const result = await execAsync(
            `npx playwright test ${relativeTestDirectory}`,
            {
                cwd: projectRoot,
                windowsHide: true,
                maxBuffer: 10 * 1024 * 1024,
                env: {
                    ...process.env,
                    JIRA_ISSUE_KEY: issueKey
                }
            }
        );

        stdout = result.stdout;
        stderr = result.stderr;

    } catch (error: any) {

        // Playwright returns a non-zero exit code when tests fail.
        // We still need to read the generated execution report.
        stdout = error.stdout ?? "";
        stderr = error.stderr ?? "";

        exitCode = typeof error.code === "number"
            ? error.code
            : 1;
    }

    // Step 9: Display terminal output
    console.log("\n===== PLAYWRIGHT EXECUTION OUTPUT =====");
    console.log(stdout);

    if (stderr) {
        console.log("\n===== PLAYWRIGHT ERROR OUTPUT =====");
        console.log(stderr);
    }

    // Step 10: Verify JSON report exists
    try {

        await fs.access(reportPath);

    } catch {

        throw new Error(
            `Playwright execution report was not generated.\n` +
            `Exit code: ${exitCode}\n` +
            `Standard Output:\n${stdout}\n` +
            `Standard Error:\n${stderr}`
        );
    }

    // Step 11: Read JSON execution report
    const reportContent = await fs.readFile(
        reportPath,
        "utf-8"
    );

    const reportData = JSON.parse(reportContent);

    if (!reportData.stats) {
        throw new Error(
            "Invalid Playwright report: execution statistics are missing."
        );
    }

    const stats = reportData.stats;

    // Step 12: Return actual execution results
    return {

        issueKey,

        executionStatus: exitCode === 0
            ? "Completed"
            : "Completed with failures",

        totalPassed: stats.expected ?? 0,
        totalFailed: stats.unexpected ?? 0,
        totalSkipped: stats.skipped ?? 0,
        totalFlaky: stats.flaky ?? 0,

        reportPath,

        htmlReportPath: path.join(
            projectRoot,
            "playwright-report",
            "index.html"
        ),

        exitCode,

        terminalOutput: stdout.slice(-3000),
        terminalErrors: stderr.slice(-3000)
    };
}
