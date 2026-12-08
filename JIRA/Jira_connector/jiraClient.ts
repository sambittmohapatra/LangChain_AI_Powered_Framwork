
import "dotenv/config";

const JIRA_BASE_URL = process.env.JIRA_BASE_URL;
const JIRA_EMAIL = process.env.JIRA_EMAIL;
const JIRA_API_TOKEN = process.env.JIRA_API_TOKEN;

// Check whether credentials are available
if (!JIRA_BASE_URL || !JIRA_EMAIL || !JIRA_API_TOKEN) {
    throw new Error("Jira credentials are missing in the .env file");
}

// Convert email and API token into Basic Authentication
const auth = Buffer.from(
    `${JIRA_EMAIL}:${JIRA_API_TOKEN}`
).toString("base64");

// Function to retrieve a Jira story
export async function getJiraStory(issueKey: string) {

    const url = `${JIRA_BASE_URL.replace(/\/$/, "")}/rest/api/3/issue/${encodeURIComponent(issueKey)}?fields=summary,description,issuetype,status,labels,attachment`;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Authorization": `Basic ${auth}`,
            "Accept": "application/json"
        }
    });

    // Handle API errors
    if (!response.ok) {
        const errorDetails = await response.text();
        throw new Error(
            `Jira API Error: ${response.status} - ${errorDetails}`
        );
    }

    const issue = await response.json();

    return {
        key: issue.key,
        summary: issue.fields.summary,
        description: issue.fields.description,
        issueType: issue.fields.issuetype?.name,
        status: issue.fields.status?.name,
        labels: issue.fields.labels,

        // Extract attachment details from Jira
        attachments: (issue.fields.attachment || []).map((file: any) => ({
            id: file.id,
            filename: file.filename,
            mimeType: file.mimeType,
            size: file.size,
            content: file.content
        }))
    };
}
