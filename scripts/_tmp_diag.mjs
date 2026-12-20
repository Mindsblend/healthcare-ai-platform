import pg from 'pg'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()

const reviews = await client.query(
  'SELECT id, "productId", "userId", "authorName", rating, title, comment, status, "isVerifiedPurchase", "createdAt" FROM "ProductReview" ORDER BY "createdAt" DESC LIMIT 10'
)
console.log('reviews:', reviews.rows)

const admins = await client.query(
  `SELECT id, email, phone, role, "firstName", "lastName" FROM "User" WHERE role = 'ADMIN'`
)
console.log('admins:', admins.rows)

const count = await client.query('SELECT count(*)::int AS c FROM "ProductReview"')
console.log('review count:', count.rows[0].c)

await client.end()
