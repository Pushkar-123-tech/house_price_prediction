const express = require("express");
const path = require("path");
const { spawn } = require("child_process");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/predict", (req, res) => {
    const inputData = JSON.stringify(req.body);
    const pythonScript = path.join(__dirname, "predict.py");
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
        res.status(500).json({ error: error.message });
    });

    // send JSON payload to python stdin
    try {
        python.stdin.write(inputData);
        python.stdin.end();
    } catch (e) {
        console.error('Failed to write to python stdin', e);
    }

    python.on("close", (code) => {
        if (code !== 0) {
            return res.status(500).json({
                error: `Python exited with code ${code}`,
                details: stderr.trim(),
            });
        }

        try {
            const parsed = JSON.parse(stdout);
            const text = `Estimated Price: ₹ ${parsed.estimated_price}`;
            return res.type("text/plain").send(text);
        } catch (err) {
            console.error("Failed to parse Python output:", stdout, err);
            const details = stdout.trim() || stderr.trim() || "Invalid output";
            return res.status(500).type("text/plain").send(`Prediction error: ${details}`);
        }
    });
});

app.listen(3000, () => {
    console.log("Server running at http://localhost:3000");
});