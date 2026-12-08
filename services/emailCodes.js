const { createHmac, randomInt, timingSafeEqual } = require("node:crypto");
const { EmailCode, sequelize } = require("../models");

const minute = 60_000;
const maxAttempts = 5;

function digest(email, purpose, code) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update(JSON.stringify([email, purpose, code])).digest("hex");
}

function locked(email, purpose, work) {
  return sequelize.transaction(async transaction => {
    await sequelize.query("SELECT pg_advisory_xact_lock(hashtext(:key))", {
      replacements: { key: `foodbox-code:${purpose}:${email}` }, transaction,
    });
    const row = await EmailCode.findOne({ where: { email, purpose }, transaction });
    return work(row, transaction);
  });
}

function issueCode(email, purpose) {
  return locked(email, purpose, async (row, transaction) => {
    const now = Date.now();
    const sameHour = row && now - row.windowStartedAt.getTime() < 60 * minute;
    if (row && (now - row.sentAt.getTime() < minute || (sameHour && row.sendCount >= 5))) return null;

    let code;
    let codeDigest;
    do {
      code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      codeDigest = digest(email, purpose, code);
    } while (row?.digest === codeDigest);
    await EmailCode.upsert({
      email, purpose, digest: codeDigest,
      expiresAt: new Date(now + 10 * minute),
      sentAt: new Date(now),
      windowStartedAt: sameHour ? row.windowStartedAt : new Date(now),
      sendCount: sameHour ? row.sendCount + 1 : 1,
      attempts: 0,
    }, { transaction });
    return code;
  });
}

function consumeCode(email, purpose, code, complete) {
  return locked(email, purpose, async (row, transaction) => {
    if (!row?.digest || row.expiresAt.getTime() <= Date.now() || row.attempts >= maxAttempts) return null;
    const matches = timingSafeEqual(Buffer.from(row.digest, "hex"), Buffer.from(digest(email, purpose, code), "hex"));
    if (!matches) {
      await row.update({ attempts: row.attempts + 1 }, { transaction });
      return null;
    }
    const result = await complete(transaction);
    await row.update({ digest: null }, { transaction });
    return result;
  });
}

module.exports = { issueCode, consumeCode };
