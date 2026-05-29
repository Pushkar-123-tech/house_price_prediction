const express = require("express");
const path = require("path");
const { spawn } = require("child_process");

const app = express();
app.disable("x-powered-by");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

const requiredFields = [
    "carpet_area",
    "bathroom",
    "balcony",
    "bhk",
    "floor_number",
    "total_floor",
    "location_freq",
    "location_price_level",
    "transaction",
    "furnishing",
];

function parseNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

app.post("/predict", (req, res) => {
    const missing = requiredFields.filter((field) => !(field in req.body));
    if (missing.length) {
        return res.status(400).json({ error: `Missing fields: ${missing.join(", ")}` });
    }

    const input = {
        carpet_area: parseNumber(req.body.carpet_area),
        bathroom: parseNumber(req.body.bathroom),
        balcony: parseNumber(req.body.balcony),
        bhk: parseNumber(req.body.bhk),
        floor_number: parseNumber(req.body.floor_number),
        total_floor: parseNumber(req.body.total_floor),
        location_freq: parseNumber(req.body.location_freq),
        location_price_level: parseNumber(req.body.location_price_level),
        transaction: req.body.transaction,
        furnishing: req.body.furnishing,
    };

    const invalidNumeric = [
        "carpet_area",
        "bathroom",
        "balcony",
        "bhk",
        "floor_number",
        "total_floor",
        "location_freq",
        "location_price_level",
    ].filter((field) => input[field] === null);

    if (invalidNumeric.length) {
        return res.status(400).json({ error: `Invalid numeric values: ${invalidNumeric.join(", ")}` });
    }

    const pythonScript = path.join(__dirname, "model", "predict.py");
    const pythonCmd = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");

    const python = spawn(pythonCmd, [pythonScript], {
        cwd: __dirname,
        stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    python.stdout.on("data", (data) => {
        stdout += data.toString();
    });

    python.stderr.on("data", (data) => {
        stderr += data.toString();
        console.error(data.toString());
    });

    python.on("error", (error) => {
        console.error("Python spawn error:", error);
        return res.status(500).json({ error: "Prediction service unavailable." });
    });

    python.stdin.write(JSON.stringify(input));
    python.stdin.end();

    python.on("close", (code) => {
        if (code !== 0) {
            console.error("Python process exited with code", code, stderr);
            return res.status(500).json({
                error: "Prediction failed",
                details: stderr.trim() || `Exited with code ${code}`,
            });
        }

        try {
            const parsed = JSON.parse(stdout);
            return res.json(parsed);
        } catch (err) {
            console.error("Failed to parse Python output:", err, stdout);
            return res.status(500).json({
                error: "Invalid prediction response",
                details: stdout.trim() || stderr.trim() || "No output from prediction script",
            });
        }
    });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});