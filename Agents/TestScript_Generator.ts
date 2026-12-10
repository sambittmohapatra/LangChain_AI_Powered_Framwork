
import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { readFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// Step 1: Define the structure of the input test cases
const TestCaseSchema = z.object({
    testCaseId: z.string(),
    scenario: z.string(),
    testType: z.string(),
    preconditions: z.array(z.string()),
    steps: z.array(z.string()),
    testData: z.string(),
    expectedResult: z.string()
});

const TestCaseFileSchema = z.object({
    testCases: z.array(TestCaseSchema)
});

// Step 2: Define the structure of Gemini's response
const GeneratedScriptSchema = z.object({
    pageObjectCode: z.string(),
    testSpecCode: z.string(),
    assumptions: z.array(z.string()),
    readyToRun: z.boolean()
});

export async function generateTestScript(
    issueKey: string,
    testCaseId: string,
    appUrl: string
) {
    // Step 3: Read the existing Jira test case JSON
    const inputPath = `JIRA/output/${issueKey}-test-cases.json`;

    const fileContent = await readFile(inputPath, "utf-8");
    const parsedData = TestCaseFileSchema.parse(
        JSON.parse(fileContent)
    );

    // Step 4: Select the requested test case
    const selectedTestCase = parsedData.testCases.find(
        (testCase) => testCase.testCaseId === testCaseId
    );

    if (!selectedTestCase) {
        throw new Error(`Test case ${testCaseId} was not found.`);
    }

    console.log(`Generating Playwright script for ${testCaseId}`);

    // Step 5: Create Gemini model
    const model = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash-lite",
        temperature: 0
    });

    // Step 6: Ask Gemini to return structured code
    const structuredModel = model.withStructuredOutput(
        GeneratedScriptSchema
    );

    const prompt = `
You are an expert QA Automation Engineer.

Convert the following approved test case into Playwright TypeScript code.

APPLICATION BASE URL (use Playwright's configured baseURL; do not hardcode this URL):
${appUrl}

TEST CASE:
${JSON.stringify(selectedTestCase, null, 2)}

TEST CASES IN THIS ISSUE:
${JSON.stringify(parsedData.testCases, null, 2)}

REQUIREMENTS:

1. Use Playwright Test (@playwright/test).
2. Follow Page Object Model (POM).
3. Generate a complete shared Page Object and the selected test's Playwright spec.
4. Use meaningful test names and assertions.
5. Use relative routes for navigation so Playwright's configured baseURL from .env is used.
6. Implement and use Page Object Model consistently:
   - Create one shared class named SignupPage for the signup functionality in this issue.
   - Include the navigation, locators, actions, and assertions needed across all test cases in this issue.
   - The test spec must instantiate the page object and call its methods.
   - Do not place locators, direct fill/click calls, or direct page.goto calls in the test spec.
   - Import the page object using this exact relative path:
     "../../pages/${issueKey}-SignupPage.page.js"
7. For registration test cases that need an unused email, create a unique email
   at test runtime with Date.now() and pass it to the page object. Preserve the
   supplied email's local part and domain when forming the unique address.
8. Do not invent application fields, selectors, requirements,
   credentials, or expected results.
9. If required information is missing, clearly mention it
   in assumptions and set readyToRun to false.
10. Do not claim that the generated test has passed.
11. Return complete source code, without Markdown code fences.
12. Format both files as readable, multi-line TypeScript. Do not minify the code
    or put the entire file on one line.
13. Return pageObjectCode containing the complete shared SignupPage class for
    the full test case suite, not a class limited to the selected test case.

Return:
- pageObjectCode
- testSpecCode
- assumptions
- readyToRun
`;

    const generated = await structuredModel.invoke(prompt);

    // Step 7: Create output folders
    const outputDirectory = path.join(
        "tests",
        "generated",
        issueKey
    );
    const pagesDirectory = path.join("tests", "pages");

    await mkdir(outputDirectory, { recursive: true });
    await mkdir(pagesDirectory, { recursive: true });

    // Step 8: Save the shared Page Object and the selected test spec
    const pageObjectPath = path.join(
        pagesDirectory,
        `${issueKey}-SignupPage.page.ts`
    );

    const testSpecPath = path.join(
        outputDirectory,
        `${testCaseId}.spec.ts`
    );

    await writeFile(
        pageObjectPath,
        generated.pageObjectCode,
        "utf-8"
    );

    await writeFile(
        testSpecPath,
        generated.testSpecCode,
        "utf-8"
    );

    await rm(
        path.join(outputDirectory, `${testCaseId}.page.ts`),
        { force: true }
    );
    await rm(
        path.join(pagesDirectory, `${issueKey}-${testCaseId}.page.ts`),
        { force: true }
    );

    console.log("\nGenerated files:");
    console.log(pageObjectPath);
    console.log(testSpecPath);

    console.log("\nAssumptions and missing information:");
    console.log(generated.assumptions);

    console.log("\nReady to run:", generated.readyToRun);

    return generated;
}

// Step 9: Allow execution from the terminal
async function main() {
    const [issueKey, testCaseId, suppliedUrl] =
        process.argv.slice(2);

    if (!issueKey || !testCaseId) {
        console.log(
            "Usage: npx tsx Agents/TestScript_Generator.ts KAN-1 TC_001 [APP_URL]"
        );
        return;
    }

    const appUrl = suppliedUrl ?? process.env.BASEURL;

    if (!appUrl) {
        throw new Error(
            "BASEURL must be set in the .env file or provided as APP_URL."
        );
    }

    await generateTestScript(issueKey, testCaseId, appUrl);
}

main().catch((error) => {
    console.error("Test Script Generation Failed:", error);
    process.exitCode = 1;
});
