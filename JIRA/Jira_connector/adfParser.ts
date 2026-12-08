// Convert Jira ADF description into readable text

export function extractTextFromADF(node: any): string {

    // If the current node contains text, return it
    if (node.type === "text") {
        return node.text;
    }

    // If the node has no child content, return empty text
    if (!node.content) {
        return "";
    }

    // Read all child elements recursively
    return node.content
        .map((child: any) => extractTextFromADF(child))
        .filter((text: string) => text.trim() !== "")
        .join("\n");
}