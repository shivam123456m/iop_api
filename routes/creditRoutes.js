const express = require("express");
const router = express.Router();
const rateLimit = require("express-rate-limit");

const ApiAuthLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hrs
  max: 800,
  message: "Too many requests from this IP, please try again later.",
});

const {
  getBalance,
  addCredits,
  buyVolume,
  getBalancetoshowcase
} = require("../controller/credit/creditController");

router.get("/balance", getBalance);
router.get("/balance/toshow", getBalancetoshowcase);
router.post("/add", addCredits);
router.post("/buy-volume", buyVolume);

module.exports = router;
