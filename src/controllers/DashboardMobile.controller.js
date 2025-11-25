import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export const getDashboardData = async (req, res) => {
  try {
    const now = new Date();

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const endOfYesterday = new Date(endOfToday);
    endOfYesterday.setDate(endOfYesterday.getDate() - 1);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    const ventasHoy = await prisma.sales.aggregate({
      _sum: { total: true },
      where: { saleDate: { gte: startOfToday, lte: endOfToday } },
    });

    const ventasAyer = await prisma.sales.aggregate({
      _sum: { total: true },
      where: { saleDate: { gte: startOfYesterday, lte: endOfYesterday } },
    });

    const pedidosHoy = await prisma.pedido.count({
      where: { createdAt: { gte: startOfToday, lte: endOfToday } },
    });

    const pedidosAyer = await prisma.pedido.count({
      where: { createdAt: { gte: startOfYesterday, lte: endOfYesterday } },
    });

    const ingresosMes = await prisma.sales.aggregate({
      _sum: { total: true },
      where: { saleDate: { gte: startOfMonth, lte: endOfMonth } },
    });

    const ingresosMesAnterior = await prisma.sales.aggregate({
      _sum: { total: true },
      where: { saleDate: { gte: startOfLastMonth, lte: endOfLastMonth } },
    });

    const topProductos = await prisma.sales.groupBy({
      by: ["productId"],
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 10,
    });

    const productosConNombre = await Promise.all(
      topProductos.map(async (item) => {
        const producto = await prisma.productos.findUnique({
          where: { id: item.productId },
          select: { NAME: true },
        });
        return {
          id: item.productId,
          nombre: producto?.NAME || "Desconocido",
          cantidad: item._sum.quantity || 0,
          total: item._sum.total || 0,
        };
      })
    );

    const calcPercent = (actual, anterior) => {
      if (!anterior || anterior === 0) return 0;
      return ((actual - anterior) / anterior) * 100;
    };

    const ventasHoyTotal = ventasHoy._sum.total || 0;
    const ventasAyerTotal = ventasAyer._sum.total || 0;
    const ingresosActual = ingresosMes._sum.total || 0;
    const ingresosAnterior = ingresosMesAnterior._sum.total || 0;

    const data = {
      ventasHoy: ventasHoyTotal,
      ventasAyer: ventasAyerTotal,
      pedidosHoy,
      pedidosAyer,
      ingresosMes: ingresosActual,
      ingresosMesAnterior: ingresosAnterior,
      ventasPorcentaje: calcPercent(ventasHoyTotal, ventasAyerTotal),
      pedidosPorcentaje: calcPercent(pedidosHoy, pedidosAyer),
      ingresosPorcentaje: calcPercent(ingresosActual, ingresosAnterior),
      topProductos: productosConNombre,
    };

    return res.json(data);
  } catch (error) {
    console.error("Error en Dashboard:", error);
    return res.status(500).json({ message: "Error al obtener datos del dashboard" });
  }
};
