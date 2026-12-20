import { prisma } from '@/lib/prisma'

async function main() {
  const tables = await prisma.$queryRawUnsafe(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name='ProductReview'"
  )
  console.log('ProductReview table:', tables)

  const enums = await prisma.$queryRawUnsafe(
    "SELECT typname FROM pg_type WHERE typname='ReviewStatus'"
  )
  console.log('ReviewStatus enum:', enums)

  const reviews = await prisma.productReview.findMany({ take: 1 })
  console.log('Sample query works:', reviews)

  await prisma.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
