const express = require('express');
const router = express.Router();
const logger = require('../logger')
const rateLimit = require("express-rate-limit");
const { OpenAI } = require("openai");

// 🔒 Rate limiting: 5 requests per minute per IP
const limiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 5,
    message: {
        error: "Too many requests. Please wait a minute and try again.",
    },
});

const openai = new OpenAI(({ apiKey: process.env.OPENAI_API_KEY, timeout: 20000 }));

router.use(express.json());
router.use(limiter)

router.post("/create", async (req, res) => {
    const { resume, jobDescription, model = "gpt-4.1-mini" } = req.body;

    if (!resume || !jobDescription) {
        return res.status(400).json({ error: "Missing resume or job description" });
    }

    try {
        const messages = [
            {
                role: "system",
                content:
                    "You are a professional career coach and resume optimization expert.",
            },
            {
                role: "user",
                content: `
Here's a resume:
---
${resume}

---

Here's the job description:
---
${jobDescription}
---

Rewrite the resume to better match the job. Emphasize relevant achievements and skills. Then, write a short and impactful cover letter tailored to the job.
Respond in this format:

**Optimized Resume**
<optimized resume here>

**Cover Letter**
<cover letter here>
        `,
            },
        ];

        const completion = await openai.chat.completions.create({
            model: model, // "gpt-3.5-turbo" or "gpt-4"
            messages,
            temperature: 0.7,
        });

        const responseText = completion.choices?.[0]?.message?.content;

        if (!completion.choices || !completion.choices[0]?.message?.content) {
            throw new Error("OpenAI response missing choices or content.");
        }

        const optimizedResumeMatch = responseText.match(/\*\*Optimized Resume\*\*\s*([\s\S]*?)\s*\*\*Cover Letter\*\*/);
        const coverLetterMatch = responseText.match(/\*\*Cover Letter\*\*\s*([\s\S]*)/);

        const optimizedResume = optimizedResumeMatch?.[1]?.trim() || "Resume could not be generated.";
        const coverLetter = coverLetterMatch?.[1]?.trim() || "Cover letter could not be generated.";
        
        res.json({ optimizedResume, coverLetter });

    } catch (err) {
        logger.error(`OpenAI Error: ${err.message}`);
        res.status(500).json({
            error: "An error occurred while optimizing your resume. Try again later.",
        });
    }
});

module.exports = router
