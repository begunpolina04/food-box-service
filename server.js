require("dotenv").config();

const mongoose = require('mongoose');

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const express = require("express");
const cors = require("cors");
const app = express();
const PORT = process.env.PORT || 3000;

const planRoutes = require("./routes/planRoutes");
const authRoutes = require("./routes/auth");
const profileRoutes = require("./routes/profile");
const adminRoutes = require("./routes/admin");

app.use(cors());
app.use(express.json());

const mongoPlanRoutes = require("./routes/mongoPlanRoutes");
app.use("/api/mongo-plans", mongoPlanRoutes);

app.use("/api/plans", planRoutes);
app.use("/auth", authRoutes);
app.use("/profile", profileRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

app.use((err, req, res, next) => {
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
