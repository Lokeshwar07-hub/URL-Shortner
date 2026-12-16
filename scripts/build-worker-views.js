const fs = require("node:fs");
const path = require("node:path");
const ejs = require("ejs");

const root = path.resolve(__dirname, "..");
const viewsDirectory = path.join(root, "views");
const outputPath = path.join(root, "worker", "views.generated.js");
const files = fs.readdirSync(viewsDirectory).filter((file) => file.endsWith(".ejs")).sort();

const entries = files.map((file) => {
    const name = path.basename(file, ".ejs");
    const source = fs.readFileSync(path.join(viewsDirectory, file), "utf8");
    const template = new ejs.Template(source, {
        filename: file,
        compileDebug: false,
        _with: false,
        localsName: "locals",
    });

    // Compile on Node at build time. Workers forbid dynamic code generation,
    // so the generated renderer is deployed as ordinary JavaScript.
    template.compile();
    return `  ${JSON.stringify(name)}(locals, escapeFn) {\n${template.source}\n  }`;
});

fs.writeFileSync(outputPath, `// Generated from views/*.ejs by scripts/build-worker-views.js.\nexport const views = {\n${entries.join(",\n")}\n};\n`);
console.log(`Compiled ${files.length} EJS views for Workers.`);
