const fs = require("node:fs");
const validator = require("gltf-validator");

async function main() {
    const source = process.argv[2];
    const output = process.argv[3];

    const bytes = new Uint8Array(
        fs.readFileSync(source)
    );

    const report = await validator.validateBytes(bytes);

    fs.writeFileSync(
        output,
        JSON.stringify(report, null, 2)
    );

    console.log(JSON.stringify(report.issues, null, 2));

    if (report.issues.numErrors > 0) {
        process.exitCode = 1;
    } else {
        console.log("GLTF VALIDATION: PASS");
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 2;
});
