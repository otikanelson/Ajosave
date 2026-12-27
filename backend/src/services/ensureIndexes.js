const User = require('../models/Users');

/**
 * BVN and NIN used to be required, with plain unique indexes. Now that they are
 * optional, a plain unique index would treat every account without one as a
 * duplicate and block the second sign-up. This swaps those two indexes for
 * sparse ones, once. After that it only reads the index list.
 */
const ensureOptionalIdentityIndexes = async () => {
  try {
    const collection = User.collection;
    const indexes = await collection.indexes().catch(() => []);
    for (const field of ['bvn', 'nin']) {
      const existing = indexes.find((i) => i.key && Object.keys(i.key).length === 1 && i.key[field]);
      if (existing && existing.sparse) continue;
      if (existing) await collection.dropIndex(existing.name).catch(() => {});
      await collection.createIndex({ [field]: 1 }, { unique: true, sparse: true });
      console.log(`✅ ${field} index now allows accounts without a ${field.toUpperCase()}`);
    }
  } catch (error) {
    console.error('⚠️ Could not update the BVN/NIN indexes:', error.message);
  }
};

module.exports = { ensureOptionalIdentityIndexes };
