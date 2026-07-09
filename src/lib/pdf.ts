import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { Brief, BRIEF_FIELD_KEYS, BRIEF_FIELD_LABELS, ClientData } from "./types";
import { DISCLOSURES } from "./disclosures";

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN = 56;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

/**
 * Render a final, locked proposal to a client-ready PDF.
 */
export async function renderProposalPdf(
  brief: Brief,
  client: ClientData,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN) {
      page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN;
    }
  };

  const drawWrapped = (
    text: string,
    size: number,
    useFont = font,
    color = rgb(0.1, 0.1, 0.12),
  ) => {
    const lineHeight = size * 1.4;
    for (const paragraph of text.split("\n")) {
      const words = paragraph.split(/\s+/).filter(Boolean);
      let line = "";
      const flush = () => {
        ensureSpace(lineHeight);
        page.drawText(line, { x: MARGIN, y, size, font: useFont, color });
        y -= lineHeight;
      };
      if (words.length === 0) {
        y -= lineHeight;
        continue;
      }
      for (const word of words) {
        const candidate = line ? `${line} ${word}` : word;
        if (useFont.widthOfTextAtSize(candidate, size) > CONTENT_WIDTH && line) {
          flush();
          line = word;
        } else {
          line = candidate;
        }
      }
      if (line) flush();
    }
  };

  const heading = (text: string) => {
    y -= 8;
    ensureSpace(20);
    drawWrapped(text, 13, bold, rgb(0.05, 0.2, 0.45));
    y -= 2;
  };

  // Title
  drawWrapped("Investment Proposal", 22, bold, rgb(0.05, 0.2, 0.45));
  y -= 6;
  drawWrapped(`Prepared for ${client.profile.name}`, 12, font, rgb(0.35, 0.35, 0.4));
  y -= 10;

  // Client summary
  heading("Client Summary");
  drawWrapped(
    `Risk tolerance: ${client.profile.riskTolerance}` +
      (client.profile.timeHorizonYears
        ? `   |   Time horizon: ${client.profile.timeHorizonYears} years`
        : ""),
    11,
  );
  drawWrapped(`Goals: ${client.profile.goals}`, 11);

  // Recommendation fields
  for (const key of BRIEF_FIELD_KEYS) {
    heading(BRIEF_FIELD_LABELS[key]);
    drawWrapped(brief.fields[key], 11);
  }

  // Disclosures
  heading("Disclosures");
  drawWrapped(DISCLOSURES.replace(/^Disclosures\s*/, ""), 9, font, rgb(0.4, 0.4, 0.45));

  // Approval record
  heading("Approval Record");
  if (brief.approval) {
    drawWrapped(`Approved by: ${brief.approval.approvedBy}`, 11);
    drawWrapped(`Approved version: ${brief.approval.approvedVersion}`, 11);
    drawWrapped(`Timestamp: ${brief.approval.timestamp}`, 11);
  } else {
    drawWrapped("This proposal has not been approved.", 11, font, rgb(0.7, 0.2, 0.2));
  }

  return doc.save();
}
