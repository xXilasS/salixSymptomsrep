const express = require('express');
const { register, login, logout, getMe } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { auditAuth } = require('../middleware/auditMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', auditAuth('login'), login);
router.post('/logout', auditAuth('logout'), logout);
router.get('/me', protect, getMe);

module.exports = router;
