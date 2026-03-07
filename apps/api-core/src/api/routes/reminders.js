const express = require('express');
const { prisma } = require('@family-ai/database');
const { parsePagination, buildPagination } = require('../utils/pagination');

const router = express.Router();

function parseDateOrNull(value) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const where = {};

    if (req.query.targetMember) {
      where.targetMember = req.query.targetMember;
    }
    if (req.query.done === 'true') {
      where.done = true;
    }
    if (req.query.done === 'false') {
      where.done = false;
    }

    const [data, total] = await Promise.all([
      prisma.reminder.findMany({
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
      prisma.reminder.count({ where }),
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
    if (!req.body.title) {
      return res.status(400).json({ error: 'title is required' });
    }

    const reminder = await prisma.reminder.create({
      data: {
        title: req.body.title,
        description: req.body.description || null,
        remindAt: parseDateOrNull(req.body.remindAt),
        recurrence: req.body.recurrence || null,
        targetMember: req.body.targetMember || null,
        done: Boolean(req.body.done),
      },
    });

    return res.status(201).json(reminder);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const reminder = await prisma.reminder.update({
      where: { id: req.params.id },
      data: {
        title: req.body.title,
        description: req.body.description,
        remindAt: parseDateOrNull(req.body.remindAt),
        recurrence: req.body.recurrence,
        targetMember: req.body.targetMember || null,
        done: typeof req.body.done === 'boolean' ? req.body.done : undefined,
      },
    });

    return res.json(reminder);
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'reminder not found' });
    }
    return res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.reminder.delete({
      where: { id: req.params.id },
    });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'reminder not found' });
    }
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
