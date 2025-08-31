/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Script to process EVE SDE iconIDs.yaml and convert to JSON
 * Strips the file path to just keep the filename (e.g., "9_64_5.png")
 */

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");

const INPUT_FILE = path.join(__dirname, "../EVE SDE/fsd/iconIDs.yaml");
const OUTPUT_FILE = path.join(__dirname, "../public/data/icon-mappings.json");

function processIconIds() {
  try {
    console.log("Reading iconIDs.yaml...");
    const yamlContent = fs.readFileSync(INPUT_FILE, "utf8");

    console.log("Parsing YAML...");
    const iconData = yaml.load(yamlContent);

    console.log("Processing icon mappings...");
    const processedIcons = {};

    for (const [iconId, iconInfo] of Object.entries(iconData)) {
      if (iconInfo && iconInfo.iconFile) {
        // Extract filename from path like "res:/ui/texture/icons/9_64_5.png"
        const filename = iconInfo.iconFile.split("/").pop();

        processedIcons[iconId] = {
          description: iconInfo.description || "",
          filename: filename,
        };
      }
    }

    console.log(
      `Processed ${Object.keys(processedIcons).length} icon mappings`
    );

    // Ensure output directory exists
    const outputDir = path.dirname(OUTPUT_FILE);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Write processed data to JSON
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(processedIcons, null, 2));

    console.log(`✅ Icon mappings saved to: ${OUTPUT_FILE}`);

    // Show some sample mappings
    const sampleIds = Object.keys(processedIcons).slice(0, 5);
    console.log("\nSample mappings:");
    sampleIds.forEach((id) => {
      console.log(
        `  ${id}: ${processedIcons[id].filename} (${processedIcons[id].description})`
      );
    });
  } catch (error) {
    console.error("❌ Error processing iconIDs:", error);
    process.exit(1);
  }
}

// Check if js-yaml is available
try {
  require.resolve("js-yaml");
} catch (e) {
  console.error("❌ js-yaml package not found. Please install it first:");
  console.error("npm install js-yaml");
  process.exit(1);
}

// Run the processing
processIconIds();
