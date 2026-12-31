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

let outdated = 'not checked yet';
/** For the health check: collections that still have an outdated rule. Should be an empty list. */
const outdatedDatabaseRules = () => outdated;

const findOutdated = async (db) => {
  // Ask for every collection and pick here: free Atlas databases refuse a filter with a list of names
  const collections = await db.listCollections().toArray();
  return collections
    .filter(({ name, options }) => isOutdated[name] && options?.validator?.$jsonSchema && isOutdated[name](options.validator.$jsonSchema))
    .map(({ name }) => name);
};

const ensureDatabaseRules = async () => {
  try {
    const { db } = mongoose.connection;
    const found = await findOutdated(db);
    for (const name of found) {
      try {
        await db.command({ collMod: name, validator: {} });
        console.log(`✅ Removed the outdated database rule on ${name}`);
      } catch (error) {
        console.error(`⚠️ Could not remove the outdated database rule on ${name}:`, error.message);
      }
    }
    outdated = found.length ? await findOutdated(db) : [];
  } catch (error) {
    outdated = 'could not check';
    console.error('⚠️ Could not check for outdated database rules:', error.message);
  }
};

module.exports = { ensureDatabaseRules, outdatedDatabaseRules };
