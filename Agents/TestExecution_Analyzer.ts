
import fs from "node:fs";
import path from "node:path";
import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

// STEP 1: Initialize Gemini

const model = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0
});

// STEP 2: Define test result structure

interface TestResult {
    testName: string;
    suitePath: string;
    status: string;
    duration: number;
    errors: unknown[];
}

// STEP 3: Export analyzer function

export async function analyzeTestExecution(issueKey: string) {

    if (!/^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
        throw new Error(`Invalid Jira issue key: ${issueKey}`);
    }

    // Build dynamic report path

    const reportPath = path.join(
        process.cwd(),
        "test-results",
        `${issueKey}-execution.json`
    );

    // STEP 4: Check execution report

    if (!fs.existsSync(reportPath)) {
        throw new Error(
            `Execution report not found for ${issueKey}: ${reportPath}`
        );
    }

    // STEP 5: Read JSON report

    const reportData = JSON.parse(
        fs.readFileSync(reportPath, "utf-8")
    );

    if (!reportData.stats || !reportData.suites) {
        throw new Error(
            "Invalid Playwright report. Statistics or test suites are missing."
        );
    }

    const stats = reportData.stats;

    console.log(`Reading execution report for ${issueKey}...`);

    // STEP 6: Extract individual test results

    const testResults: TestResult[] = [];

    function extractTestResults(
        suites: any[],
        parentPath = ""
    ): void {

        for (const suite of suites) {

            const currentPath = parentPath
                ? `${parentPath} > ${suite.title}`
                : suite.title;

            // Extract tests from current suite

            for (const spec of suite.specs ?? []) {

                for (const test of spec.tests ?? []) {

                    const results = test.results ?? [];

                    const result = results.length > 0
                        ? results[results.length - 1]
                        : undefined;

                    testResults.push({

                        testName: spec.title,

                        suitePath: currentPath,

                        status: result?.status ?? "unknown",

                        duration: result?.duration ?? 0,

                        errors: result?.errors ?? []

                    });
                }
            }

            // Recursively inspect nested suites

            if (suite.suites?.length > 0) {

                extractTestResults(
                    suite.suites,
                    currentPath
                );

            }
        }
    }

    extractTestResults(reportData.suites);

    // STEP 7: Prepare execution data for Gemini

    const executionData = {

        issueKey,

        statistics: {
            passed: stats.expected ?? 0,
            failed: stats.unexpected ?? 0,
            skipped: stats.skipped ?? 0,
            flaky: stats.flaky ?? 0
        },

        individualTestResults: testResults

    };

    // STEP 8: Prepare Gemini prompt

    const prompt = `
You are an expert QA Automation Engineer.

Analyze the following actual Playwright execution results.

JIRA ISSUE: ${issueKey}

Provide the following:

1. Overall execution summary.
2. Total passed, failed, skipped and flaky tests.
3. Individual test results.
4. Explain failure reasons using the available error messages.
5. Identify whether the failure appears related to:
   - Application behaviour
   - Test data
   - Locator or selector issues
   - Automation code
   - Environment or configuration
6. Suggest practical next steps for failed tests.
7. Explain skipped tests separately.

IMPORTANT INSTRUCTIONS:

- Use only the supplied execution data.
- Never invent test results.
- Never assume a test failed if its status is passed.
- Use actual error messages when explaining failures.
- If error details are unavailable, clearly mention that.
- Do not claim that a suggested fix has been applied.
- Distinguish actual failures from skipped tests.
- If the root cause cannot be confirmed, describe it as a possible cause.

ACTUAL PLAYWRIGHT EXECUTION DATA:

${JSON.stringify(executionData, null, 2)}
`;

    // STEP 9: Send execution data to Gemini

    console.log("\n===== GEMINI ANALYSIS STARTED =====");

    const response = await model.invoke(prompt);

    // STEP 10: Return analysis to caller

    return {

        issueKey,

        executionSummary: executionData.statistics,

        individualTestResults: testResults,

        analysis: typeof response.content === "string"
    ? response.content
    : response.content
        .map((item: any) =>
            item.type === "text" ? item.text : ""
        )
        .filter(Boolean)
        .join("\n"),

        reportPath

    };
}

// STEP 11: Support standalone execution

async function main() {

    const issueKey = process.argv[2];

    if (!issueKey) {
        throw new Error(
            "Please provide a Jira issue key. Example: KAN-2"
        );
    }

    const result = await analyzeTestExecution(issueKey);

    console.log("\n===== PLAYWRIGHT EXECUTION SUMMARY =====");

    console.log(
        JSON.stringify(result.executionSummary, null, 2)
    );

    console.log("\n===== AI TEST EXECUTION ANALYSIS =====\n");

    console.log(result.analysis);

}

// Run main only when this file is executed directly

const currentFile = path.resolve(__filename);

const executedFile = process.argv[1]
    ? path.resolve(process.argv[1])
    : "";

if (currentFile === executedFile) {

    main().catch(error => {
        console.error("Execution Analyzer Error:", error);
    });

}
