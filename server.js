const express = require('express');
const path = require('path');
const fs = require("fs").promises;
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


const FILE_PROD = path.join(__dirname, 'data/productos.json');

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// GET productos
app.get('/productos', async (req, res) => {
  try {
    const data = await fs.readFile(FILE_PROD, 'utf-8');
    res.json(JSON.parse(data));
  } catch (error) {
    res.status(500).json({ error: "Error leyendo productos" });
  }
});

app.post("/producto", async (req, res) => {
  try {
    const { nombre, precio, stock } = req.body;

    if (!nombre || !precio || stock == null) {
      return res.status(400).json({ error: "Datos incompletos" });
    }

    const productos = JSON.parse(
      await fs.readFile(FILE_PROD, "utf-8")
    );

    const nuevoProducto = {
      id: uuidv4(),
      nombre,
      precio: Number(precio),
      stock: Number(stock)
    };

    productos.push(nuevoProducto);

    await fs.writeFile(FILE_PROD, JSON.stringify(productos, null, 2));

    res.status(201).json(nuevoProducto);

  } catch (error) {
    res.status(500).json({ error: "Error creando producto" });
  }
});

app.put("/producto", async (req, res) => {
  try {
    const { id, nombre, precio, stock } = req.body;

    if (!id) {
      return res.status(400).json({ error: "ID requerido" });
    }

    const productos = JSON.parse(
      await fs.readFile(FILE_PROD, "utf-8")
    );

    const index = productos.findIndex(p => p.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    productos[index] = {
      ...productos[index],
      nombre: nombre ?? productos[index].nombre,
      precio: precio ?? productos[index].precio,
      stock: stock ?? productos[index].stock
    };

    await fs.writeFile(FILE_PROD, JSON.stringify(productos, null, 2));

    res.status(200).json(productos[index]);

  } catch (error) {
    res.status(500).json({ error: "Error actualizando producto" });
  }
});

app.delete("/producto", async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ error: "ID requerido" });
    }

    const productos = JSON.parse(
      await fs.readFile(FILE_PROD, "utf-8")
    );

    const nuevoListado = productos.filter(p => p.id !== id);

    if (nuevoListado.length === productos.length) {
      return res.status(404).json({ error: "Producto no encontrado" });
    }

    await fs.writeFile(FILE_PROD, JSON.stringify(nuevoListado, null, 2));

    res.status(200).json({ mensaje: "Producto eliminado" });

  } catch (error) {
    res.status(500).json({ error: "Error eliminando producto" });
  }
});

const FILE_VENT = path.join(__dirname, 'data/ventas.json');
// POST venta
app.post('/venta', async (req, res) => {
  try {
    const { productos, usuario } = req.body;

    if (!productos || productos.length === 0) {
      return res.status(400).json({ error: 'Carrito vacío' });
    }

    const productosActuales = JSON.parse(
      await fs.readFile(FILE_PROD, 'utf-8')
    );

    const ventas = JSON.parse(
      await fs.readFile(FILE_VENT, 'utf-8')
    );

    let total = 0;

    for (let item of productos) {
      const producto = productosActuales.find(p => p.id === item.id);

      if (!producto) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      if (producto.stock <= 0) {
        return res.status(409).json({
          error: `Stock insuficiente para ${producto.nombre}`
        });
      }

      producto.stock -= 1;
      total += producto.precio;
    }

    const nuevaVenta = {
        id: uuidv4(),
        fecha: new Date().toISOString(),
        usuario,
        productos,
        total
    };

    ventas.push(nuevaVenta);

    await fs.writeFile(FILE_PROD, JSON.stringify(productosActuales, null, 2));
    await fs.writeFile(FILE_VENT, JSON.stringify(ventas, null, 2));

    res.status(201).json(nuevaVenta);

  } catch (error) {
    res.status(500).json({ error: 'Error procesando la venta' });
  }
});

// Ruta para mostrar ventas
app.get("/ventas", async (req, res) => {
  try {
    const data = await fs.readFile(FILE_VENT, "utf-8");
    const ventas = JSON.parse(data);
    res.json(ventas);
  } catch (error) {
    res.status(500).json({ error: "Error leyendo ventas" });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor en http://localhost:${PORT}`);
});