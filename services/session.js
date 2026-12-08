const jwt = require("jsonwebtoken");
const { User } = require("../models");

async function getSession(token) {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  const user = await User.findByPk(payload.id, {
    attributes: ["id", "email", "role", "sessionVersion"],
  });
  if (!user || (payload.version ?? 0) !== user.sessionVersion) return null;
  return { id: user.id, email: user.email, role: user.role };
}

module.exports = { getSession };
