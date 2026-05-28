const express = require("express");
const router = express.Router();
const db = require("../db");
const auth = require("../middleware/auth");

// ================= PLACE ORDER FROM CART =================
router.post("/place", auth, (req, res) => {

  const userId = req.user.id;

  const {
    customer,
    phone,
    address,
    amount,
    payment_method,
    items
  } = req.body;

  if (!customer || !phone || !address) {
    return res.status(400).json({
      message: "Delivery details missing"
    });
  }

  if (!items || items.length === 0) {
    return res.status(400).json({
      message: "Cart is empty"
    });
  }

  const totalAmount = parseFloat(amount);

  // CREATE ORDER
  const orderSql = `
    INSERT INTO orders
    (customer, phone, address, amount, status, payment_method, customer_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(
    orderSql,
    [
      customer,
      phone,
      address,
      totalAmount,
      "Pending",
      payment_method || "COD",
      userId
    ],
    (err, orderResult) => {

      if (err) {
        return res.status(500).json(err);
      }

      const orderId = orderResult.insertId;

      // INSERT ORDER ITEMS
      const values = items.map(item => [
        orderId,
        item.id,
        item.name,
        item.price,
        item.quantity || 1,
        item.selectedColor || null,
        item.selectedSize || null
      ]);

      const itemSql = `
        INSERT INTO order_items
        (order_id, product_id, product_name, price, quantity, color, size)
        VALUES ?
      `;

      db.query(itemSql, [values], (err2) => {

        if (err2) {
          return res.status(500).json(err2);
        }

        res.json({
          message: "Order placed successfully",
          orderId
        });

      });

    }
  );

});
// ================= GET USER ORDERS =================
router.get("/", auth, (req, res) => {
  const userId = req.user.id;

  const sql = `
    SELECT * FROM orders
    WHERE customer_id=?
    ORDER BY id DESC
  `;

  db.query(sql, [userId], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });
});

// ================= GET SINGLE ORDER =================
router.get("/:id", auth, (req, res) => {
  const userId = req.user.id;
  const orderId = req.params.id;

  const orderSql = `
    SELECT * FROM orders
    WHERE id=? AND customer_id=?
  `;

  db.query(orderSql, [orderId, userId], (err, order) => {
    if (err) return res.status(500).json(err);

    if (order.length === 0) {
      return res.status(404).json({ message: "Order not found" });
    }

    const itemSql = `
      SELECT * FROM order_items
      WHERE order_id=?
    `;

    db.query(itemSql, [orderId], (err2, items) => {
      if (err2) return res.status(500).json(err2);

      res.json({
        order: order[0],
        items
      });
    });
  });
});

module.exports = router;