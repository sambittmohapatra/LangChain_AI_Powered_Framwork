
import "dotenv/config";

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";
import { readFile, mkdir, writeFile } from "node:fs/promises";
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

type TestCase = z.infer<typeof TestCaseSchema>;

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

const PAGE_OBJECT_CLASS = "AutomationExercisePages";

function getPageObjectMethods(pageObjectCode: string): Set<string> {
    if (!new RegExp(`export\\s+class\\s+${PAGE_OBJECT_CLASS}\\b`).test(pageObjectCode)) {
        throw new Error(
            `Generated page object must export the ${PAGE_OBJECT_CLASS} class.`
        );
    }

    return new Set(
        [...pageObjectCode.matchAll(/^\s*(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)]
            .map((match) => match[1])
    );
}

export function validateTestSpec(
    testSpecCode: string,
    pageObjectCode: string,
    issueKey: string,
    testCase?: TestCase
): void {
    const importPath = `../../pages/${issueKey}-Pages.page.js`;
    const expectedImport = new RegExp(
        `import\\s*\\{\\s*${PAGE_OBJECT_CLASS}\\s*\\}\\s*from\\s*["']${importPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`
    );

    if (!expectedImport.test(testSpecCode)) {
        throw new Error(
            `Generated test must import ${PAGE_OBJECT_CLASS} from "${importPath}".`
        );
    }

    const methods = getPageObjectMethods(pageObjectCode);
    const instances = [
        ...testSpecCode.matchAll(
            new RegExp(`\\b(?:const|let)\\s+(\\w+)\\s*=\\s*new\\s+${PAGE_OBJECT_CLASS}\\s*\\(\\s*page\\s*\\)`, "g")
        )
    ].map((match) => match[1]);

    if (instances.length === 0) {
        throw new Error(
            `Generated test must instantiate ${PAGE_OBJECT_CLASS} with the Playwright page.`
        );
    }

    const missingMethods = new Set<string>();
    for (const instance of instances) {
        const instanceCalls = new RegExp(`\\b${instance}\\.(\\w+)\\s*\\(`, "g");
        for (const match of testSpecCode.matchAll(instanceCalls)) {
            if (!methods.has(match[1])) {
                missingMethods.add(match[1]);
            }
        }
    }

    if (missingMethods.size > 0) {
        throw new Error(
            `Generated test calls methods missing from ${PAGE_OBJECT_CLASS}: ` +
            `${[...missingMethods].join(", ")}. The shared page object was not overwritten.`
        );
    }

    const testCaseText = testCase
        ? `${testCase.scenario} ${testCase.steps.join(" ")} ${testCase.testData}`
        : "";
    const requiresEmptyFields = /\b(empty|blank)\b/i.test(testCaseText);
    const emptyStringAction = new RegExp(
        `\\.[A-Za-z_$][\\w$]*\\s*\\(\\s*(["'])\\s*\\1(?:\\s*,\\s*(["'])\\s*\\2)?\\s*\\)`
    );

    if (requiresEmptyFields && emptyStringAction.test(testSpecCode)) {
        throw new Error(
            "This test case requires empty fields. Leave them untouched and submit; " +
            "do not pass empty strings to page-object actions."
        );
    }
}

// Step 3: Create the reusable script generation function

export async function generateTestScript(
    issueKey: string,
    testCaseId: string,
    appUrl: string,
    savePageObject = false
) {

    // Read the existing Jira test case JSON

    const inputPath = `JIRA/output/${issueKey}-test-cases.json`;

    const fileContent = await readFile(inputPath, "utf-8");

    const parsedData = TestCaseFileSchema.parse(
        JSON.parse(fileContent)
    );

    // Select the requested test case

    const selectedTestCase = parsedData.testCases.find(
        (testCase) => testCase.testCaseId === testCaseId
    );

    if (!selectedTestCase) {
        throw new Error(`Test case ${testCaseId} was not found.`);
    }

    const outputDirectory = path.join(
        "tests",
        "generated",
        issueKey
    );
    const pagesDirectory = path.join("tests", "pages");
    const pageObjectPath = path.join(
        pagesDirectory,
        `${issueKey}-Pages.page.ts`
    );

    let existingPageObject: string | undefined;
    try {
        existingPageObject = await readFile(pageObjectPath, "utf-8");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
            throw error;
        }
    }

    const hasExpectedPageObjectClass =
        existingPageObject !== undefined &&
        new RegExp(`export\\s+class\\s+${PAGE_OBJECT_CLASS}\\b`).test(existingPageObject);
    const shouldSavePageObject =
        savePageObject || !hasExpectedPageObjectClass;
    const pageObjectContext = shouldSavePageObject
        ? "Generate the complete shared page object for every test case in this issue."
        : existingPageObject;

    if (!pageObjectContext) {
        throw new Error(`Shared page object is missing: ${pageObjectPath}`);
    }

    console.log(`Generating Playwright script for ${testCaseId}`);

    // Create Gemini model

    const model = new ChatGoogleGenerativeAI({
        model: "gemini-3.5-flash-lite",
        temperature: 0
    });

    // Ask Gemini to return structured code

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

SHARED PAGE OBJECT:
${pageObjectContext}

REQUIREMENTS:

1. Use Playwright Test (@playwright/test).
2. Follow Page Object Model (POM).
3. Generate the complete shared page-object module and the selected test's Playwright spec.
4. Use meaningful test names and assertions.
5. Use relative routes for navigation so Playwright's configured baseURL from .env is used.
   In page-object navigation methods, use waitUntil: "commit" and wait for a
   relevant locator to become visible instead of waiting for the full page load.
6. Implement and use Page Object Model consistently:
   - Create page-object classes based on distinct UI pages or components used across this issue's test cases.
   - Reuse the same class in every spec that interacts with the same page; do not create one class per test case.
   - The primary class name is exactly "${PAGE_OBJECT_CLASS}". Import and instantiate it in every spec; do not use aliases or alternate names.
   - Before writing the output, derive every method call used by all selected specs and ensure each method exists on that shared class with the exact matching name and parameter types.
   - If source code for the shared page object is provided above, do not change its API. Use only its declared methods in the spec.
   - Include the navigation, locators, actions, and assertions needed across all test cases in this issue.
   - The test spec must instantiate the page object and call its methods.
   - Do not place locators, direct fill/click calls, or direct page.goto calls in the test spec.
   - Every page-object method called by a spec must exist in the shared module with matching arguments.
   - Import the page object using this exact relative path:
     "../../pages/${issueKey}-Pages.page.js"
7. Include exactly one test case in the selected spec file. Do not copy tests
   for other cases from the issue suite into that spec.
8. For registration test cases that need an unused email, create a unique email
   at test runtime with Date.now() and pass it to the page object. Preserve
   the supplied email's local part and domain when forming the unique address.
   For test cases that require empty fields, do not call a fill or login helper
   with empty strings; leave the fields untouched, submit, and assert the
   expected validation or unauthenticated state.
9. Never invent credentials or other test data. If a password or email value is
   not supplied, use process.env.TEST_USER_EMAIL or process.env.TEST_USER_PASSWORD,
   explain the required environment variables in assumptions, and set readyToRun
   to false.
10. Do not invent application fields, selectors, requirements, credentials, or expected results.
11. If required information is missing, clearly mention it
    in assumptions and set readyToRun to false.
12. Follow Playwright's recommended locator strategies when defining locators in the Page Object Model.

13. Prefer locator strategies in this order, based on availability and suitability:
    - page.getByRole()
    - page.getByLabel()
    - page.getByPlaceholder()
    - page.getByTestId()
    - page.getByText()

14. Use page.locator() with CSS or XPath only when the above strategies are unavailable or unsuitable.

15. Never use absolute XPath, brittle CSS selectors, or dynamically generated class names when a reliable alternative exists.

16. Use accessible roles, names, labels, and placeholders wherever possible.

17. Do not invent locator attributes, accessible names, labels, placeholders, or test IDs. Use only information supported by the available application DOM or page inspection.

18. Ensure locators identify the intended elements uniquely. Use appropriate filtering or scoping when multiple matching elements exist.

19. Keep all locators inside the Page Object Model classes. Test specifications must interact with page elements through page-object methods.

20. Keep locator definitions readable and maintainable. Use meaningful locator variable names.

21. If the application DOM information is insufficient to identify a reliable locator, mention this in assumptions rather than guessing.
Return:
- pageObjectCode
- testSpecCode
- assumptions
- readyToRun
`;

    const generated = await structuredModel.invoke(prompt);

    const sharedPageObject = shouldSavePageObject
        ? generated.pageObjectCode
        : existingPageObject;
    if (!sharedPageObject) {
        throw new Error(`Shared page object is missing: ${pageObjectPath}`);
    }
    validateTestSpec(
        generated.testSpecCode,
        sharedPageObject,
        issueKey,
        selectedTestCase
    );

    // Create output folders
    await mkdir(outputDirectory, { recursive: true });
    await mkdir(pagesDirectory, { recursive: true });

    if (shouldSavePageObject) {
        await writeFile(
            pageObjectPath,
            sharedPageObject,
            "utf-8"
        );
    }

    // Save the selected test spec

    const testSpecPath = path.join(
        outputDirectory,
        `${testCaseId}.spec.ts`
    );

    await writeFile(
        testSpecPath,
        generated.testSpecCode,
        "utf-8"
    );

    console.log("\nGenerated files:");

    if (shouldSavePageObject) {
        console.log(pageObjectPath);
    }

    console.log(testSpecPath);

    console.log("\nAssumptions and missing information:");
    console.log(generated.assumptions);

    console.log("\nReady to run:", generated.readyToRun);

    return {
        testCaseId,
        pageObjectPath,
        testSpecPath,
        assumptions: generated.assumptions,
        readyToRun: generated.readyToRun
    };
}

// Step 4: Create a function for chatbot integration

export async function generateTestScriptsForJira(
    issueKey: string,
    testCaseId?: string,
    suppliedUrl?: string
) {

    // Validate Jira issue key

    if (!issueKey || !/^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
        throw new Error("Please provide a valid Jira issue key, e.g. KAN-2.");
    }

    // Get application URL

    const appUrl = suppliedUrl ?? process.env.BASEURL;

    if (!appUrl) {
        throw new Error(
            "BASEURL must be set in the .env file or provided as an application URL."
        );
    }

    // Generate one selected test case

    if (testCaseId && testCaseId.toLowerCase() !== "all") {

        return [
            await generateTestScript(
                issueKey,
                testCaseId,
                appUrl,
                false
            )
        ];
    }

    // Read all test cases

    const inputPath = path.join(
        "JIRA",
        "output",
        `${issueKey}-test-cases.json`
    );

    const fileContent = await readFile(inputPath, "utf-8");

    const parsedData = TestCaseFileSchema.parse(
        JSON.parse(fileContent)
    );

    if (parsedData.testCases.length === 0) {
        throw new Error(`No test cases were found for ${issueKey}.`);
    }

    const results = [];

    // Generate the shared Page Object using the first test case.
    // Generate only the individual specs for the remaining cases.

    for (let i = 0; i < parsedData.testCases.length; i++) {

        const testCase = parsedData.testCases[i];

        const result = await generateTestScript(
            issueKey,
            testCase.testCaseId,
            appUrl,
            i === 0
        );

        results.push(result);
    }

    return results;
}

// Step 5: Allow execution from the terminal

async function main() {

    const [issueKey, testCaseOrUrl, suppliedUrl] =
        process.argv.slice(2);

    if (!issueKey) {
        console.log(
            "Usage: npx tsx Agents/TestScript_Generator.ts <ISSUE_KEY> [TEST_CASE_ID|all] [APP_URL]"
        );
        return;
    }

    const testCaseId =
        testCaseOrUrl && !/^https?:\/\//i.test(testCaseOrUrl)
            ? testCaseOrUrl
            : undefined;

    const appUrl =
        suppliedUrl ??
        (testCaseOrUrl && /^https?:\/\//i.test(testCaseOrUrl)
            ? testCaseOrUrl
            : undefined);

    const results = await generateTestScriptsForJira(
        issueKey,
        testCaseId,
        appUrl
    );

    console.log("\nPlaywright Script Generation Completed!");

    console.log(JSON.stringify(results, null, 2));
}

// Step 6: Prevent main() from running during import

const currentFile = path.resolve(__filename);

const executedFile = process.argv[1]
    ? path.resolve(process.argv[1])
    : "";

if (currentFile === executedFile) {
    main().catch((error) => {
        console.error("Test Script Generation Failed:", error);
        process.exitCode = 1;
    });
}
