const express = require("express");
const router = express.Router();
const db = require("../db");



/* GET ALL COUPONS */
router.get("/", (req, res) => {

  const sql = `
    SELECT * FROM coupons
    ORDER BY id DESC
  `;

  db.query(sql, (err, result) => {

    if (err) {
      return res.status(500).json(err);
    }

    res.json(result);

  });

});



/* CREATE COUPON */
router.post("/", (req, res) => {

  const {
    code,
    discount_type,
    discount_value,
    min_order,
    expiry_date
  } = req.body;

  if (
    !code ||
    !discount_value
  ) {
    return res.status(400).json({
      message: "Required fields missing"
    });
  }

  const sql = `
    INSERT INTO coupons
    (
      code,
      discount_type,
      discount_value,
      min_order,
      expiry_date
    )
    VALUES (?,?,?,?,?)
  `;

  db.query(
    sql,
    [
      code,
      discount_type,
      discount_value,
      min_order,
      expiry_date
    ],
    (err, result) => {

      if (err) {
        return res.status(500).json(err);
      }

      res.json({
        success: true,
        id: result.insertId
      });

    }
  );

});



/* CHECK COUPON */
router.get("/check/:code/:amount", (req, res) => {

  const { code, amount } = req.params;

  const sql = `
    SELECT * FROM coupons
    WHERE code=?
    LIMIT 1
  `;

  db.query(sql, [code], (err, result) => {

    if (err) {
      return res.status(500).json(err);
    }

    if (result.length === 0) {
      return res.status(404).json({
        message: "Invalid Coupon"
      });
    }

    const coupon = result[0];



    /* CHECK MIN ORDER */
    if (
      Number(amount) <
      Number(coupon.min_order)
    ) {
      return res.status(400).json({
        message:
          `Minimum order ₹${coupon.min_order}`
      });
    }



    /* CHECK EXPIRY */
    const today = new Date();
    const expiry = new Date(coupon.expiry_date);

    if (expiry < today) {
      return res.status(400).json({
        message: "Coupon expired"
      });
    }



    res.json(coupon);

  });

});



module.exports = router;