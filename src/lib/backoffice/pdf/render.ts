import {
  PDFDocument,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFImage,
  type PDFPage,
} from "pdf-lib";

import type { ClientQuotePdfModel } from "./model";
import {
  A4_HEIGHT,
  A4_WIDTH,
  embedPdfAssets,
  safeFontText,
  wrapPdfText,
  type PdfFonts,
} from "./shared";

const MARGIN_X = 60;
const RULE_X = 54;
const RULE_RIGHT = A4_WIDTH - RULE_X;
const PRICE_X = 68;
const PRICE_RIGHT = A4_WIDTH - PRICE_X;
const CONTENT_BOTTOM = 60;
const CONTACT_HEIGHT = 90;

// Client documents are strictly black and white: greys only.
const colors = {
  black: rgb(0.08, 0.08, 0.08),
  muted: rgb(0.4, 0.4, 0.4),
  border: rgb(0.86, 0.86, 0.86),
  panel: rgb(0.95, 0.95, 0.95),
  white: rgb(1, 1, 1),
};

class ClientQuotePdfComposer {
  private page!: PDFPage;
  private y = 0;

  constructor(
    private readonly document: PDFDocument,
    private readonly fonts: PdfFonts,
    private readonly brandFont: PDFFont,
    private readonly model: ClientQuotePdfModel,
    private readonly monogram: PDFImage | null,
  ) {}

  compose(): void {
    this.addPage(true);
    this.drawCustomerAndObject();
    this.drawWorkDescription();
    this.drawPriceNoteAndContact();
  }

  private addPage(first: boolean): void {
    this.page = this.document.addPage([A4_WIDTH, A4_HEIGHT]);
    this.page.drawRectangle({
      x: 0,
      y: 0,
      width: A4_WIDTH,
      height: A4_HEIGHT,
      color: colors.white,
    });

    if (first) {
      this.drawFirstHeader();
      this.y = 619;
      return;
    }

    this.drawContinuationHeader();
    this.y = 752;
  }

  private drawFirstHeader(): void {
    this.drawLogo();

    const x = 357;
    this.drawText("OFFERTE", x, 763, 23, this.fonts.bold, colors.black);
    const details = [
      ["Nr.", this.model.quoteNumber],
      ["Datum", this.model.quoteDate],
      ["Gültigkeit", "30 Tage"],
    ];
    details.forEach(([label, value], index) => {
      const y = 697 - index * 15;
      this.drawText(label, x, y, 10, this.fonts.bold, colors.black);
      const labelWidth = this.fonts.bold.widthOfTextAtSize(`${label} `, 10);
      this.drawText(value, x + labelWidth, y, 10, this.fonts.regular, colors.black);
    });
  }

  private drawLogo(): void {
    const left = MARGIN_X;
    const right = 236;
    const center = (left + right) / 2;

    if (this.monogram) {
      const height = 39;
      const width = (this.monogram.width / this.monogram.height) * height;
      this.page.drawImage(this.monogram, {
        x: center - width / 2,
        y: 748,
        width,
        height,
      });
    }

    const ruleY = 760;
    for (const [start, end, dot] of [
      [left, left + 43, left + 49],
      [right - 43, right, right - 49],
    ]) {
      this.drawRule(start, end, ruleY, 0.7, colors.black);
      this.page.drawCircle({ x: dot, y: ruleY, size: 1.5, color: colors.black });
    }

    const wordmarkWidth = 116;
    const wordmarkX = center - wordmarkWidth / 2;
    this.drawSpacedText("PEIXOTO", wordmarkX, 730, 19, wordmarkWidth, this.brandFont);
    this.drawRule(wordmarkX, wordmarkX + wordmarkWidth, 723.5, 0.6, colors.black);
    this.drawSpacedText("BODENBESCHICHTUNGEN", center - 48, 713, 7.4, 96, this.fonts.regular);
  }

  /** Spreads the letters evenly so the text is exactly `width` wide. */
  private drawSpacedText(
    value: string,
    x: number,
    y: number,
    size: number,
    width: number,
    font: PDFFont,
  ): void {
    const gap = (width - font.widthOfTextAtSize(value, size)) / (value.length - 1);
    let cursor = x;
    for (const character of value) {
      this.drawText(character, cursor, y, size, font, colors.black);
      cursor += font.widthOfTextAtSize(character, size) + gap;
    }
  }

  private drawRule(
    start: number,
    end: number,
    y: number,
    thickness: number,
    color: ReturnType<typeof rgb>,
  ): void {
    this.page.drawLine({ start: { x: start, y }, end: { x: end, y }, thickness, color });
  }

  private drawContinuationHeader(): void {
    this.drawText("CP PEIXOTO", MARGIN_X, 802, 10, this.fonts.bold, colors.black);
    this.drawRightAligned(
      `OFFERTE · ${this.model.quoteNumber}`,
      A4_WIDTH - MARGIN_X,
      802,
      8.5,
      this.fonts.bold,
      colors.muted,
    );
    this.drawRule(RULE_X, RULE_RIGHT, 786, 0.65, colors.border);
  }

  private ensureSpace(height: number): void {
    if (this.y - height < CONTENT_BOTTOM) this.addPage(false);
  }

  private drawCustomerAndObject(): void {
    const objectX = 304;
    const lineHeight = 14;
    const drawColumn = (label: string, value: string, x: number, width: number): number => {
      this.drawText(label, x, this.y, 8.5, this.fonts.regular, colors.muted);
      const lines = wrapPdfText(value, this.fonts.bold, 10.5, width);
      lines.forEach((line, index) => {
        this.drawText(line, x, this.y - 18 - index * lineHeight, 10.5, this.fonts.bold, colors.black);
      });
      return 18 + Math.max(0, lines.length - 1) * lineHeight;
    };

    const customerHeight = drawColumn(
      "KUNDE",
      this.model.clientName || "—",
      MARGIN_X,
      objectX - MARGIN_X - 24,
    );
    const objectWidth = A4_WIDTH - MARGIN_X - objectX;
    let objectHeight = drawColumn(
      "OBJEKT",
      this.model.objectDescription ?? this.model.projectLocation ?? "—",
      objectX,
      objectWidth,
    );
    if (this.model.objectDescription && this.model.projectLocation) {
      for (const line of wrapPdfText(
        this.model.projectLocation,
        this.fonts.regular,
        9,
        objectWidth,
      )) {
        objectHeight += 13;
        this.drawText(line, objectX, this.y - objectHeight, 9, this.fonts.regular, colors.muted);
      }
    }

    this.y -= Math.max(customerHeight, objectHeight) + 19;
    this.drawRule(RULE_X, RULE_RIGHT, this.y, 0.7, colors.border);
    this.y -= 35;
  }

  private drawWorkDescription(): void {
    if (this.model.workDescription.length === 0) return;

    this.ensureSpace(46);
    this.drawText("ARBEITSBESCHREIBUNG", MARGIN_X, this.y, 11.5, this.fonts.bold, colors.black);
    this.y -= 22;

    const textX = MARGIN_X + 10;
    for (const item of this.model.workDescription) {
      const lines = wrapPdfText(item, this.fonts.regular, 10.2, A4_WIDTH - MARGIN_X - textX);
      lines.forEach((line, index) => {
        this.ensureSpace(14);
        if (index === 0) {
          this.page.drawCircle({
            x: MARGIN_X + 2,
            y: this.y + 3.4,
            size: 1.1,
            color: colors.black,
          });
        }
        this.drawText(line, textX, this.y, 10.2, this.fonts.regular, colors.black);
        this.y -= 14;
      });
      this.y -= 4.7;
    }
  }

  private drawPriceNoteAndContact(): void {
    const { discount } = this.model;
    const boxHeight = 49;
    // The price, note and contact details always stay together on one page.
    this.ensureSpace(20 + (discount ? 52 : 0) + boxHeight + 32 + CONTACT_HEIGHT);
    this.y -= 20;

    if (discount) {
      for (const [label, amount] of [
        ["Gesamtbetrag", discount.total],
        [discount.label, discount.amount],
      ]) {
        this.drawText(label, PRICE_X, this.y, 11, this.fonts.regular, colors.black);
        this.drawRightAligned(amount, PRICE_RIGHT, this.y, 11, this.fonts.regular, colors.black);
        this.y -= 19;
      }
      this.y += 5;
    }

    this.y -= boxHeight;
    this.page.drawRectangle({
      x: RULE_X,
      y: this.y,
      width: RULE_RIGHT - RULE_X,
      height: boxHeight,
      color: colors.panel,
    });
    this.drawText("PAUSCHALPREIS", PRICE_X, this.y + 16.5, 11.5, this.fonts.bold, colors.black);
    this.drawRightAligned(
      this.model.pauschalpreis,
      PRICE_RIGHT,
      this.y + 17,
      17.5,
      this.fonts.bold,
      colors.black,
    );

    this.y -= 32;
    this.drawText(
      "Ausführung nach Vereinbarung. Zusätzliche Arbeiten nur nach Rücksprache.",
      MARGIN_X,
      this.y,
      8.3,
      this.fonts.regular,
      colors.muted,
    );

    this.y -= 79;
    this.drawText(
      "CP PEIXOTO - Bodenbeschichtungen",
      MARGIN_X,
      this.y,
      11.5,
      this.fonts.bold,
      colors.black,
    );
    this.drawText(
      "+41 77 218 85 37 | www.cp-peixoto.ch",
      MARGIN_X,
      this.y - 12,
      8.3,
      this.fonts.regular,
      colors.muted,
    );
  }

  private drawText(
    value: string,
    x: number,
    y: number,
    size: number,
    font: PDFFont,
    color: ReturnType<typeof rgb>,
  ): void {
    this.page.drawText(safeFontText(value, font), { x, y, size, font, color });
  }

  private drawRightAligned(
    value: string,
    right: number,
    y: number,
    size: number,
    font: PDFFont,
    color: ReturnType<typeof rgb>,
  ): void {
    const width = font.widthOfTextAtSize(safeFontText(value, font), size);
    this.drawText(value, right - width, y, size, font, color);
  }
}

export async function renderCustomerQuotePdf(
  model: ClientQuotePdfModel,
  monogramBytes?: Uint8Array,
): Promise<Uint8Array> {
  const document = await PDFDocument.create();
  const { fonts, logo: monogram } = await embedPdfAssets(document, monogramBytes);
  const brandFont = await document.embedFont(StandardFonts.TimesRoman);

  document.setTitle(`Offerte ${model.quoteNumber}`);
  document.setAuthor("CP Peixoto");
  document.setCreator("Backoffice CP Peixoto");
  document.setProducer("CP Peixoto");
  document.setSubject("Offerte Bodenbeschichtungen");

  new ClientQuotePdfComposer(document, fonts, brandFont, model, monogram).compose();
  return document.save({ useObjectStreams: true });
}
