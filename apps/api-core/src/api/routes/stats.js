const express = require('express');
const { prisma } = require('@family-ai/database');

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalMembers,
      totalMemories,
      pendingReminders,
      messagesToday,
      aiLogsToday,
      recentMessages,
    ] = await Promise.all([
      prisma.familyMember.count(),
      prisma.familyMemory.count(),
      prisma.reminder.count({ where: { done: false } }),
      prisma.message.count({
        where: {
          createdAt: { gte: todayStart },
        },
      }),
      prisma.aiLog.count({
        where: {
          createdAt: { gte: todayStart },
        },
      }),
      prisma.message.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          senderName: true,
          message: true,
          groupId: true,
          createdAt: true,
        },
      }),
    ]);

    return res.json({
      totals: {
        members: totalMembers,
        memories: totalMemories,
        pendingReminders,
        messagesToday,
        aiLogsToday,
      },
      recentMessages,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
