import { PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
// @ts-expect-error Plain Node helper shared with the Vercel UI build.
import { parsePreviewAccountSeed } from './preview-account-seed.mjs';

const prisma = new PrismaClient();
try {
  const seedFile = process.env.PLAYGROUND_FOUNDER_SEED_FILE ?? 'apps/beta-web/public/local-accounts.json';
  const seed = parsePreviewAccountSeed(process.env.PLAYGROUND_FOUNDER_SEED_JSON ?? readFileSync(resolve(seedFile), 'utf8'));
  await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.upsert({ where: { slug: 'playground-hq' }, update: {}, create: { name: 'Playground HQ', slug: 'playground-hq' } });
    const members = [];
    for (const account of seed.accounts) {
      const founder = await tx.user.findFirst({ where: { orgId: organization.id, founderKey: account.id } });
      const existing = founder ?? await tx.user.findUnique({ where: { username: account.username } });
      if (existing && existing.orgId !== organization.id) throw new Error('A founder username belongs to another organization; seed stopped without changing it.');
      const { credential } = account;
      const user = existing ?? await tx.user.create({ data: { orgId: organization.id, username: account.username, founderKey: account.id, email: `${account.username}@playground.local`, displayName: account.displayName,
        passwordHash: `pbkdf2-sha256$${credential.iterations}$${credential.salt}$${credential.hash}`, globalRole: account.id === 'prabh' ? 'owner' : 'admin', workspaceRoleDefault: 'manager', profileJson: { email: '', bio: '', theme: 'light', timezone: 'Asia/Kolkata' },
      } });
      members.push(user);
    }
    const project = await tx.project.upsert({ where: { orgId_slug: { orgId: organization.id, slug: 'playground-hq' } }, update: {}, create: { orgId: organization.id, slug: 'playground-hq', name: 'Playground HQ', status: 'active', createdBy: members[0].id } });
    for (const user of members) await tx.projectMember.upsert({ where: { projectId_userId: { projectId: project.id, userId: user.id } }, update: {}, create: { projectId: project.id, userId: user.id, projectRole: 'manager', isActive: true, canApproveTruthChanges: true, roleInProject: 'Founder' } });
  }, { timeout: 20000 });
  console.log('Founder accounts and shared workspace are ready. Existing passwords and records were preserved.');
} finally { await prisma.$disconnect(); }
