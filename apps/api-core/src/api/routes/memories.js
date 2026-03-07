const express = require('express');
const { prisma } = require('@family-ai/database');
const { parsePagination, buildPagination } = require('../utils/pagination');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.memberId) {
      where.memberId = req.query.memberId;
    }
    if (req.query.category) {
      where.category = req.query.category;
    }

    const [data, total] = await Promise.all([
      prisma.familyMemory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          member: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
        },
      }),
      prisma.familyMemory.count({ where }),
    ]);

    return res.json({
      data,
      pagination: buildPagination(page, limit, total),
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    if (!req.body.memberId || !req.body.content) {
      return res.status(400).json({ error: 'memberId and content are required' });
    }

    const memory = await prisma.familyMemory.create({
      data: {
        memberId: req.body.memberId,
        category: req.body.category || null,
        content: req.body.content,
        importance: Number.isInteger(req.body.importance) ? req.body.importance : 1,
      },
    });

    return res.status(201).json(memory);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const memory = await prisma.familyMemory.update({
      where: { id: req.params.id },
      data: {
        memberId: req.body.memberId,
        category: req.body.category ?? undefined,
        content: req.body.content,
        importance: req.body.importance,
      },
    });

    return res.json(memory);
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'memory not found' });
    }
    return res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.familyMemory.delete({
      where: { id: req.params.id },
    });

    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'memory not found' });
    }
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
