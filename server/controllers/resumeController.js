const openai = require("../config/openai");
const logger = require("../logger");
const Usage = require('../model/Usage');       // as defined before
const User = require('../model/User');
const Resume = require('../model/Resume');
const Optimization = require('../model/Optimization');
const { parseOpenAIResponse } = require("../utils/parseOpenAIResponse");
const { encryptResume, decryptResume } = require("../utils/Encryption")

async function extractKeywords(req, res) {
  const { jobDescription } = req.body;
  if (!jobDescription) return res.status(400).json({ error: "Job description missing." });

  const key = req.usageKey; // IP + UA fingerprint or userId
  const isSignedIn = req.isSignedIn;

  // Check subscription plan
  let plan = "free";
  if (isSignedIn) {
    const user = await User.findById(key)
      .populate({
        path: "subscription",
        options: { sort: { current_period_end: -1 }, limit: 1 },
        select: "subscription_type",
      })
      .lean({ virtuals: true });
    plan = user.subscription?.[0]?.subscription_type || "free";
  }

  // ---- GUEST LIMIT CHECK ----
  if (!isSignedIn) {
    const guestUsage = await Usage.findOne({ key });
    if (guestUsage) {
      return res.status(429).json({
        error: "Guest users can only extract keywords once. Sign up for more access.",
      });
    }
  }

  // Keyword limit (pro users get 10, free/guest get 5)
  const keywordLimit = plan === "pro" ? 10 : 5;

  try {
    const messages = [
      {
        role: "system",
        content: `You are an expert job description analyzer. Extract the most relevant skills, tools, and role keywords.`,
      },
      {
        role: "user",
        content: `Extract the top ${keywordLimit} keywords (skills, technologies, and role-related terms) from this job description and return them as a JSON array:\n\n${jobDescription}`,
      },
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      max_completion_tokens: 200,
      temperature: 0,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "keywords_schema",
          schema: {
            type: "object",
            properties: {
              topKeywords: {
                type: "array",
                description: `Top ${keywordLimit} keywords extracted from the job description`,
                items: { type: "string" },
              },
            },
            required: ["topKeywords"],
          },
        },
      },
    });

    const keywords = JSON.parse(response.choices[0].message.content);

    logger.info(`Extracted keywords: ${keywords.topKeywords.join(", ")}`);
    res.status(200).json(keywords);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to extract keywords." });
  }
}

async function analyzeInitial(req, res) {
  const { resume, keywords } = req.body;
  if (!resume || !Array.isArray(keywords) || keywords.length === 0) {
    return res.status(400).json({ error: "Missing resume or keywords." });
  }

  const key = req.usageKey;
  const isSignedIn = req.isSignedIn;

  // Check subscription plan
  let plan = "free";
  if (isSignedIn) {
    const user = await User.findById(key)
      .populate({
        path: "subscription",
        options: { sort: { current_period_end: -1 }, limit: 1 },
        select: "subscription_type",
      })
      .lean({ virtuals: true });
    plan = user.subscription?.[0]?.subscription_type || "free";
  }

  // Keyword limit (pro users get 10, free/guest get 5)
  const keywordLimit = plan === "pro" ? 10 : 5;
  const limitedKeywords = keywords.slice(0, keywordLimit);

  try {
    const messages = [
      {
        role: "system",
        content: `You are an expert career coach and ATS resume analyzer.
Analyze the resume for how well it integrates and reflects the provided keywords in context, as a recruiter or ATS would.
Score from 0-100 based on how strongly and naturally the keywords are used throughout the resume (not just mentioned).
Return your analysis as a JSON object with these fields:
- matchScore (0-100)
- keywordsFound (array)
- keywordsMissing (array)
IMPORTANT: Do not rewrite or optimize the resume, only analyze it. For free users, do not give a score higher than 75.`,
      },
      {
        role: "user",
        content: `Resume:
${resume.slice(0, 4000)}

Target Keywords:
${limitedKeywords.join(", ")}
`,
      },
    ];

    const response = await openai.chat.completions.create({
      model: plan === "pro" ? "gpt-4o" : "gpt-4o-mini",
      messages,
      max_completion_tokens: 300,
      temperature: 0,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "resume_analysis_schema",
          schema: {
            type: "object",
            properties: {
              matchScore: { type: "number" },
              keywordsFound: { type: "array", items: { type: "string" } },
              keywordsMissing: { type: "array", items: { type: "string" } },
            },
            required: ["matchScore", "keywordsFound", "keywordsMissing"],
          },
        },
      },
    });

    // Parse out the JSON from the response
    const analysis =
      response.choices?.[0]?.message?.content &&
      JSON.parse(response.choices[0].message.content);

    // Cap free score to 75 as a safety net
    if (plan === "free" && analysis && analysis.matchScore > 75) {
      analysis.matchScore = 75;
    }

    logger.info(
      `Initial analysis: score=${analysis.matchScore}, found=${analysis.keywordsFound.length}, missing=${analysis.keywordsMissing.length}`
    );
    res.status(200).json(analysis);
  } catch (err) {
    console.error(err.message || err);
    res.status(500).json({ error: "Failed to analyze resume." });
  }
}


async function improvementSuggestions(req, res) {
  const { resume, jobDescription, missingKeywords } = req.body;
  if (!resume || !jobDescription) return res.status(400).json({ error: "Resume and job description required." });

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a resume optimization expert. Provide concise, actionable bullet points."
        },
        {
          role: "user",
          content: `The resume misses these keywords: ${missingKeywords.join(", ")}. 
Job description: ${jobDescription}. Resume: ${resume}. 
In 3-5 short bullet points (max 2 sentences each), suggest improvements to increase the ATS match score.
... Limit your answer to under 150 words total`
        }
      ],
      max_completion_tokens: 200,
      temperature: 0.5,
    });

    res.json({ suggestions: response.choices[0].message.content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate suggestions." });
  }
}

// 1️⃣ Define the function schema once
const tools = [
  {
    type: "function",
    function: {
      name: "optimize_resume",
      description: "Optimize a resume and job description for better matching",
      schema: {
        type: "object",
        additionalProperties: false,
        properties: {
          Contact: {
            type: "object",
            additionalProperties: false,
            properties: {
              Name: { type: "string", description: "The full name of the candidate." },
              Email: { type: "string", description: "The email address of the candidate.", format: "email" },
              Phone: { type: "string", description: "The phone number of the candidate." },
              Links: {
                type: "array",
                description: "Relevant profile links such as LinkedIn or GitHub.",
                items: { type: "string" }
              }
            },
            required: ["Name", "Email", "Phone", "Links"]
          },
          ProfessionalSummary: {
            type: "string",
            description: "A concise, rewritten professional summary that integrates relevant keywords naturally."
          },
          Experience: {
            type: "array",
            description: "A list of professional experiences with tailored bullet points.",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                company: { type: "string", description: "Company name." },
                title: { type: "string", description: "Job title or role." },
                dates: { type: "string", description: "Employment dates." },
                bullets: {
                  type: "array",
                  items: { type: "string" },
                  description: "Original key accomplishments or responsibilities."
                },
                optimizedBullets: {
                  type: "array",
                  items: { type: "string" },
                  description: "Rewritten bullet points with relevant keywords integrated for ATS optimization."
                }
              },
              required: ["company", "title", "dates", "optimizedBullets", "bullets"]
            }
          },
          Education: {
            type: "array",
            description: "Educational qualifications.",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                institution: { type: "string", description: "Institution name." },
                degree: { type: "string", description: "Degree or certification." },
                dates: { type: "string", description: "Study duration." }
              },
              required: ["institution", "degree", "dates"]
            }
          },
          Skills: {
            type: "array",
            items: { type: "string" },
            description: "Key professional skills, rewritten with priority keywords where possible."
          },
          Certifications: {
            type: "array",
            items: { type: "string" },
            description: "Relevant certifications."
          },
          CoverLetter: {
            type: "object",
            additionalProperties: false,
            properties: {
              ContactInfo: { type: "string", description: "Greeting or header." },
              MainBody: { type: "array", items: { type: "string" }, description: "Cover letter paragraphs." },
              Closing: { type: "string", description: "Closing line with signature." }
            },
            required: ["ContactInfo", "MainBody", "Closing"]
          },
          Analysis: {
            type: "object",
            description: "Analysis of resume-keyword match.",
            additionalProperties: false,
            properties: {
              matchScore: { type: "number", description: "Match score (0-100)." },
              keywordsFound: { type: "array", items: { type: "string" }, description: "Keywords found in the resume." },
              keywordsMissing: { type: "array", items: { type: "string" }, description: "Keywords not found in the resume." },
              topKeywords: { type: "array", items: { type: "string" }, description: "Top 10 target keywords." }
            },
            required: ["matchScore", "keywordsFound", "keywordsMissing", "topKeywords"]
          }
        },
        required: [
          "Contact",
          "ProfessionalSummary",
          "Experience",
          "Education",
          "Skills",
          "Certifications",
          "CoverLetter",
          "Analysis"
        ]
      }
    }
  }
];

async function createOptimization(req, res) {
  const { resume, keywords, suggestions } = req.body;
  if (!resume || !Array.isArray(keywords) || keywords.length === 0) {
    return res.status(400).json({ error: "Missing resume or keywords" });
  }

  // 1) Use the values injected by optionalAuth
  const key = req.usageKey;
  const isSignedIn = req.isSignedIn;

  // Quotas
  const freeLimit = isSignedIn ? 3 : 1;
  const proMonthly = 50;

  // Determine user’s plan
  let plan = 'free';

  if (isSignedIn) {
    const user = await User.findById(key)
      .populate({
        path: 'subscription',
        options: { sort: { current_period_end: -1 }, limit: 1 },
        select: 'subscription_type current_period_end'
      })
      .lean({ virtuals: true });
    plan = user.subscription?.[0]?.subscription_type || 'free';
  }

  let used = 0;

  if (plan === 'pro' || isSignedIn) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const result = await Usage.aggregate([
      { $match: { key, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$count" } } },
    ]);
    used = result.length > 0 ? result[0].total : 0;
  } else {
    used = await Usage.getGuestUsage(key);
  }

  if (plan === 'free' && used >= freeLimit) {
    return res.status(429).json({ error: 'Free plan limit reached. Sign up for more access or upgrade to Pro!' });
  }
  if (plan === 'pro' && used >= proMonthly) {
    return res.status(403).json({ error: 'Monthly rate limit reached!.' });
  }

  const model = plan === 'pro' ? 'gpt-4o' : 'gpt-4o-mini';
  const optimizationInstruction = plan === 'pro'
    ? "Fully optimize the resume for maximum ATS alignment using all 10 keywords."
    : "Perform only partial optimization (about 75% of possible improvements). Use only the top 5 keywords and keep the majority of the original resume unchanged.";

  // --- Pre-trim resume for token efficiency ---
  const trimmedResume = resume.slice(0, 4000).trim();

  const maxKeywords = plan === "pro" ? 10 : 5;
  const maxMatchScore = plan === "pro" ? 100 : 75;

  const limitedKeywords = keywords.slice(0, maxKeywords);
  const keywordList = limitedKeywords.join(", ");

  // --- Build prompt with keywords ---
  const messages = [
    {
      role: "system",
      content: `You are an expert career coach and ATS resume optimizer.
Use the optimize_resume function to rewrite and improve the resume, focusing on the Experience section, Professional Summary, and Skills.
For the Experience section, rewrite each bullet point to better reflect the target keywords, while keeping the tone natural and achievement-focused.
Ensure keywords are contextually integrated, not just listed.
${optimizationInstruction}

Also include:
- matchScore (0-100) based on keyword integration and alignment.
- keywordsFound and keywordsMissing compared to the provided keywords.

IMPORTANT: Do not exceed ${maxMatchScore} match score.`
    },
    {
      role: "user",
      content: `Here is the candidate's resume and the target keywords for optimization:
    
Resume:
${trimmedResume}

Target Keywords:
${keywordList}

Improvement Suggestions:
${suggestions || "No suggestions provided"}

Please rewrite the Experience section bullet points to tell a story, not just list duties.
Each bullet should:
- Begin with a powerful action verb
- Include context (how or why the task was done)
- Highlight measurable results where possible
- Use relevant keywords naturally

Ensure each set of bullets under a role reflects a mini-arc — from challenge or task, through action, to impact.

Example:
- Original: "Managed CI/CD pipelines."
- Improved: "Managed CI/CD pipelines using Azure DevOps and Terraform to reduce manual deployment time by 70%."
`
    }
  ];


  try {
    const response = await openai.chat.completions.create({
      model,
      messages,
      max_completion_tokens: 2000,
      temperature: 0.2,

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "optimize_resume_schema",
          strict: true,
          schema: tools[0].function.schema
        }
      }
    });

    const msg = response.choices[0].message;

    // Extract the arguments string:
    let argsStr;
    if (msg.tool_calls && msg.tool_calls.length > 0) {
      argsStr = msg.tool_calls[0].function.arguments;
    } else if (msg.content) {
      argsStr = msg.content;
    } else {
      throw new Error("No content or function call in response.");
    }

    // Use your resilient parser:
    const parsed = parseOpenAIResponse(argsStr);

    // CAP MATCH SCORE FOR FREE USERS
    if (plan === "free" && parsed.Analysis) {
      parsed.Analysis.matchScore = Math.min(
        parsed.Analysis.matchScore,
        75
      );
    }

    if (isSignedIn) {
      await Usage.increment(key, response.usage);
    } else {
      await Usage.incrementForGuest(key, response.usage);
    }

    await Optimization.create({
      usageKey: key,
      plan,
      tokens: {
        inputTokens: response.usage.prompt_tokens,
        outputTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens
      },
      requestMeta: {
        resumeLength: resume.length,
        keywordsCount: keywords.length
      }
    });

    logger.info(`Optimization created for user ${key} with plan ${plan}. 
      Tokens used: ${response.usage.total_tokens} 
      (Inputs: ${response.usage.prompt_tokens}, Outputs: ${response.usage.completion_tokens})
      Match Score: ${parsed.Analysis.matchScore}
      Resume Length: ${resume.length}
      Keywords Count: ${keywords.length}`);

    res.status(200).json({ ...parsed, matchScore: parsed.Analysis.matchScore });

  } catch (err) {
    logger.error(`OpenAI Error: ${err}`);
    res.status(500).json({
      error: "An unexpected error occurred. Please try again. If the problem persists, contact support",
    });
  }
}

// Controller to save resume
async function saveResume(req, res) {
  try {
    const { resumeData, fileName } = req.body;
    const userId = req.user.id;

    if (!resumeData || !userId) {
      return res.status(400).json({ error: "User ID and resume data are required" });
    }
    // Convert resume object to buffer
    const buffer = Buffer.from(JSON.stringify(resumeData));
    // Encrypt the buffer
    const encryptedBuffer = encryptResume(buffer);
    // Generate a unique filename (optional)
    const DefaultfileName = fileName || `resume_${Date.now()}.enc`;
    // Upsert: find by userId + fileName, create if it doesn't exist
    const resume = await Resume.findOneAndUpdate(
      { userId, fileName: DefaultfileName },
      { encryptedData: encryptedBuffer },
      { upsert: true, new: true } // create if not found, return updated/new doc
    );

    res.status(200).json({ message: "Resume saved successfully", resumeId: resume._id});
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save resume" });
  }
}

// Controller to read resume (optional)
// Get all resumes for the logged-in user
// Controller to get all resumes for a user
async function getResumes(req, res) {
  try {
    const userId = req.user.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    // Fetch all resumes for this user
    const resumes = await Resume.find({ userId });

    // Decrypt each resume safely
    const decryptedResumes = resumes.map((resume) => {
      try {
        const decryptedBuffer = decryptResume(resume.encryptedData);
        const resumeData = JSON.parse(decryptedBuffer.toString());
        return {
          id: resume._id.toString(), // <-- unique key for React
          fileName: resume.fileName,
          ...resumeData,
        };
      } catch (err) {
        console.error(`Failed to decrypt resume ${resume._id}:`, err.message);
        return null; // Skip corrupt resumes
      }
    }).filter(Boolean); // Remove nulls

    res.status(200).json({ resumes: decryptedResumes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to retrieve resumes" });
  }
}

async function deleteResume(req, res) {
  try {
    const userId = req.user.id; // assuming auth middleware sets req.user
    const resumeId = req.params.id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    // Find and delete the resume owned by this user
    const deleted = await Resume.findOneAndDelete({
      _id: resumeId,
      userId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Resume not found or not authorized" });
    }

    logger.info(`User ${userId} deleted resume ${resumeId}`);
    return res.json({ message: "Resume deleted successfully" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error while deleting resume" });
  }
};



module.exports = {
  createOptimization, extractKeywords,
  improvementSuggestions, analyzeInitial, saveResume, getResumes, deleteResume
};
