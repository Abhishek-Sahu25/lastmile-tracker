const express = require('express');
const router = express.Router();
const { register, login, getMe, applyAsAgent } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/apply-agent', applyAsAgent);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;