const express = require("express");
const router = express.Router();
const db = require("../db");

/* GET BANNER */
router.get("/", (req, res) => {

  const sql = "SELECT * FROM sale_banner LIMIT 1";

  db.query(sql, (err, result) => {

    if (err) {
      return res.status(500).json(err);
    }

    res.json(result[0]);

  });

});

/* UPDATE BANNER */
router.put("/", (req, res) => {

  const { title, subtitle, buttonText } = req.body;

  const sql = `
    UPDATE sale_banner
    SET title=?, subtitle=?, button_text=?
    WHERE id=1
  `;

  db.query(
    sql,
    [title, subtitle, buttonText],
    (err) => {

      if (err) {
        return res.status(500).json(err);
      }

      res.json({
        message: "Banner updated successfully"
      });

    }
  );

});

module.exports = router;