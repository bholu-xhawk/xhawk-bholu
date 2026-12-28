const { PrismaClient } = require('@prisma/client');

if (!global.__workspacePrisma) {
  const log = process.env.PRISMA_QUERY_LOG === 'true' ? [{ emit: 'event', level: 'query' }] : [];
  global.__workspacePrisma = new PrismaClient({ log });
}

module.exports = global.__workspacePrisma;
