const { Pool } = require('pg')

const p = new Pool({
  connectionString:
    'postgresql://postgres:kian13871387@localhost:5432/attari24_db?schema=public',
})

;(async () => {
  try {
    const r = await p.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name='ProductReview'"
    )
    console.log('ProductReview table:', JSON.stringify(r.rows))

    const e = await p.query(
      "SELECT typname FROM pg_type WHERE typname='ReviewStatus'"
    )
    console.log('ReviewStatus enum:', JSON.stringify(e.rows))

    const c = await p.query(
      "SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = 'public.ProductReview'::regclass"
    )
    console.log('Constraints:', JSON.stringify(c.rows))

    // Test insert
    const testReview = await p.query(
      'INSERT INTO "public"."ProductReview" ("id", "productId", "userId", "rating", "title", "comment", "status", "isVerifiedPurchase", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) RETURNING id',
      ['test-review-1', 1, 'test-user-id', 5, 'Test review', 'Test comment', 'PENDING', false]
    )
    console.log('Created review:', testReview.rows[0].id)

    // Test duplicate
    try {
      await p.query(
        'INSERT INTO "public"."ProductReview" ("id", "productId", "userId", "rating", "title", "comment", "status", "isVerifiedPurchase", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP) RETURNING id',
        ['test-review-2', 1, 'test-user-id', 3, 'Dup', 'Dup comment', 'PENDING', false]
      )
      console.log('ERROR: Duplicate should have failed!')
    } catch (err) {
      console.log('Unique constraint works correctly')
    }

    // Cleanup
    await p.query('DELETE FROM "public"."ProductReview" WHERE id = $1', [
      'test-review-1',
    ])
    console.log('Cleanup done')
  } catch (err) {
    console.error('Error:', err.message)
  } finally {
    await p.end()
  }
})()
