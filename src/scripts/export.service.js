import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PrismaClient, exportaciones_formato as FORMATO } from "@prisma/client";
import { Parser } from "json2csv";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EXPORT_DIR = path.join(__dirname, "../../exports");
if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });

export const saveExportRecord = async ({ nombre, formato, rutaAbsoluta, userId = null }) => {
  const stats = fs.statSync(rutaAbsoluta);
  const tamanoKB = Math.round(stats.size / 1024);

  return await prisma.exportaciones.create({
    data: {
      nombre_reporte: nombre,
      formato,
      ruta_archivo: rutaAbsoluta,
      tamano_kb: tamanoKB,
      usuarioId: userId, 
    },
  });
};

export const exportCSV = async ({ data, fileName }) => {
  if (!data || data.length === 0) throw new Error("No hay datos para exportar a CSV");

  const fields = Object.keys(data[0]);
  const parser = new Parser({ fields });
  const csv = parser.parse(data);

  const filePath = path.join(EXPORT_DIR, fileName);
  fs.writeFileSync(filePath, csv, "utf-8");
  return filePath;
};

export const exportExcel = async ({ data, fileName, sheetName = "Hoja1" }) => {
  if (!data || data.length === 0) throw new Error("No hay datos para exportar a Excel");

  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet(sheetName);

  const headers = Object.keys(data[0]);
  ws.addRow(headers);
  data.forEach((row) => ws.addRow(headers.map((h) => row[h])));

  const filePath = path.join(EXPORT_DIR, fileName);
  await workbook.xlsx.writeFile(filePath);
  return filePath;
};

export const exportPDF = async ({ title, columns, data, fileName }) => {
  if (!data || data.length === 0) throw new Error("No hay datos para exportar a PDF");

  const filePath = path.join(EXPORT_DIR, fileName);
  const doc = new PDFDocument({ size: "A4", margin: 40 });
  doc.pipe(fs.createWriteStream(filePath));

  doc.fontSize(18).text(title, { align: "left" }).moveDown(1);
  const headers = columns.map((c) => c.header);
  doc.fontSize(12).text(headers.join(" | ")).moveDown(0.5);

  data.forEach((row) => {
    const line = columns.map((c) => String(row[c.key] ?? "")).join(" | ");
    doc.text(line);
  });

  doc.end();
  return filePath;
};

export const FORMATS = {
  CSV: FORMATO.CSV,
  EXCEL: FORMATO.EXCEL,
  PDF: FORMATO.PDF,
};
