
import "dotenv/config";

import { createAgent } from "langchain";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

import {
    closePlaywrightBrowser,
    playwrightTools
} from "./playwright_tools.js";

import {
    generateTestCasesForJira
} from "../JIRA/Jira_connector/Jira_connector.js";

import {
    generateTestScriptsForJira
} from "./TestScript_Generator.js";

import {
    executePlaywrightTests
} from "./Playwright_Test_Executor.js";

import {
    analyzeTestExecution
} from "./TestExecution_Analyzer.js";

import { createInterface } from "readline/promises";
import { stdin, stdout } from "node:process";

// Extract Jira issue key

function extractIssueKey(input: string): string | null {

    const match = input.match(/\b[A-Z][A-Z0-9]+-\d+\b/);

    return match ? match[0] : null;
}

// Identify execution requests

function isExecutionRequest(input: string): boolean {

    const executionIntent =
        /\b(execute|run|rerun|re-run)\b/i.test(input);

    const testingIntent =
        /\b(tests?|test cases?|playwright tests?|test scripts?)\b/i.test(input);

    return executionIntent && testingIntent;
}

// TOOL 1: Generate Jira test cases

const generateJiraTestCasesTool = tool(
    async ({ issueKey }) => {

        const result = await generateTestCasesForJira(issueKey);

        return JSON.stringify({
            message: `Test cases generated successfully for ${result.issueKey}.`,
            issueKey: result.issueKey,
            generatedTestCases: result.generatedTestCases,
            storyFilePath: result.storyFilePath,
            testCaseFilePath: result.testCaseFilePath
        }, null, 2);

    },
    {
        name: "generate_test_cases_for_jira",

        description:
            "Generate test cases from a Jira story only when explicitly requested.",

        schema: z.object({
            issueKey: z.string()
                .regex(/^[A-Z][A-Z0-9]+-\d+$/)
        })
    }
);

// TOOL 2: Generate Playwright scripts

const generatePlaywrightScriptsTool = tool(
    async ({ issueKey, testCaseId }) => {

        const results = await generateTestScriptsForJira(
            issueKey,
            testCaseId
        );

        return JSON.stringify({
            message: `Playwright script generation completed for ${issueKey}.`,
            issueKey,
            generatedScripts: results
        }, null, 2);

    },
    {
        name: "generate_playwright_scripts",

        description:
            "Generate or regenerate Playwright scripts only when explicitly requested. Never use this tool for test execution.",

        schema: z.object({
            issueKey: z.string()
                .regex(/^[A-Z][A-Z0-9]+-\d+$/),

            testCaseId: z.string().optional()
        })
    }
);

// TOOL 3: Execute Playwright tests

const executePlaywrightTestsTool = tool(
    async ({ issueKey }) => {

        const result = await executePlaywrightTests(issueKey);

        return JSON.stringify({
            message: `Playwright execution completed for ${issueKey}.`,
            executionResults: result
        }, null, 2);

    },
    {
        name: "execute_playwright_tests",

        description:
            "Execute existing Playwright scripts only. Never generate or modify test scripts.",

        schema: z.object({
            issueKey: z.string()
                .regex(/^[A-Z][A-Z0-9]+-\d+$/)
        })
    }
);

// TOOL 4: Analyze Playwright execution results

const analyzeTestExecutionTool = tool(
    async ({ issueKey }) => {

        const result = await analyzeTestExecution(issueKey);

        return JSON.stringify({

            message: `Gemini execution analysis completed for ${issueKey}.`,

            issueKey: result.issueKey,

            executionSummary: result.executionSummary,

            individualTestResults: result.individualTestResults,

            analysis: result.analysis,

            reportPath: result.reportPath

        }, null, 2);

    },
    {
        name: "analyze_test_execution",

        description:
            "Analyze an existing Playwright JSON execution report using Gemini. Explain passed, failed and skipped tests, identify possible failure causes and suggest next steps. Never execute or regenerate tests.",

        schema: z.object({
            issueKey: z.string()
                .regex(/^[A-Z][A-Z0-9]+-\d+$/)
                .describe("Jira issue key, for example KAN-2")
        })
    }
);

// MAIN CHATBOT

async function main() {

    console.log("\n==================================");
    console.log("       AI QA AUTOMATION CHATBOT");
    console.log("==================================");

    // STEP 1: Initialize Gemini

    const model = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash-lite",
        temperature: 0
    });

    // STEP 2: Register tools

    const allTools = [

        ...playwrightTools,

        generateJiraTestCasesTool,

        generatePlaywrightScriptsTool,

        executePlaywrightTestsTool,

        analyzeTestExecutionTool

    ];

    // STEP 3: Create LangChain agent

    const agent = createAgent({

        model,

        tools: allTools,

        systemPrompt: `
You are an AI QA Automation Assistant.

Your responsibilities:
- Help with software testing.
- Inspect web applications using Playwright.
- Generate test cases from Jira stories.
- Generate Playwright scripts.
- Execute existing Playwright scripts.
- Analyze Playwright execution reports using Gemini.

TOOL SELECTION RULES:

1. Jira test case generation:
Use generate_test_cases_for_jira only when explicitly requested.

2. Playwright script generation:
When the user explicitly requests Playwright script generation, you MUST call
generate_playwright_scripts. Never draft or modify generated spec/POM files
directly. If the tool reports a validation error, report that error instead of
claiming the script was generated.

3. Playwright execution:
Use execute_playwright_tests only when the user requests execution.
Never regenerate scripts during execution.

4. Execution analysis:
Use analyze_test_execution when the user asks to analyze,
explain, investigate or review Playwright execution results.

EXECUTION RULES:

- Execute existing scripts only.
- Never generate scripts during execution.
- Report actual execution results.
- Distinguish completed execution from successful tests.

ANALYSIS RULES:

- Read the existing JSON execution report.
- Use actual test results and error messages.
- Explain possible failure causes.
- Suggest practical next steps.
- Never invent root causes.
- Never claim suggested fixes have been implemented.

GENERAL RULES:

- Use the exact Jira issue key provided.
- Ask for the issue key if missing.
- Never automatically read all Jira stories.
- Never invent test results.
- Never claim a file was created unless the tool succeeded.
`
    });

    // STEP 4: Create terminal interface

    const rl = createInterface({
        input: stdin,
        output: stdout
    });

    const conversation: any[] = [];

    try {

        console.log("\nChatbot is ready!");

        console.log("\nAvailable capabilities:");
        console.log("1. Jira Test Case Generation");
        console.log("2. Playwright Browser Automation");
        console.log("3. Playwright Test Script Generation");
        console.log("4. Playwright Test Execution");
        console.log("5. Gemini Test Execution Analysis");

        console.log("\nType 'exit' to stop the chatbot.\n");

        while (true) {

            const userInput = await rl.question("You: ");

            if (userInput.trim().toLowerCase() === "exit") {

                console.log("\nClosing chatbot...");

                break;
            }

            if (!userInput.trim()) {
                continue;
            }

            try {

                // STEP 5: Direct execution routing

                if (isExecutionRequest(userInput)) {

                    const issueKey = extractIssueKey(userInput);

                    if (!issueKey) {

                        console.log(
                            "\nAI Assistant: Please provide a Jira issue key, for example KAN-2.\n"
                        );

                        continue;
                    }

                    console.log(
                        `\nExecution request detected for ${issueKey}.`
                    );

                    console.log(
                        "Using existing Playwright scripts. No regeneration will occur.\n"
                    );

                    const executionResult =
                        await executePlaywrightTests(issueKey);

                    console.log("\n===== EXECUTION SUMMARY =====");

                    console.log(
                        JSON.stringify({
                            issueKey: executionResult.issueKey,
                            executionStatus: executionResult.executionStatus,
                            totalPassed: executionResult.totalPassed,
                            totalFailed: executionResult.totalFailed,
                            totalSkipped: executionResult.totalSkipped,
                            totalFlaky: executionResult.totalFlaky,
                            exitCode: executionResult.exitCode,
                            reportPath: executionResult.reportPath,
                            htmlReportPath: executionResult.htmlReportPath
                        }, null, 2)
                    );

                    conversation.push(
                        {
                            role: "user",
                            content: userInput
                        },
                        {
                            role: "assistant",
                            content: JSON.stringify(executionResult)
                        }
                    );

                    continue;
                }

                // STEP 6: Gemini handles other requests

                conversation.push({
                    role: "user",
                    content: userInput
                });

                const result = await agent.invoke({
                    messages: conversation
                });

                conversation.splice(
                    0,
                    conversation.length,
                    ...result.messages
                );

                const response =
                    result.messages.at(-1)?.content;

                console.log(
                    "\nAI Assistant:",
                    response,
                    "\n"
                );

            } catch (error) {

                console.error("\nAgent Error:", error);

            }
        }

    } finally {

        rl.close();

        await closePlaywrightBrowser();

        console.log("Chatbot stopped.");

    }
}

main().catch(console.error);
