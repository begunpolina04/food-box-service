const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { rateLimit } = require("express-rate-limit");
const { User, Sequelize } = require("../models");
const { issueCode, consumeCode } = require("../services/emailCodes");
const { sendCode } = require("../services/email");

const router = express.Router();
const limit = (count) => rateLimit({
  windowMs: 15 * 60_000,
  limit: count,
  message: { error: "Слишком много запросов. Попробуйте позже." },
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const sendLimit = limit(20);
const verifyLimit = limit(50);
const skipLoginLimit =
  process.env.NODE_ENV === 'development'
  && process.env.FOODBOX_DISABLE_LOGIN_LIMIT === 'true';

const loginLimit = skipLoginLimit
  ? (_req, _res, next) => next()
  : limit(35);

function readEmail(value) {
  const email = typeof value === "string" ? value.trim() : "";
  return email.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email) ? email : "";
}

function validPassword(password) {
  return typeof password === "string" && password.length >= 8 && Buffer.byteLength(password) <= 72;
}

async function findUser(email, options = {}) {
  const exact = await User.findOne({ ...options, where: { email } });
  if (exact) return exact;
  const matches = await User.findAll({
    ...options,
    where: Sequelize.where(Sequelize.fn("lower", Sequelize.col("email")), email.toLowerCase()),
    limit: 2,
  });
  return matches.length === 1 ? matches[0] : null;
}

function accountExists(email, transaction) {
  return User.count({
    where: Sequelize.where(Sequelize.fn("lower", Sequelize.col("email")), email),
    transaction,
  });
}

function logMailFailure(error) {
  console.error("Email delivery failed:", error.code || "SMTP_ERROR");
}

router.post("/register", sendLimit, async (req, res) => {
  const email = readEmail(req.body?.email).toLowerCase();
  if (!email) return res.status(400).json({ error: "Введите корректную почту." });
  if (await accountExists(email)) return res.status(409).json({ error: "Эта почта уже зарегистрирована." });
  const code = await issueCode(email, "register");
  if (!code) return res.status(429).json({ error: "Код уже запрошен. Подождите перед повторной отправкой." });
  try {
    await sendCode(email, "register", code);
    res.sendStatus(202);
  } catch (error) {
    logMailFailure(error);
    res.status(503).json({ error: "Не удалось отправить письмо. Повторите попытку через минуту." });
  }
});

router.post("/register/confirm", verifyLimit, async (req, res) => {
  const email = readEmail(req.body?.email).toLowerCase();
  const { code, password } = req.body ?? {};
  if (!email || typeof code !== "string" || !/^\d{6}$/.test(code) || !validPassword(password)) {
    return res.status(400).json({ error: "Введите код из шести цифр и пароль от 8 символов (до 72 байт)." });
  }
  const user = await consumeCode(email, "register", code, async (transaction) => {
    if (await accountExists(email, transaction)) return null;
    const passwordHash = await bcrypt.hash(password, 10);
    return User.create({ email, passwordHash }, { transaction });
  });
  if (!user) return res.status(400).json({ error: "Код неверный или больше не действует. Проверьте его или запросите новый." });
  res.status(201).json({ id: user.id, email: user.email });
});

router.post("/password/request", sendLimit, async (req, res) => {
  const email = readEmail(req.body?.email);
  if (!email) return res.status(400).json({ error: "Введите корректную почту." });
  const user = await findUser(email);
  const code = await issueCode(user?.email ?? email.toLowerCase(), "reset");
  res.sendStatus(202);
  if (user && code) sendCode(user.email, "reset", code).catch(logMailFailure);
});

router.post("/password/reset", verifyLimit, async (req, res) => {
  const email = readEmail(req.body?.email);
  const { code, password } = req.body ?? {};
  if (!email || typeof code !== "string" || !/^\d{6}$/.test(code) || !validPassword(password)) {
    return res.status(400).json({ error: "Введите код из шести цифр и пароль от 8 символов (до 72 байт)." });
  }

  const existing = await findUser(email);
  const userId = await consumeCode(existing?.email ?? email.toLowerCase(), "reset", code, async transaction => {
    if (!existing) return null;
    const user = await User.findByPk(existing.id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) return null;
    const passwordHash = await bcrypt.hash(password, 10);
    await user.update({ passwordHash, sessionVersion: user.sessionVersion + 1 }, { transaction });
    return user.id;
  });
  if (!userId) return res.status(400).json({ error: "Код неверный или больше не действует. Проверьте его или запросите новый." });
  req.app.emit("password-reset", userId);
  res.sendStatus(204);
});

router.post("/login", loginLimit, async (req, res) => {
  const email = readEmail(req.body?.email);
  const password = req.body?.password;
  if (!email || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Введите почту и пароль." });
  }

  const user = await findUser(email);
  if (!user || !await bcrypt.compare(password, user.passwordHash)) {
    return res.status(401).json({ error: "Неверная почта или пароль." });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, version: user.sessionVersion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1h" },
  );
  res.status(200).json({ token });
});

module.exports = router;
