
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import { extractWorkloads } from "./intake";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const apiKey = process.env.GROQ_API_KEY;

if (!apiKey || apiKey === "paste_your_groq_key_here") {
  throw new Error("Please add your real GROQ_API_KEY to the .env file.");
}

const groq = new Groq({ apiKey });

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" }));

let dailyRequests = 0;
let currentDay = new Date().toISOString().slice(0, 10);
const requestsByIp = new Map<string, { count: number; minute: number }>();

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/intake", async (req, res) => {
  const ip = req.ip || "unknown";
  const minute = Math.floor(Date.now() / 60000);
  const today = new Date().toISOString().slice(0, 10);

  if (today !== currentDay) {
    currentDay = today;
    dailyRequests = 0;
  }

  if (dailyRequests >= 20) {
    res.status(429).json({
      error: "Daily AI request limit reached. Please use manual entry.",
    });
    return;
  }

  const ipUsage = requestsByIp.get(ip);
  if (ipUsage && ipUsage.minute === minute && ipUsage.count >= 5) {
    res.status(429).json({
      error: "Too many requests. Please wait one minute.",
    });
    return;
  }

  const description = req.body?.description;

  if (typeof description !== "string" || !description.trim()) {
    res.status(400).json({ error: "Please enter a workload description." });
    return;
  }

  if (description.length > 4000) {
    res.status(400).json({ error: "Description must be 4000 characters or less." });
    return;
  }

  try {
    dailyRequests += 1;

    requestsByIp.set(ip, {
      count: ipUsage?.minute === minute ? ipUsage.count + 1 : 1,
      minute,
    });

    const workloads = await extractWorkloads(groq, description);
    res.json({ workloads });
  } catch (error) {
    console.error("AI intake error:", error);
    res.status(502).json({
      error: "AI extraction failed. Please use the manual workload form.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`LLM Cost Optimizer API running at http://localhost:${PORT}`);
});
