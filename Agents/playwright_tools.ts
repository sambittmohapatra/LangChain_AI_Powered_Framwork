import { tool } from "@langchain/core/tools";
import { chromium, type Browser, type Page } from "playwright";
import { z } from "zod";

let browser: Browser | undefined;
let browserPromise: Promise<Browser> | undefined;
let page: Page | undefined;
let pagePromise: Promise<Page> | undefined;

async function getBrowser(): Promise<Browser> {
  if (browser?.isConnected()) {
    return browser;
  }

  if (!browserPromise) {
    browserPromise = chromium.launch({ headless: false });
  }

  browser = await browserPromise;
  browserPromise = undefined;
  return browser;
}

async function getPage(): Promise<Page> {
  if (page && !page.isClosed()) {
    return page;
  }

  if (!pagePromise) {
    pagePromise = (async () => (await getBrowser()).newPage())();
  }

  page = await pagePromise;
  pagePromise = undefined;
  return page;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export const playwrightTools = [
  tool(
    async ({ url }) => {
      if (!isHttpUrl(url)) {
        throw new Error("Only HTTP and HTTPS URLs are allowed.");
      }

      const currentPage = await getPage();
      await currentPage.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      return `Opened ${currentPage.url()}\nTitle: ${await currentPage.title()}`;
    },
    {
      name: "open_web_page",
      description: "Open an HTTP or HTTPS web page in the Playwright browser.",
      schema: z.object({ url: z.string().url() }),
    }
  ),
  tool(
    async () => {
      const currentPage = await getPage();
      const text = await currentPage.locator("body").innerText({ timeout: 10_000 });
      return `Page: ${currentPage.url()}\nTitle: ${await currentPage.title()}\n\n${text.slice(0, 12_000)}`;
    },
    {
      name: "inspect_web_page",
      description: "Read the title and visible text of the currently open page.",
      schema: z.object({}),
    }
  ),
  tool(
    async ({ selector }) => {
      const currentPage = await getPage();
      await currentPage.locator(selector).click({ timeout: 10_000 });
      return `Clicked element matching: ${selector}`;
    },
    {
      name: "click_web_element",
      description: "Click an element using a Playwright locator, such as a CSS selector or get-by-text selector.",
      schema: z.object({ selector: z.string().min(1) }),
    }
  ),
  tool(
    async ({ selector, value }) => {
      const currentPage = await getPage();
      await currentPage.locator(selector).fill(value, { timeout: 10_000 });
      return `Filled element matching: ${selector}`;
    },
    {
      name: "fill_web_input",
      description: "Fill a text input or textarea using a Playwright locator.",
      schema: z.object({
        selector: z.string().min(1),
        value: z.string(),
      }),
    }
  ),


  tool(
    async () => {
      const currentPage = await getPage();

      const elements = await currentPage.locator(
        "input, button, textarea, select, a"
      ).evaluateAll((elements) => {

        return elements.map((element) => {

          const el = element as HTMLElement;

          return {
            tagName: el.tagName,
            type: el.getAttribute("type"),
            name: el.getAttribute("name"),
            id: el.id,
            placeholder: el.getAttribute("placeholder"),
            text: el.innerText?.trim(),
            ariaLabel: el.getAttribute("aria-label"),
            testId: el.getAttribute("data-test")
          };

        });

      });

      return JSON.stringify(elements, null, 2);
    },
    {
      name: "get_page_elements",
      description:
        "Identify all input fields, buttons, textareas, dropdowns and links on the current webpage.",
      schema: z.object({})
    }
  ),

];

export async function closePlaywrightBrowser(): Promise<void> {
  if (browser) {
    await browser.close();
  }

  browser = undefined;
  browserPromise = undefined;
  page = undefined;
  pagePromise = undefined;
}
