const express = require("express");
const router = express.Router();
const db = require("../db");
const roleAuth = require("../middleware/roleAuth");

// ================= GET ALL ORDERS (ADMIN) =================
router.get("/", roleAuth, (req, res) => {
  const sql = `
    SELECT o.*, u.name, u.email
    FROM orders o
    LEFT JOIN users u ON o.customer_id = u.id
    ORDER BY o.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result);
  });
});

// ================= UPDATE ORDER STATUS =================
router.patch("/:id", roleAuth, (req, res) => {
  const orderId = req.params.id;
  const { status } = req.body;

  const allowedStatus = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

  if (!allowedStatus.includes(status)) {
    return res.status(400).json({ message: "Invalid status" });
  }

  const sql = `
    UPDATE orders
    SET status=?
    WHERE id=?
  `;

  db.query(sql, [status, orderId], (err) => {
    if (err) return res.status(500).json(err);

    res.json({ message: "Order status updated" });
  });
});

// ================= DELETE ORDER (ADMIN) =================
router.delete("/:id", roleAuth, (req, res) => {
  const orderId = req.params.id;

  db.query("DELETE FROM order_items WHERE order_id=?", [orderId], (err1) => {
    if (err1) return res.status(500).json(err1);

    db.query("DELETE FROM orders WHERE id=?", [orderId], (err2) => {
      if (err2) return res.status(500).json(err2);

      res.json({ message: "Order deleted successfully" });
    });
  });
});

module.exports = router;