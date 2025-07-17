const openai = require("../config/openai");
const logger = require("../logger");
const mammoth = require('mammoth')
const PDFDocument = require("pdfkit");
const { Document, Packer, Paragraph } = require("docx");
const fs = require("fs")

function parseResponse(text) {
  // Pull out the two sections via regex
  const resumeMatch = text.match(
    /\*\*Optimized Resume\*\*\s*([\s\S]*?)\s*(?=\*\*Cover Letter\*\*)/
  );
  const coverMatch = text.match(/\*\*Cover Letter\*\*\s*([\s\S]*)/);

  return {
    optimizedResume: resumeMatch?.[1]?.trim() ?? "",
    coverLetter: coverMatch?.[1]?.trim() ?? "",
  };
}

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

function exportPdfResume(req, res) {
  const {
    Contact,
    ProfessionalSummary,
    Experience,
    Education,
    Skills,
    Certifications,
  } = req.body;

  // Validate required fields
  if (!Contact || !ProfessionalSummary || !Array.isArray(Experience)) {
    return res
      .status(400)
      .json({ error: "Missing one of: Contact, ProfessionalSummary, Experience" });
  }

  // Set download headers
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=optimized_resume.pdf"
  );

  // Create PDF document
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 72, bottom: 72, left: 72, right: 72 }, // 1" margins
  });
  doc.pipe(res);

  // ---- Header: Name & Contact ----
  // Assume the first comma‑separated part of Contact is the full name
  const [fullName, ...contactRest] = Contact.split(",");
  doc
    .font("Helvetica-Bold")
    .fontSize(20)
    .text(fullName.trim(), { align: "center" })
    .moveDown(0.2);

  doc
    .font("Helvetica")
    .fontSize(10)
    .text(contactRest.join(",").trim(), { align: "center" })
    .moveDown(1);

  // ---- Section Helper ----
  function section(title, renderFn) {
    doc
      .font("Helvetica-Bold")
      .fontSize(14)
      .text(title)
      .moveDown(0.3);
    doc.font("Helvetica").fontSize(11);
    renderFn();
    doc.moveDown(0.8);
  }

  // ---- Professional Summary ----
  section("Professional Summary", () => {
    doc.text(ProfessionalSummary);
  });

  // ---- Experience ----
  section("Experience", () => {
    Experience.forEach((job) => {
      const heading = `${job.title} @ ${job.company} (${job.dates})`;
      doc.font("Helvetica-Bold").text(heading);
      doc.font("Helvetica").fontSize(11);
      (job.bullets || []).forEach((bullet) => {
        doc.text("• " + bullet, { indent: 20 });
      });
      doc.moveDown(0.5);
    });
  });

  // ---- Education ----
  section("Education", () => {
    Education.forEach((edu) => {
      const line = `${edu.degree}, ${edu.institution} (${edu.dates})`;
      doc.text(line);
    });
  });

  // ---- Skills ----
  section("Skills", () => {
    doc.text(Skills.join(", "));
  });

  // ---- Certifications (if any) ----
  if (Certifications?.length) {
    section("Certifications", () => {
      Certifications.forEach((cert) => {
        doc.text("• " + cert);
      });
    });
  }

  // Finish up
  doc.end();
}

function exportPdfCoverLetter(req, res) {
  const { coverLetter } = req.body;
  if (!coverLetter) {
    return res.status(400).json({ error: "Missing coverLetter in body" });
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=optimized_CoverLetter.pdf");

  const doc = new PDFDocument();
  doc.pipe(res);
  doc.fontSize(14).text("Cover Letter\n\n", { underline: true });
  doc.fontSize(12).text(coverLetter);
  doc.end();
}

async function exportDocx(req, res) {
  const { optimizedResume, coverLetter } = req.body;
  if (!optimizedResume || !coverLetter) {
    return res.status(400).json({ error: "Missing optimizedResume or coverLetter in body" });
  }

  const document = new Document({
    sections: [{
      children: [
        new Paragraph({ text: "Optimized Resume", heading: "Heading1" }),
        new Paragraph(optimizedResume),
        new Paragraph({ text: "" }),
        new Paragraph({ text: "Cover Letter", heading: "Heading1" }),
        new Paragraph(coverLetter),
      ],
    }],
  });
  const buffer = await Packer.toBuffer(document);

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  );
  res.setHeader(
    "Content-Disposition",
    "attachment; filename=optimized_resume.docx"
  );

  return res.send(buffer);
}



async function createOptimization(req, res) {
  const { resume, jobDescription, model = "gpt-4.1-mini" } = req.body;
  if (!resume || !jobDescription) {
    return res.status(400).json({ error: "Missing resume or job description" });
  }

  try {
    const messages = [
      {
        role: "system",
        content: `
You are an expert resume writer.  When given a raw resume + job description, you will:
1. Rewrite the resume to tailor it to the job.
2. Generate a cover letter.

**You MUST output the OPTIMIZED RESUME as JSON** with exactly these keys, in this order:
  - "Contact"        (single string)
  - "ProfessionalSummary"  (single string)
  - "Experience"     (array of { company, title, dates, bullets[] })
  - "Education"      (array of { institution, degree, dates })
  - "Skills"         (array of strings)
  - "Certifications" (array of strings, can be empty)

Then a top‑level key "CoverLetter" with your tailored cover letter as a string.

**Do NOT include any other keys or free text.** Strict JSON only.`
      },
      {
        role: "user",
        content: `
Here is the raw resume:
---
${resume}

Here is the job description:
---
${jobDescription}
`
      }
    ];

    const completion = await openai.chat.completions.create({
      model,
      messages,
      temperature: 0.3,
    });

    const text = completion.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty response from OpenAI");

    // parse the JSON blob:
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (jsonErr) {
      throw new Error("Failed to parse JSON from OpenAI. Response was:\n" + text);
    }

    // sanity‑check the keys
    const required = ["Contact","ProfessionalSummary","Experience","Education","Skills","Certifications","CoverLetter"];
    for (let key of required) {
      if (!(key in parsed)) {
        throw new Error(`Missing key in AI output: ${key}`);
      }
    }

    // send back the structured object
    res.status(200).json(parsed);

  } catch (err) {
    logger.error("OpenAI Error:", err);
    res.status(500).json({
      error: "An error occurred while optimizing your resume. Try again later.",
    });
  }
}

module.exports = { createOptimization, importResume, exportDocx, exportPdfResume, exportPdfCoverLetter };
