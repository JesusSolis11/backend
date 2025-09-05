const express = require('express');
const cors = require('cors');
const { sql, poolPromise } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

// Obtener todos los productos
app.get('/api/productos', async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query('SELECT * FROM productos');
    res.json(result.recordset);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener productos' });
  }
});

// Obtener producto por id
app.get('/api/productos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM productos WHERE id = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    res.json(result.recordset[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al obtener producto' });
  }
});

// Crear producto
app.post('/api/productos', async (req, res) => {
  const { nombre, sku, precio, stock, categoria, activo } = req.body;
  if (!nombre || !sku || !precio || !categoria) {
    return res.status(400).json({ message: 'Faltan campos obligatorios' });
  }
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('nombre', sql.VarChar(120), nombre)
      .input('sku', sql.VarChar(60), sku)
      .input('precio', sql.Decimal(10, 2), precio)
      .input('stock', sql.Int, stock || 0)
      .input('categoria', sql.VarChar(80), categoria)
      .input('activo', sql.Bit, activo !== undefined ? activo : true)
      .query(`INSERT INTO productos (nombre, sku, precio, stock, categoria, activo)
              VALUES (@nombre, @sku, @precio, @stock, @categoria, @activo)`);
    res.status(201).json({ message: 'Producto creado' });
  } catch (error) {
    console.error(error);
    if (error.number === 2627) { // Violación de clave única (SKU)
      return res.status(400).json({ message: 'SKU ya existe' });
    }
    res.status(500).json({ message: 'Error al crear producto' });
  }
});

// Actualizar producto
app.put('/api/productos/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, sku, precio, stock, categoria, activo } = req.body;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM productos WHERE id = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    await pool.request()
      .input('id', sql.Int, id)
      .input('nombre', sql.VarChar(120), nombre)
      .input('sku', sql.VarChar(60), sku)
      .input('precio', sql.Decimal(10, 2), precio)
      .input('stock', sql.Int, stock)
      .input('categoria', sql.VarChar(80), categoria)
      .input('activo', sql.Bit, activo)
      .query(`UPDATE productos SET 
                nombre = @nombre,
                sku = @sku,
                precio = @precio,
                stock = @stock,
                categoria = @categoria,
                activo = @activo
              WHERE id = @id`);
    res.json({ message: 'Producto actualizado' });
  } catch (error) {
    console.error(error);
    if (error.number === 2627) {
      return res.status(400).json({ message: 'SKU ya existe' });
    }
    res.status(500).json({ message: 'Error al actualizar producto' });
  }
});

// Eliminar producto
app.delete('/api/productos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await poolPromise;
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query('SELECT * FROM productos WHERE id = @id');
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: 'Producto no encontrado' });
    }
    await pool.request()
      .input('id', sql.Int, id)
      .query('DELETE FROM productos WHERE id = @id');
    res.json({ message: 'Producto eliminado' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error al eliminar producto' });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`API escuchando en puerto ${PORT}`));