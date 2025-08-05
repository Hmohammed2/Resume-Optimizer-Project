const openai = require("../config/openai");
const logger = require("../logger");
const mammoth = require('mammoth')
const PDFDocument = require("pdfkit");
const path = require('path');
const Usage = require('../model/Usage');       // as defined before
const User = require('../model/User');
const Optimization = require('../model/Optimization');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } = require('docx');
const fs = require("fs");
const { parseOpenAIResponse } = require("../utils/parseOpenAIResponse");

async function importResume(req, res) {
  if (!req.file || !req.file.path) {
    return res.status(400).json({ error: "No .docx file uploaded" });
  }

  try {
    const filePath = req.file.path;
    const { value: text } = await mammoth.extractRawText({ path: filePath });
    // cleanup temp file
    fs.unlinkSync(filePath);
    return res.json({ text });
  } catch (err) {
    logger.error("Import Error:", err);
    return res.status(500).json({ error: "Failed to parse .docx file" });
  }
}

async function exportPdfResume(req, res) {
  const {
    Contact: { Name, Email, Phone, Links = [] } = {},
    ProfessionalSummary,
    Experience = [],
    Education = [],
    Skills = [],
    Certifications = []
  } = req.body;

  if (!Name || !ProfessionalSummary) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 50, bottom: 50, left: 50, right: 50 }
  });

  const F = (name, file) => doc.registerFont(name, path.join(__dirname, '../fonts', file));
  F('Calibri', 'calibri.ttf');
  F('Calibri-Bold', 'calibrib.ttf');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename=resume.pdf');
  doc.pipe(res);

  // Utility functions
  const sectionTitle = (title) => {
    doc.moveDown(1.2);
    doc.font('Calibri-Bold').fontSize(14).fillColor('#000').text(title.toUpperCase());
    drawHr();
  };

  const drawHr = () => {
    doc.moveDown(0.2);
    doc.moveTo(doc.x, doc.y)
      .lineTo(doc.page.width - doc.page.margins.right, doc.y)
      .lineWidth(1)
      .strokeColor('#000')
      .stroke();
    doc.moveDown(0.5);
  };
  // ——— HEADER (centered) ———
  doc.font('Calibri-Bold').fontSize(20).fillColor('#000').text(Name, { align: 'center' });

  // build contact line: email, phone, links
  const contactParts = [];
  if (Email) contactParts.push(Email);
  if (Phone) contactParts.push(Phone);
  if (Links.length) contactParts.push(...Links);
  if (contactParts.length) {
    doc.font('Calibri').fontSize(10).fillColor('#555')
      .text(contactParts.join(' • '), { align: 'center', lineGap: 4 });
  }
  doc.moveDown(0.5);

  // PROFESSIONAL SUMMARY
  sectionTitle('Professional Summary');
  doc.font('Calibri').fontSize(11).fillColor('#000')
    .text(ProfessionalSummary, { lineGap: 4 });

  // EXPERIENCE
  if (Experience.length) {
    sectionTitle('Professional Experience');
    Experience.forEach(job => {
      doc.font('Calibri-Bold').fontSize(12)
        .text(job.company.toUpperCase() + ', ' + (job.location || ''), { continued: false });
      doc.font('Calibri').fontSize(11).text(`${job.title}  ${job.dates}`);
      doc.moveDown(0.3);
      if (job.optimizedBullets?.length) {
        doc.list(job.optimizedBullets, { bulletRadius: 2, textIndent: 20, bulletIndent: 10, lineGap: 2 });
      }
      doc.moveDown(0.8);
    });
  }

  // EDUCATION
  if (Education.length) {
    sectionTitle('Education');
    Education.forEach(edu => {
      doc.font('Calibri-Bold').fontSize(12)
        .text(edu.institution.toUpperCase() + (edu.location ? ', ' + edu.location : ''));
      doc.font('Calibri').fontSize(11)
        .text(`${edu.degree} (${edu.dates})`);
      doc.moveDown(0.6);
    });
  }

  // ADDITIONAL INFORMATION
  sectionTitle('Additional Information');
  if (Skills.length) doc.font('Calibri-Bold').text('Technical Skills: ', { continued: true }).font('Calibri').text(Skills.join(', '));
  if (Certifications.length) doc.font('Calibri-Bold').text('Certifications: ', { continued: true }).font('Calibri').text(Certifications.join(', '));

  doc.end();
}

async function exportPdfCoverLetter(req, res) {
  const {
    Contact = {},            // { Name, Email, Phone, Links }
    CoverLetter: {
      ContactInfo = '',
      MainBody = [],
      Closing = ''
    } = {}
  } = req.body;

  if (!ContactInfo || !MainBody.length || !Closing) {
    return res.status(400).json({ error: "Incomplete CoverLetter structure" });
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=optimized_CoverLetter.pdf"
  );

  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: 72, bottom: 72, left: 72, right: 72 }
  });

  // Register fonts
  const fontPath = path.join(__dirname, '../fonts');
  try {
    doc.registerFont('Calibri', path.join(fontPath, 'calibri.ttf'));
    doc.registerFont('Calibri-Bold', path.join(fontPath, 'calibrib.ttf'));
  } catch (err) {
    console.warn('Custom fonts not found, using defaults');
  }

  doc.pipe(res);

  // — Greeting / ContactInfo
  doc
    .font('Calibri-Bold')
    .fontSize(14)
    .text(ContactInfo, { align: 'left', lineGap: 4 });

  doc.moveDown(1);

  // — Main Body paragraphs
  doc
    .font('Calibri')
    .fontSize(11.5)
    .lineGap(6);

  MainBody.forEach(paragraph => {
    doc.text(paragraph, { align: 'left' });
    doc.moveDown(0.5);
  });

  // — Closing line
  doc.moveDown(1);
  doc
    .font('Calibri-Bold')
    .fontSize(11.5)
    .text(Closing, { align: 'left' });

  // — Signature (Name from Contact)
  const signer = typeof Contact.Name === 'string'
    ? Contact.Name
    : '';

  if (signer) {
    doc.moveDown(0.5);
    doc
      .font('Calibri')
      .fontSize(11.5)
      .text(signer, { align: 'left' });
  }

  doc.end();
}


async function exportDocx(req, res) {
  const {
    Contact: { Name, Email, Phone, Links = [] },
    ProfessionalSummary,
    Experience = [],
    Education = [],
    Skills = [],
    Certifications = [],
    CoverLetter: coverLetter = []
  } = req.body;

  if (!Name || !ProfessionalSummary) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  const doc = new Document({
    styles: {
      paragraphStyles: [
        {
          id: "sectionTitle",
          name: "Section Title",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { bold: true, size: 28 },      // 14pt
          paragraph: { spacing: { after: 200 } }
        },
        {
          id: "bodyText",
          name: "Body Text",
          basedOn: "Normal",
          next: "Normal",
          run: { size: 22 },                  // 11pt
          paragraph: { spacing: { line: 276 } } // 1.15 line
        },
      ],
    },
    sections: [{
      properties: {},
      children: [
        // ——— HEADER ———
        new Paragraph({
          children: [new TextRun({ text: Name, bold: true, size: 44 })], // 22pt
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 }
        }),
        new Paragraph({
          children: [
            ...(Email ? [new TextRun({ text: Email }), new TextRun({ text: " • " })] : []),
            ...(Phone ? [new TextRun({ text: Phone }), new TextRun({ text: " • " })] : []),
            ...Links.reduce((acc, link, i) => {
              acc.push(new TextRun({ text: link, color: "0066CC", underline: {} }));
              if (i < Links.length - 1) acc.push(new TextRun({ text: " • " }));
              return acc;
            }, [])
          ],
          alignment: AlignmentType.CENTER,
          style: "bodyText",
          spacing: { after: 200 }  // extra after header contact
        }),

        // ——— PROFESSIONAL SUMMARY ———
        new Paragraph({
          text: "Professional Summary".toUpperCase(),
          style: "sectionTitle",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
          }
        }),
        new Paragraph({
          text: ProfessionalSummary,
          style: "bodyText"
        }),

        // ——— EXPERIENCE ———
        new Paragraph({
          text: "Professional Experience".toUpperCase(),
          style: "sectionTitle",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
          }
        }),
        ...Experience.flatMap(job => [
          new Paragraph({
            children: [
              new TextRun({ text: job.company.toUpperCase(), bold: true }),
              ...(job.location ? [new TextRun({ text: `, ${job.location}` })] : [])
            ],
            style: "bodyText"
          }),
          new Paragraph({
            children: [
              new TextRun({ text: job.title, bold: true }),
              new TextRun({ text: `  ${job.dates}`, italics: true, color: "555555", size: 20 })
            ],
            style: "bodyText"
          }),
          ...job.optimizedBullets.map(b => new Paragraph({
            text: b,
            bullet: { level: 0 },
            style: "bodyText"
          })),
        ]),

        // ——— EDUCATION ———
        new Paragraph({
          text: "Education".toUpperCase(),
          style: "sectionTitle",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
          }
        }),
        ...Education.flatMap(edu => [
          new Paragraph({
            children: [
              new TextRun({ text: edu.institution.toUpperCase(), bold: true }),
              ...(edu.location ? [new TextRun({ text: `, ${edu.location}` })] : []),
              new TextRun({ text: `  ${edu.dates}`, italics: true, color: "555555", size: 20 })
            ],
            style: "bodyText"
          }),
          new Paragraph({
            text: edu.degree,
            style: "bodyText"
          }),
        ]),

        // ——— ADDITIONAL INFORMATION ———
        new Paragraph({
          text: "Additional Information".toUpperCase(),
          style: "sectionTitle",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
          }
        }),
        ...(Skills.length ? [
          new Paragraph({
            children: [
              new TextRun({ text: "Technical Skills: ", bold: true }),
              new TextRun({ text: Skills.join(", ") })
            ],
            style: "bodyText"
          })
        ] : []),
        ...(Certifications.length ? [
          new Paragraph({
            children: [
              new TextRun({ text: "Certifications: ", bold: true }),
              new TextRun({ text: Certifications.join(", ") })
            ],
            style: "bodyText"
          })
        ] : []),

        // ——— COVER LETTER ———
        new Paragraph({
          text: "Cover Letter".toUpperCase(),
          style: "sectionTitle",
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "000000" }
          }
        }),
        new Paragraph({
          text: coverLetter.ContactInfo,
          style: "bodyText"
        }),
        ...coverLetter.MainBody.map(p => new Paragraph({
          text: p,
          style: "bodyText"
        })),
        new Paragraph({
          text: coverLetter.Closing,
          style: "bodyText"
        }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  res.setHeader("Content-Disposition", "attachment; filename=optimized_resume.docx");
  res.send(buffer);
}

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

  // 4) Get current usage but do *not* increment yet
  const today = new Date(new Date().setUTCHours(0, 0, 0, 0));
  let used = 0;

  if (plan === 'pro') {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const result = await Usage.aggregate([
      { $match: { key, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: "$count" } } },
    ]);
    used = result.length > 0 ? result[0].total : 0;
  } else {
    if (!isSignedIn) {
      used = await Usage.getGuestUsage(key);
    } else {
      const usageDoc = await Usage.findOne({ key, date: today });
      used = usageDoc?.count || 0;
    }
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

    res.status(200).json({...parsed, matchScore: parsed.Analysis.matchScore});

  } catch (err) {
    logger.error(`OpenAI Error: ${err}`);
    res.status(500).json({
      error: "An unexpected error occurred. Please try again. If the problem persists, contact support",
    });
  }
}


module.exports = { createOptimization, importResume, exportDocx, exportPdfResume, 
  exportPdfCoverLetter, extractKeywords, improvementSuggestions, analyzeInitial };
