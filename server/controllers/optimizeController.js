const openai = require("../config/openai");
const logger = require("../logger");
const mammoth = require('mammoth')
const PDFDocument = require("pdfkit");
const path = require('path');
const Usage = require('../model/Usage');       // as defined before
const User = require('../model/User');
const Optimization = require('../model/Optimization');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle } = require('docx');
const fs = require("fs")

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
      if (job.bullets?.length) {
        doc.list(job.bullets, { bulletRadius: 2, textIndent: 20, bulletIndent: 10, lineGap: 2 });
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
          ...job.bullets.map(b => new Paragraph({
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

function cleanJSONResponse(text) {
  // strip code fences
  return text
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
}

function extractJSONBlob(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error("No JSON object found in response.");
  }
  return text.slice(start, end + 1);
}

async function generateCompletion(maxTokens, model, messages) {
  return await openai.chat.completions.create({
    model,
    messages,
    temperature: 0.3,
    max_completion_tokens: maxTokens
  });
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
                items: { type: "string" }  // <-- Removed "format": "uri"
              }
            },
            required: ["Name", "Email", "Phone", "Links"]
          },
          ProfessionalSummary: { type: "string", description: "A concise professional summary." },
          Experience: {
            type: "array",
            description: "A list of professional experiences.",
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
                  description: "Key accomplishments or responsibilities."
                }
              },
              required: ["company", "title", "bullets", "dates"]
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
          Skills: { type: "array", items: { type: "string" }, description: "Key professional skills." },
          Certifications: { type: "array", items: { type: "string" }, description: "Relevant certifications." },
          CoverLetter: {
            type: "object",
            additionalProperties: false,
            properties: {
              ContactInfo: { type: "string", description: "Greeting or header." },
              MainBody: { type: "array", items: { type: "string" }, description: "Cover letter paragraphs." },
              Closing: { type: "string", description: "Closing line with signature." }
            },
            required: ["ContactInfo", "MainBody", "Closing"]
          }
        },
        required: [
          "Contact",
          "ProfessionalSummary",
          "Experience",
          "Education",
          "Skills",
          "Certifications",
          "CoverLetter"
        ]
      }
    }
  }
];

async function createOptimization(req, res) {
  const { resume, jobDescription } = req.body;
  if (!resume || !jobDescription) {
    return res.status(400).json({ error: "Missing resume or job description" });
  }
  // 1) Use the values injected by optionalAuth
  const key = req.usageKey;         // either user._id or guestUsageId cookie
  const isSignedIn = req.isSignedIn;

  // Quotas
  const freeLimit = isSignedIn ? 3 : 1;   // signed in get 3, guests get 1
  const proMonthly = 50;

  // Determine user’s plan
  let plan = 'free';
  if (isSignedIn) {
    const user = await User.findById(key)
      // Assuming you've defined a virtual populate called "subscription"
      .populate({
        path: 'subscription',
        options: { sort: { current_period_end: -1 }, limit: 1 }, // latest subscription
        select: 'subscription_type current_period_end'  // select only needed fields
      }) // select only needed fields })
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
      {
        $match: { key, date: { $gte: startOfMonth } },
      },
      {
        $group: { _id: null, total: { $sum: "$count" } },
      },
    ]);

    used = result.length > 0 ? result[0].total : 0;
  } else {
    if (!isSignedIn) {
      // Guest logic: count all-time usage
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

  // pick model
  const model = plan === 'pro' ? 'gpt-4o' : 'gpt-4o-mini';

  // --- Pre‑trim inputs to 1,000 chars each to save tokens ---
  const trimmedResume = resume.slice(0, 4000).trim();
  const trimmedJob = jobDescription.slice(0, 2500).trim();

  // --- Build the minimal prompts ---
  const messages = [
    {
      role: "system",
      content: "You are an expert career coach and ATS resume optimizer. Use the optimize_resume function to improve both the resume and cover letter. Ensure they naturally include the most relevant keywords, skills, and phrases from the job description while maintaining a professional, human tone and avoiding keyword stuffing."
    },
    {
      role: "user",
      content: `Here is the resume and job description to optimize.\n\nResume:\n${trimmedResume}\n\nJob Description:\n${trimmedJob}`
    }
  ];

  try {
    const response = await openai.chat.completions.create({
      model,
      messages,
      max_completion_tokens: 1500,
      temperature: 0.3,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "optimize_resume_schema",
          strict: true,  // enforce schema validation
          schema: tools[0].function.schema
        }
      }
    });

    const msg = response.choices[0].message;

    let parsed;
    if (msg.tool_calls && msg.tool_calls.length > 0) {
      // The model returned a function call. Parse its arguments as JSON.
      const argsStr = msg.tool_calls[0].function.arguments;
      console.log("Function call arguments string:", argsStr);
      parsed = JSON.parse(argsStr);
    } else if (msg.content) {
      // The model returned direct content (JSON string). Parse it.
      parsed = JSON.parse(msg.content);
    } else {
      throw new Error("No content or function call in response.");
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error("Invalid JSON response from OpenAI");
    }

    // --- Usage Logging (use response.usage, not `completion.usage`) ---
    if (isSignedIn) {
      await Usage.increment(key, response.usage);
    } else {
      await Usage.incrementForGuest(key, response.usage);
    }
    logger.info(
      `Usage incremented for ${key}. Plan: ${plan}, ` +
      `Tokens: ${JSON.stringify(response.usage)}`
    );

    // --- Record GDPR‑safe Optimization doc ---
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
        jobDescriptionLength: jobDescription.length
      }
    });
    // send back the structured object
    res.status(200).json(parsed);

  } catch (err) {
    logger.error(`OpenAI Error: ${err}`);
    res.status(500).json({
      error: "An error occurred while optimizing your resume. Try again later.",
    });
  }
}

module.exports = { createOptimization, importResume, exportDocx, exportPdfResume, exportPdfCoverLetter };
