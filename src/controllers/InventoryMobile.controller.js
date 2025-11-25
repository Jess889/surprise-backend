import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

function estadoPorStock(stock) {
  if (stock <= 3) return "critico";
  if (stock <= 10) return "bajo";
  return "normal";
}

export const getInventoryMobile = async (req, res) => {
  try {
    const query = (req.query.q || "").trim().toLowerCase();

    let productos = [];

    if (query) {
      productos = await prisma.$queryRawUnsafe(`
        SELECT id, NAME, category, stock, price
        FROM productos
        WHERE LOWER(NAME) LIKE '%${query}%'
           OR LOWER(category) LIKE '%${query}%'
        ORDER BY stock ASC
      `);
    } else {
      productos = await prisma.productos.findMany({
        select: {
          id: true,
          NAME: true,
          category: true,
          stock: true,
          price: true,
        },
        orderBy: { stock: "asc" },
      });
    }

    const items = productos.map((p) => ({
      id: p.id,
      nombre: p.NAME,
      categoria: p.category,
      stock: Number(p.stock) || 0,
      precio: Number(p.price) || 0,
      estado: estadoPorStock(Number(p.stock) || 0),
    }));

    const [total, bajo, critico] = await Promise.all([
      prisma.productos.count(),
      prisma.productos.count({ where: { stock: { gt: 3, lte: 10 } } }),
      prisma.productos.count({ where: { stock: { lte: 3 } } }),
    ]);

    return res.json({
      stats: { total, bajo, critico },
      items,
    });
  } catch (err) {
    console.error("Error en getInventoryMobile:", err);
    return res.status(500).json({ message: "Error al obtener el inventario" });
  }
};
