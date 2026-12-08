const { getSession } = require("../services/session");

module.exports = async (req, res, next) => {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return res.status(401).json({ error: "Токен не предоставлен" });

  const user = await getSession(token);
  if (!user) return res.status(401).json({ error: "Сессия истекла. Войдите заново." });

  req.user = user;
  next();
};
