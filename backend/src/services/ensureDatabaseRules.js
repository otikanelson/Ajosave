const mongoose = require('mongoose');

/**
 * The first database setup script gave three collections rules of their own,
 * and MongoDB still enforces them. AjoSave has since outgrown them, so they
 * refuse things that are now normal:
 *
 *  - transactions: must belong to a group, so no wallet top-up or withdrawal
 *  - notifications: old field names, so no notification at all
 *  - groups: no Daily or Bi-Monthly groups, and no payout by vote
 *
 * The models in src/models already check every record before it is saved, so
 * this takes the old rules off. It only touches a rule it recognises, never one
 * added on purpose later. It changes no records.
 */
const isOutdated = {
  transactions: (schema) => (schema.required || []).includes('groupId'),
  notifications: (schema) => (schema.required || []).includes('message'),
  groups: (schema) => {
    const allowed = schema.properties?.frequency?.enum;
    return !!allowed && !allowed.includes('Daily');
  }
};

let outdated = [];
/** For the health check: collections that still have an outdated rule. Should be empty. */
const outdatedDatabaseRules = () => outdated;

const findOutdated = async (db) => {
  const collections = await db.listCollections({ name: { $in: Object.keys(isOutdated) } }).toArray();
  return collections
    .filter(({ name, options }) => options?.validator?.$jsonSchema && isOutdated[name](options.validator.$jsonSchema))
    .map(({ name }) => name);
};

const ensureDatabaseRules = async () => {
  try {
    const { db } = mongoose.connection;
    outdated = await findOutdated(db);
    for (const name of outdated) {
      await db.command({ collMod: name, validator: {} });
      console.log(`✅ Removed the outdated database rule on ${name}`);
    }
    if (outdated.length) outdated = await findOutdated(db);
  } catch (error) {
    console.error(`⚠️ Could not remove the outdated database rules (${outdated.join(', ')}):`, error.message);
  }
};

module.exports = { ensureDatabaseRules, outdatedDatabaseRules };
