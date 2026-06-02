import PDFDocument from "pdfkit";

export const sendPdfResponse = (res, title, columns, rows, filename) => {
  const doc = new PDFDocument({ margin: 40, size: "A4" });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  doc.pipe(res);

  doc.fontSize(18).text(title, { align: "center" });
  doc.moveDown();
  doc.fontSize(10);

  const header = columns.map((column) => column.header).join(" | ");
  doc.text(header);
  doc.moveDown(0.5);

  rows.forEach((row) => {
    const line = columns
      .map((column) => (row[column.key] === null || row[column.key] === undefined ? "" : String(row[column.key])))
      .join(" | ");

    doc.text(line);
    doc.moveDown(0.25);
  });

  doc.end();
};
