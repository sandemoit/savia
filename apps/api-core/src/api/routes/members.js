const express = require('express');
const { prisma } = require('@family-ai/database');
const { parsePagination, buildPagination } = require('../utils/pagination');

const router = express.Router();

function sanitizeMemberPayload(body) {
  return {
    name: body.name,
    nickname: body.nickname || null,
    phone: body.phone || null,
    role: body.role || null,
    traits: body.traits ?? null,
    preferences: body.preferences ?? null,
    speakingStyle: body.speakingStyle ?? null,
  };
}

router.get('/', async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [data, total] = await Promise.all([
      prisma.familyMember.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              memories: true,
              reminders: true,
            },
          },
        },
      }),
      prisma.familyMember.count(),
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
    if (!req.body.name) {
      return res.status(400).json({ error: 'name is required' });
    }

    const member = await prisma.familyMember.create({
      data: sanitizeMemberPayload(req.body),
    });

    return res.status(201).json(member);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'phone already exists' });
    }
    return res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const member = await prisma.familyMember.findUnique({
      where: { id: req.params.id },
      include: {
        memories: {
          orderBy: { createdAt: 'desc' },
        },
        reminders: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!member) {
      return res.status(404).json({ error: 'member not found' });
    }

    return res.json(member);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const member = await prisma.familyMember.update({
      where: { id: req.params.id },
      data: sanitizeMemberPayload(req.body),
    });
    return res.json(member);
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'member not found' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'phone already exists' });
    }
    return res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await prisma.familyMember.delete({
      where: { id: req.params.id },
    });
    return res.status(204).send();
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ error: 'member not found' });
    }
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
