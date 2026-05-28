const mongoose = require("mongoose");

const saleBannerSchema = new mongoose.Schema({
  title: String,
  subtitle: String,
  buttonText: String,
  isActive: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

module.exports = mongoose.model("SaleBanner", saleBannerSchema);