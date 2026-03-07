const express = require('express');
const { prisma } = require('@family-ai/database');
const { parsePagination, buildPagination } = require('../utils/pagination');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.groupId) {
      where.groupId = req.query.groupId;
    }

    const [data, total] = await Promise.all([
      prisma.message.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.message.count({ where }),
    ]);

    return res.json({
      data,
      pagination: buildPagination(page, limit, total),
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
