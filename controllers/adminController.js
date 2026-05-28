const db = require("../db");

// ================= CREATE PRODUCT =================
const createProduct = (req, res) => {
  const { name, price, category_id, subcategory_id, description, image } = req.body;

  if (!name || !price || !category_id) {
    return res.status(400).json({ message: "Missing fields" });
  }

  const sql = `
    INSERT INTO products
    (name, price, category_id, subcategory_id, image, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `;

  db.query(
    sql,
    [name, price, category_id, subcategory_id || null, image || null, description || null],
    (err, result) => {
      if (err) return res.status(500).json(err);

      res.json({
        message: "Product created",
        id: result.insertId
      });
    }
  );
};

// ================= DELETE PRODUCT =================
const deleteProduct = (req, res) => {
  const id = req.params.id;

  db.query("DELETE FROM products WHERE id=?", [id], (err) => {
    if (err) return res.status(500).json(err);

    res.json({
      message: "Product deleted"
    });
  });
};

// ================= GET ORDERS =================
const getOrders = (req, res) => {
  const sql = `
    SELECT * FROM orders ORDER BY id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });
};

module.exports = {
  createProduct,
  deleteProduct,
  getOrders
};