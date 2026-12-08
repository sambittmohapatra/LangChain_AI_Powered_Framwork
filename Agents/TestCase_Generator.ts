
import "dotenv/config";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TestCaseResponseSchema } from "../JIRA/Jira_connector/testCaseSchema";

const model = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0
});

export async function generateTestCases(story: any) {

    const prompt = `
You are an experienced QA Automation Engineer.

Analyze the following Jira user story and generate test cases.

JIRA STORY:
${JSON.stringify(story, null, 2)}

Instructions:
1. Generate positive test cases.
2. Generate negative test cases.
3. Generate boundary test cases where requirements support them.
4. Generate validation test cases.
5. Do not invent requirements.
6. Identify unclear or missing requirements.
7. Return only valid JSON.
8.Do not include Markdown formatting.
9.Do not wrap the JSON response in *** json or *** code fences.
10. The response must start with { and end with }.

Required structure:
{
  "testCases": [
    {
      "testCaseId": "TC_001",
      "scenario": "Test scenario",
      "testType": "Positive",
      "preconditions": ["Precondition"],
      "steps": ["Step 1", "Step 2"],
      "testData": "Sample data",
      "expectedResult": "Expected result"
    }
  ]
}

testType must be one of:
Positive, Negative, Boundary, Validation.
`;

    const response = await model.invoke(prompt);

    const content = response.content;

if (typeof content !== "string") {
    throw new Error("Gemini did not return a text response.");
}

return JSON.parse(content);
}
