
import ExcelJS from "exceljs";
import { readFile } from "fs/promises";

async function exportTestCasesToExcel(issueKey: string) {

    // Read generated test cases JSON
    const inputPath = `JIRA/output/${issueKey}-test-cases.json`;

    const jsonData = await readFile(inputPath, "utf-8");
    const data = JSON.parse(jsonData);

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet("Test Cases");

    // Define Excel columns
    worksheet.columns = [
        { header: "Test Case ID", key: "testCaseId", width: 18 },
        { header: "Scenario", key: "scenario", width: 45 },
        { header: "Test Type", key: "testType", width: 18 },
        { header: "Preconditions", key: "preconditions", width: 45 },
        { header: "Test Steps", key: "steps", width: 55 },
        { header: "Test Data", key: "testData", width: 40 },
        { header: "Expected Result", key: "expectedResult", width: 55 }
    ];

    // Add generated test cases
    for (const testCase of data.testCases) {

        worksheet.addRow({
            testCaseId: testCase.testCaseId,
            scenario: testCase.scenario,
            testType: testCase.testType,
            preconditions: testCase.preconditions.join("\n"),
            steps: testCase.steps
                .map((step: string, index: number) =>
                    `${index + 1}. ${step}`
                )
                .join("\n"),
            testData: testCase.testData,
            expectedResult: testCase.expectedResult
        });
    }

    // Format header
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.alignment = { vertical: "middle", wrapText: true };

    // Format data rows
    worksheet.eachRow((row, rowNumber) => {
        if (rowNumber > 1) {
            row.alignment = {
                vertical: "top",
                wrapText: true
            };
        }
    });

    // Save Excel file
    const outputPath = `JIRA/output/${issueKey}-test-cases.xlsx`;

    await workbook.xlsx.writeFile(outputPath);

    console.log(`Excel file created successfully: ${outputPath}`);
}

// Get Jira issue key from command line
const issueKey = process.argv[2];

if (!issueKey) {
    throw new Error("Please provide a Jira issue key.");
}

exportTestCasesToExcel(issueKey).catch(console.error);
