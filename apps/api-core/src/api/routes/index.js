const express = require('express');
const membersRouter = require('./members');
const memoriesRouter = require('./memories');
const remindersRouter = require('./reminders');
const messagesRouter = require('./messages');
const aiLogsRouter = require('./ai-logs');
const statsRouter = require('./stats');

const router = express.Router();

router.use('/members', membersRouter);
router.use('/memories', memoriesRouter);
router.use('/reminders', remindersRouter);
router.use('/messages', messagesRouter);
router.use('/ai-logs', aiLogsRouter);
router.use('/stats', statsRouter);

module.exports = router;
