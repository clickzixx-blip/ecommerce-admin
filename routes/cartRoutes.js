const express = require("express");
const router = express.Router();
const db = require("../db");
const auth = require("../middleware/auth");

// ================= ADD TO CART =================
router.post("/add", auth, (req, res) => {
  const userId = req.user.id;
  const { product_id, quantity } = req.body;

  if (!product_id) {
    return res.status(400).json({ message: "Product required" });
  }

  // check if item already exists
  const checkSql = `
    SELECT * FROM cart 
    WHERE user_id=? AND product_id=?
  `;

  db.query(checkSql, [userId, product_id], (err, result) => {
    if (err) return res.status(500).json(err);

    if (result.length > 0) {
      // update quantity
      const updateSql = `
        UPDATE cart 
        SET quantity = quantity + ?
        WHERE user_id=? AND product_id=?
      `;

      db.query(updateSql, [quantity || 1, userId, product_id], (err2) => {
        if (err2) return res.status(500).json(err2);

        res.json({ message: "Cart updated" });
      });

    } else {
      // insert new item
      const insertSql = `
        INSERT INTO cart (user_id, product_id, quantity)
        VALUES (?,?,?)
      `;

      db.query(insertSql, [userId, product_id, quantity || 1], (err3) => {
        if (err3) return res.status(500).json(err3);

        res.json({ message: "Added to cart" });
      });
    }
  });
});

// ================= GET CART =================
router.get("/", auth, (req, res) => {
  const userId = req.user.id;

  const sql = `
  SELECT 
    c.*,
    p.name,
    p.price,
    (
      SELECT image_url
      FROM product_images
      WHERE product_id = p.id
      LIMIT 1
    ) AS image
  FROM cart c
  JOIN products p ON c.product_id = p.id
  WHERE c.user_id=?
`;

  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });
});

// ================= REMOVE ITEM =================
router.delete("/:id", auth, (req, res) => {
  const userId = req.user.id;
  const cartId = req.params.id;

  const sql = `
    DELETE FROM cart 
    WHERE id=? AND user_id=?
  `;

  db.query(sql, [cartId, userId], (err) => {
    if (err) return res.status(500).json(err);

    res.json({ message: "Item removed" });
  });
});

// ================= CLEAR CART =================
router.delete("/clear/all", auth, (req, res) => {
  const userId = req.user.id;

  db.query("DELETE FROM cart WHERE user_id=?", [userId], (err) => {
    if (err) return res.status(500).json(err);

    res.json({ message: "Cart cleared" });
  });
});

module.exports = router;