import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();


export const getPromociones = async (req, res) => {
  try {
    const promociones = await prisma.promociones.findMany({
      orderBy: { fecha_inicio: "desc" },
    });
    res.json(promociones);
  } catch (error) {
    console.error("Error al obtener promociones:", error);
    res.status(500).json({ message: "Error al obtener promociones" });
  }
};

export const createPromocion = async (req, res) => {
  try {
    const {
      titulo,
      descripcion,
      tipo,
      valor_descuento,
      categoria,
      fecha_inicio,
      fecha_fin,
      estado,
    } = req.body;

    const nuevaPromocion = await prisma.promociones.create({
      data: {
        titulo,
        descripcion,
        tipo,
        valor_descuento: parseFloat(valor_descuento),
        categoria,
        fecha_inicio: new Date(fecha_inicio),
        fecha_fin: new Date(fecha_fin),
        estado: estado || "ACTIVA",
      },
    });

    res.status(201).json(nuevaPromocion);
  } catch (error) {
    console.error("Error al crear promoción:", error);
    res.status(500).json({ message: "Error al crear promoción" });
  }
};


export const getCupones = async (req, res) => {
  try {
    const cupones = await prisma.cupones.findMany({
      orderBy: { fecha_inicio: "desc" },
    });
    res.json(cupones);
  } catch (error) {
    console.error("Error al obtener cupones:", error);
    res.status(500).json({ message: "Error al obtener cupones" });
  }
};

export const createCupon = async (req, res) => {
  try {
    const {
      codigo,
      tipo,
      valor,
      max_usos,
      fecha_inicio,
      fecha_fin,
      estado,
    } = req.body;

    const nuevoCupon = await prisma.cupones.create({
      data: {
        codigo,
        tipo,
        valor: parseFloat(valor),
        max_usos: parseInt(max_usos) || 100,
        fecha_inicio: new Date(fecha_inicio),
        fecha_fin: new Date(fecha_fin),
        estado: estado || "ACTIVO",
      },
    });

    res.status(201).json(nuevoCupon);
  } catch (error) {
    console.error("Error al crear cupón:", error);
    res.status(500).json({ message: "Error al crear cupón" });
  }
};
