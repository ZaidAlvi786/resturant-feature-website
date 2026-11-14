/** npm run db:migrate | db:seed | db:reset
 *  Give an existing account access to another restaurant: npx tsx scripts/db.ts add-member <slug> <email> <role>
 *  Set someone's password (NEW_PASSWORD):                  npx tsx scripts/db.ts set-password <email>
 *  Add the stock photos to an existing demo database:     npx tsx scripts/db.ts demo-photos
 *  Add newer demo dishes to an existing demo database:    npx tsx scripts/db.ts demo-menu
 *  Serve a restaurant on another address:                  npx tsx scripts/db.ts add-domain <slug> <domain>
