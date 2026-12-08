
import "dotenv/config";
console.log("API Key Loaded:", !!process.env.GOOGLE_API_KEY);
import { createAgent } from "langchain";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { closePlaywrightBrowser, playwrightTools } from "./playwright_tools.js";


async function main() {

  console.log("Creating the first LangChain Agent...");

  // Step 1: Create Gemini model
  const model = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    temperature: 0,
  });

  // Step 2: Create LangChain Agent
  const agent = createAgent({
    model: model,
    tools: playwrightTools,
    systemPrompt: `You are an expert QA Automation Engineer.
    You help test web applications using Playwright.
    Always provide accurate, structured and clear answers.
    Never invent test results or application details.
    Use browser tools only when the user asks you to interact with a web application.
    Ask for explicit confirmation before performing irreversible or account-changing actions.`
  });

  // Step 3: Send a message to the Agent
  try {
    const result = await agent.invoke({
      messages: [

        {
          role: "user",

          content: `"Website: https://www.saucedemo.com/

Perform the following tasks:

Open the application.

Inspect the login page and identify the available input fields and buttons.

Identify the important test scenarios for the login functionality.

Create Playwright test cases using TypeScript.

Include positive and negative test scenarios:

Valid username and password

Invalid username and password

Empty username

Empty password

Logout functionality

Use Playwright Test (@playwright/test) syntax.

Follow the Page Object Model (POM) design pattern.

Include meaningful test names and assertions.

Return the complete test code with explanations."
creat the necesarry files and add to teh framework to rexecte`
        }
      ]
    });

    // Step 4: Print response
    console.log(result.messages.at(-1)?.content);
  } finally {
    await closePlaywrightBrowser();
  }
}

main().catch(console.error);
