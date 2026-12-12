
import { getJiraStory } from "./jiraClient";
import { mkdir, writeFile } from "node:fs/promises";
import { createStructuredStory } from "./structuredStory";
import { generateTestCases } from "../../Agents/TestCase_Generator";
import path from "node:path";

// Reusable function for chatbot and other agents
export async function generateTestCasesForJira(issueKey: string) {

    if (!issueKey || !/^[A-Z][A-Z0-9]+-\d+$/.test(issueKey)) {
        throw new Error("Please provide a valid Jira issue key, e.g. KAN-2.");
    }

    try {
        console.log(`Reading Jira story: ${issueKey}`);

        // Step 1: Fetch Jira story from Jira Cloud
        const story = await getJiraStory(issueKey);

        // Step 2: Convert Jira response into structured data
        const structuredStory = createStructuredStory(story);

        // Step 3: Generate test cases using Gemini
        const generatedTestCases = await generateTestCases(structuredStory);

        // Step 4: Create output folder if it does not exist
        await mkdir("JIRA/output", { recursive: true });

        // Step 5: Save generated test cases
        const testCaseFilePath = `JIRA/output/${issueKey}-test-cases.json`;

        await writeFile(
            testCaseFilePath,
            JSON.stringify(generatedTestCases, null, 2),
            "utf-8"
        );

        // Step 6: Save structured Jira story
        const storyFilePath = `JIRA/output/${issueKey}.json`;

        await writeFile(
            storyFilePath,
            JSON.stringify(structuredStory, null, 2),
            "utf-8"
        );

        console.log(`Test cases saved: ${testCaseFilePath}`);
        console.log(`Structured story saved: ${storyFilePath}`);

        // Step 7: Return results to the chatbot or another caller
        return {
            issueKey,
            structuredStory,
            generatedTestCases,
            storyFilePath,
            testCaseFilePath
        };

    } catch (error) {
        console.error("Jira test case generation failed:", error);
        throw error;
    }
}

// Terminal execution function
async function main() {

    const issueKey = process.argv[2];

    if (!issueKey) {
        console.log("Please provide a Jira issue key.");
        console.log("Example: npm run start -- KAN-1");
        return;
    }

    try {
        const result = await generateTestCasesForJira(issueKey);

        console.log("\nGenerated Test Cases:");
        console.log(JSON.stringify(result.generatedTestCases, null, 2));

        console.log("\nStructured Story:");
        console.log(JSON.stringify(result.structuredStory, null, 2));

        console.log("\nJira Test Case Generation Completed!");

    } catch (error) {
        console.error("Failed to generate Jira test cases:", error);
        process.exitCode = 1;
    }
}

// Run main() only when this file is executed directly.
// Do not run main() when the chatbot imports this module.
const currentFile = path.resolve(__filename);
const executedFile = process.argv[1]
    ? path.resolve(process.argv[1])
    : "";

if (currentFile === executedFile) {
    main().catch(console.error);
}
