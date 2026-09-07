const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testFind() {
  try {
    const list = await prisma.milestone.findMany({ take: 2 });
    console.log('findMany result keys:', Object.keys(list[0]));
    console.log('has checkpoints?', 'checkpoints' in list[0]);
  } catch (e) {
    console.error('findMany error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

testFind();
