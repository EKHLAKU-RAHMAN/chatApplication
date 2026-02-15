const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getMessages, sendMessage, deleteConversation } = require('../controllers/messageController');

// All routes are protected
router.use(auth);

// Message routes
router.get('/messages/:userId', getMessages);
router.post('/messages', sendMessage);
router.delete('/conversation/:userId', deleteConversation);

module.exports = router;
