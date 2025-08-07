const { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = require('docx');
const fs = require("fs");
const mammoth = require('mammoth')
const PDFDocument = require("pdfkit");
const path = require('path');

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

module.exports = { importResume, exportDocx, exportPdfResume, exportPdfCoverLetter }