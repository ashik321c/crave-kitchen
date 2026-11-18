import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Migrations use the direct (unpooled) connection when the host provides one.
  datasource: { url: process.env.DATABASE_URL_UNPOOLED || env('DATABASE_URL') },
});
