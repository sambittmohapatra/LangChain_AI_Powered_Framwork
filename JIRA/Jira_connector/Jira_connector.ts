
import { getJiraStory } from "./jiraClient";
import { extractTextFromADF } from "./adfParser";
import { mkdir, writeFile } from "node:fs/promises";
import { createStructuredStory } from "./structuredStory";
import { generateTestCases } from "../../Agents/TestCase_Generator";

async function main() {

    // Get Jira ticket ID from terminal
    const issueKey = process.argv[2];

    if (!issueKey) {
        console.log("Please provide a Jira issue key.");
        console.log("Example: npm run start -- KAN-1");
        return;
    }

    try {
        console.log(`Reading Jira story: ${issueKey}`);

        const story = await getJiraStory(issueKey);

        // Convert Jira response into structured data
        const structuredStory = createStructuredStory(story);

        const generatedTestCases = await generateTestCases(structuredStory);

        console.log("\nGenerated Test Cases:");
        console.log(JSON.stringify(generatedTestCases, null, 2));

        const testCaseFilePath = `JIRA/output/${issueKey}-test-cases.json`;

        await writeFile(
            testCaseFilePath,
            JSON.stringify(generatedTestCases, null, 2),
            "utf-8"
        );

        console.log(`Test cases saved: ${testCaseFilePath}`);

        // Create output folder automatically
        await mkdir("JIRA/output", { recursive: true });

        // Save structured data as JSON
        const filePath = `JIRA/output/${issueKey}.json`;

        await writeFile(
            filePath,
            JSON.stringify(structuredStory, null, 2),
            "utf-8"
        );

        console.log("\nStructured Story:");
        console.log(JSON.stringify(structuredStory, null, 2));

        console.log(`\nJSON file saved: ${filePath}`);

        const descriptionText = extractTextFromADF(story.description);

        console.log("\nClean Jira Description:");
        console.log(descriptionText);

        console.log("\nJira Story Retrieved Successfully!");
        console.log(JSON.stringify(story, null, 2));

    } catch (error) {
        console.error("Failed to retrieve Jira story:", error);
    }
}

main();
