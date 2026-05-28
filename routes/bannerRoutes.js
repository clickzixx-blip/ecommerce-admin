const express = require("express");
const router = express.Router();
const db = require("../db");


router.get("/", (req,res)=>{
db.query(
"SELECT * FROM banners ORDER BY id ASC",
(err,result)=>{
if(err) return res.status(500).json(err);
res.json(result);
});
});


router.post("/", (req,res)=>{

const { image } = req.body;

db.query(
"INSERT INTO banners (image) VALUES (?)",
[image],
(err,result)=>{
if(err) return res.status(500).json(err);

res.json({
id: result.insertId,
image
});
});

});


router.delete("/:id",(req,res)=>{

db.query(
"DELETE FROM banners WHERE id=?",
[req.params.id],
(err)=>{
if(err) return res.status(500).json(err);

res.json({message:"Deleted"});
});

});


module.exports = router;