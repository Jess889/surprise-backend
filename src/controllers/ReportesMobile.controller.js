import { PrismaClient } from "@prisma/client";
import dayjs from "dayjs";
import fs from "fs";
import path from "path";
import {
  exportCSV,
  exportExcel,
  exportPDF,
  saveExportRecord,
  FORMATS,
} from "../scripts/export.service.js";

const prisma = new PrismaClient();
const EXPORT_DIR = path.resolve("exports");

//  RESUMEN RÁPIDO 
export const getResumenRapido = async (req, res) => {
  try {
    const from = dayjs().startOf("day").toDate();
    const to = dayjs().endOf("day").toDate();

    const pedidosHoy = await prisma.pedido.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { id: true, total: true, clienteId: true },
    });

    const ventasHoy = pedidosHoy.reduce((acc, p) => acc + Number(p.total || 0), 0);
    const pedidosCount = pedidosHoy.length;

    const pedidoIds = pedidosHoy.map((p) => p.id);
    const productosVendidos =
      pedidoIds.length > 0
        ? (
            await prisma.pedidoitem.aggregate({
              _sum: { cantidad: true },
              where: { pedidoId: { in: pedidoIds } },
            })
          )._sum.cantidad ?? 0
        : 0;

    const clientesNuevos = await prisma.usuarios.count({
      where: { createdAt: { gte: from, lte: to } },
    });

    res.json({
      ok: true,
      data: {
        ventasHoy,
        pedidosHoy: pedidosCount,
        productosVendidos,
        clientesNuevos,
      },
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
};

// EXPORTACIONES RÁPIDAS 
export const exportVentasHoyCSV = async (req, res) => {
  try {
    const from = dayjs().startOf("day").toDate();
    const to = dayjs().endOf("day").toDate();

    const pedidos = await prisma.pedido.findMany({
      where: { createdAt: { gte: from, lte: to } },
      include: { pedidoitem: true, usuarios: true },
    });

    const rows = pedidos.flatMap((p) =>
      p.pedidoitem.map((it) => ({
        pedidoId: p.id,
        fecha: p.createdAt.toISOString(),
        cliente: `${p.usuarios?.NAME ?? ""} ${p.usuarios?.lastname ?? ""}`.trim(),
        productoId: it.productoId,
        cantidad: it.cantidad,
        subtotal: it.subtotal,
        totalPedido: p.total,
      }))
    );

    if (!rows.length) return res.status(204).send();

    const fileName = `ventas_hoy_${dayjs().format("YYYY-MM-DD")}.csv`;
    const abs = await exportCSV({ data: rows, fileName });

    await saveExportRecord({
      nombre: fileName,
      formato: FORMATS.CSV,
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
};

export const exportInventarioExcel = async (req, res) => {
  try {
    const productos = await prisma.productos.findMany({
      select: { id: true, NAME: true, price: true, stock: true, category: true },
    });
    if (!productos.length) return res.status(204).send();

    const fileName = `inventario_${dayjs().format("YYYY-MM-DD")}.xlsx`;
    const abs = await exportExcel({ data: productos, fileName, sheetName: "Inventario" });

    await saveExportRecord({
      nombre: fileName,
      formato: FORMATS.EXCEL,
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
};

export const exportResumenSemanalPDF = async (req, res) => {
  try {
    const hoy = dayjs();
    const desde = hoy.subtract(6, "day");

    const pedidos = await prisma.pedido.findMany({
      where: { createdAt: { gte: desde.toDate(), lte: hoy.endOf("day").toDate() } },
      select: { total: true, createdAt: true },
    });

    const mapa = pedidos.reduce((acc, p) => {
      const key = dayjs(p.createdAt).format("YYYY-MM-DD");
      acc[key] = (acc[key] || 0) + Number(p.total || 0);
      return acc;
    }, {});

    const data = Object.entries(mapa).map(([fecha, total]) => ({ fecha, total }));
    if (!data.length) return res.status(204).send();

    const columns = [
      { key: "fecha", header: "Fecha" },
      { key: "total", header: "Ventas ($)" },
    ];

    const fileName = `resumen_semanal_${dayjs().format("YYYY-MM-DD")}.pdf`;
    const abs = await exportPDF({ title: "Resumen Semanal", columns, data, fileName });

    await saveExportRecord({
      nombre: fileName,
      formato: FORMATS.PDF,
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ ok: false, message: err.message });
  }
};

//  REPORTES DETALLADOS
export const getVentasPeriodo = async (req, res) => {
  try {
    const { from, to, format = "json" } = req.query;
    if (!from || !to) return res.status(400).json({ message: "from y to son requeridos" });

    const pedidos = await prisma.pedido.findMany({
      where: {
        createdAt: { gte: dayjs(from).startOf("day").toDate(), lte: dayjs(to).endOf("day").toDate() },
      },
      include: { pedidoitem: true, usuarios: true },
    });

    const rows = pedidos.flatMap((p) =>
      p.pedidoitem.map((it) => ({
        pedidoId: p.id,
        fecha: p.createdAt.toISOString(),
        cliente: `${p.usuarios?.NAME ?? ""} ${p.usuarios?.lastname ?? ""}`.trim(),
        productoId: it.productoId,
        cantidad: it.cantidad,
        subtotal: it.subtotal,
        totalPedido: p.total,
      }))
    );

    if (format === "json") return res.json(rows);
    if (!rows.length) return res.status(204).send();

    const fileName = `ventas_${from}_${to}.${format}`;
    let abs = "";

    if (format === "csv") abs = await exportCSV({ data: rows, fileName });
    else if (format === "excel") abs = await exportExcel({ data: rows, fileName });
    else if (format === "pdf") {
      const columns = [
        { key: "fecha", header: "Fecha" },
        { key: "cliente", header: "Cliente" },
        { key: "subtotal", header: "Subtotal" },
        { key: "totalPedido", header: "Total" },
      ];
      abs = await exportPDF({ title: "Ventas por Período", columns, data: rows, fileName });
    }

    if (format !== "json") {
      await saveExportRecord({
        nombre: fileName,
        formato: format.toUpperCase(),
        rutaAbsoluta: abs,
        userId: req.userId,
      });
      res.download(abs, fileName);
    }
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getInventario = async (req, res) => {
  try {
    const { format = "json" } = req.query;
    const productos = await prisma.productos.findMany({
      select: { id: true, NAME: true, category: true, stock: true, price: true },
    });

    if (format === "json") return res.json(productos);
    if (!productos.length) return res.status(204).send();

    const fileName = `inventario_${dayjs().format("YYYY-MM-DD")}.${format}`;
    let abs = "";

    if (format === "excel") abs = await exportExcel({ data: productos, fileName });
    else abs = await exportPDF({
      title: "Inventario Actual",
      columns: [
        { key: "NAME", header: "Producto" },
        { key: "category", header: "Categoría" },
        { key: "stock", header: "Stock" },
        { key: "price", header: "Precio" },
      ],
      data: productos,
      fileName,
    });

    await saveExportRecord({
      nombre: fileName,
      formato: format.toUpperCase(),
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getTopProductos = async (req, res) => {
  try {
    const { limit = 10, format = "json" } = req.query;

    const top = await prisma.pedidoitem.groupBy({
      by: ["productoId"],
      _sum: { cantidad: true },
      orderBy: { _sum: { cantidad: "desc" } },
      take: Number(limit),
    });

    const ids = top.map((t) => t.productoId);
    const productos = await prisma.productos.findMany({
      where: { id: { in: ids } },
      select: { id: true, NAME: true, category: true, price: true },
    });

    const rows = top.map((t) => ({
      productoId: t.productoId,
      nombre: productos.find((p) => p.id === t.productoId)?.NAME || "",
      vendidos: t._sum.cantidad,
    }));

    if (format === "json") return res.json(rows);
    if (!rows.length) return res.status(204).send();

    const fileName = `top_productos_${dayjs().format("YYYY-MM-DD")}.${format}`;
    let abs = "";

    if (format === "csv") abs = await exportCSV({ data: rows, fileName });
    else
      abs = await exportPDF({
        title: "Top Productos Más Vendidos",
        columns: [
          { key: "productoId", header: "ID" },
          { key: "nombre", header: "Producto" },
          { key: "vendidos", header: "Vendidos" },
        ],
        data: rows,
        fileName,
      });

    await saveExportRecord({
      nombre: fileName,
      formato: format.toUpperCase(),
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getFinanciero = async (req, res) => {
  try {
    const { from, to, format = "json" } = req.query;
    if (!from || !to) return res.status(400).json({ message: "from y to son requeridos" });

    const pedidos = await prisma.pedido.findMany({
      where: {
        createdAt: { gte: dayjs(from).startOf("day").toDate(), lte: dayjs(to).endOf("day").toDate() },
      },
      select: { id: true, total: true, createdAt: true, metodoPago: true, estado: true },
    });

    if (format === "json") return res.json(pedidos);
    if (!pedidos.length) return res.status(204).send();

    const fileName = `financiero_${from}_${to}.${format}`;
    let abs = "";

    if (format === "excel") abs = await exportExcel({ data: pedidos, fileName });
    else
      abs = await exportPDF({
        title: "Reporte Financiero",
        columns: [
          { key: "createdAt", header: "Fecha" },
          { key: "id", header: "Pedido" },
          { key: "total", header: "Total" },
          { key: "metodoPago", header: "Pago" },
          { key: "estado", header: "Estado" },
        ],
        data: pedidos,
        fileName,
      });

    await saveExportRecord({
      nombre: fileName,
      formato: format.toUpperCase(),
      rutaAbsoluta: abs,
      userId: req.userId,
    });

    res.download(abs, fileName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// HISTORIAL Y DESCARGAS 
export const getUltimasExportaciones = async (req, res) => {
  try {
    const userId = req.userId;
    const exports = await prisma.exportaciones.findMany({
      where: { usuarioId: userId },
      orderBy: { fecha_generacion: "desc" },
      take: 10,
    });
    res.json(exports);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const downloadExport = async (req, res) => {
  try {
    const exportacion = await prisma.exportaciones.findUnique({
      where: { id: Number(req.params.id) },
    });

    if (!exportacion || !fs.existsSync(exportacion.ruta_archivo))
      return res.status(404).json({ message: "Archivo no encontrado" });

    res.download(exportacion.ruta_archivo, path.basename(exportacion.ruta_archivo));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
