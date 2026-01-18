const express = require("express");
const bcrypt = require("bcrypt");
const {
    RegisterRoutes, 
    login, 
    refresh,
    logout
} = require("../controller/auth/auth");

const router = express.Router();

router.post("/register", RegisterRoutes);
router.post("/login", login);
router.post("/me", refresh);
router.post("/logout", logout);

module.exports = router;
