
import { extractTextFromADF } from "./adfParser";

export function createStructuredStory(story: any) {
    const content = story.description?.content || [];

    let userStory = "";
    const acceptanceCriteria: string[] = [];
    let criteriaSource = "Not specified";
    let insideAcceptanceCriteria = false;

    for (const block of content) {
        const blockText = extractTextFromADF(block).trim();

        // Identify the acceptance criteria heading
        if (blockText.toLowerCase().includes("acceptance criteria")) {
            insideAcceptanceCriteria = true;

            if (blockText.toLowerCase().includes("proposed")) {
                criteriaSource = "Proposed for our exercise";
            }
            continue;
        }

        // Extract acceptance criteria
        if (insideAcceptanceCriteria) {
            if (block.type === "orderedList" ||
                block.type === "bulletList") {

                for (const item of block.content || []) {
                    const criterion = extractTextFromADF(item).trim();

                    if (criterion) {
                        acceptanceCriteria.push(criterion);
                    }
                }
            } else if (blockText) {
                acceptanceCriteria.push(blockText);
            }
        } else if (blockText) {
            userStory += (userStory ? "\n" : "") + blockText;
        }
    }

    return {
        issueKey: story.key,
        summary: story.summary,
        issueType: story.issueType,
        status: story.status,
        userStory,
        acceptanceCriteria,
        criteriaSource,
        labels: story.labels
    };
}
