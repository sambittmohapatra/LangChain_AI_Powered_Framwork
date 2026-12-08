
import { z } from "zod";

// Define the structure of one test case
export const TestCaseSchema = z.object({
    testCaseId: z.string(),
    scenario: z.string(),

    testType: z.enum([
        "Positive",
        "Negative",
        "Boundary",
        "Validation"
    ]),

    preconditions: z.array(z.string()),
    steps: z.array(z.string()),
    testData: z.string(),
    expectedResult: z.string()
});

// Define the complete response
export const TestCaseResponseSchema = z.object({
    testCases: z.array(TestCaseSchema)
});

// Generate TypeScript type from Zod schema
export type TestCaseResponse = z.infer<
    typeof TestCaseResponseSchema
>;
