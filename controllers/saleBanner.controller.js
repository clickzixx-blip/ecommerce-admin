const SaleBanner = require("../models/SaleBanner");

// GET banner (frontend use)
exports.getBanner = async (req, res) => {
  try {
    const banner = await SaleBanner.findOne({ isActive: true });
    res.json(banner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE banner (admin use)
exports.updateBanner = async (req, res) => {
  try {
    const { title, subtitle, buttonText } = req.body;

    const banner = await SaleBanner.findOneAndUpdate(
      { isActive: true },
      { title, subtitle, buttonText },
      { new: true, upsert: true }
    );

    res.json(banner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};