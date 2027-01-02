import genWorkflowMermaid from "../../scripts/gen-workflow-mermaid";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default {
    async paths() {
        const root = join(__dirname, "..", "..");
        const sdk = join(root, "node_modules", "matrix-js-sdk");
        // Layered builds link the SDK checkout. Pinned SDK releases omit its workflows.
        const projects = existsSync(join(sdk, ".github", "workflows")) ? [root, sdk] : [root];

        return [
            {
                params: { id: "automations" },
                content: await genWorkflowMermaid(projects),
            },
        ];
    },
};
