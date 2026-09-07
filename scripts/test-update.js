const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testUpdate() {
  try {
    const res = await prisma.milestone.update({
      where: { id: 'ms_t1_5' },
      data: {
        checkpoints: JSON.stringify([{ id: 'cp_1', name: 'Test Checkpoint', isCompleted: false }]),
      },
    });
    console.log('Update success:', res.id, res.checkpoints);
  } catch (err) {
    console.error('Update failed:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

testUpdate();
