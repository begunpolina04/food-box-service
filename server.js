require("dotenv").config();

const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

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
const mongoPlanRoutes = require("./routes/mongoPlanRoutes");
const orderRoutes = require("./routes/orderRoutes");

app.use(cors({ origin: 'http://localhost' }));
app.use(express.json());

app.use("/api/mongo-plans", mongoPlanRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/orders", orderRoutes);
app.use("/auth", authRoutes);
app.use("/profile", profileRoutes);
app.use("/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

app.use((err, req, res, next) => {
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:5173", methods: ["GET", "POST"] }
});

const Message = require('./models/messageModel');

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Ошибка авторизации: нет токена"));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded;
    next();
  } catch (err) {
    next(new Error("Ошибка авторизации: неверный токен"));
  }
});

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.email} (Role: ${socket.user.role})`);

  socket.on('join chat', async ({ orderId }) => {
    const room = `order-${orderId}`;
    socket.join(room);
    socket.data.currentRoom = room;
    
    try {
      const history = await Message.find({ room }).sort({ createdAt: 1 }).limit(50);
      socket.emit('chat history', history);
      
      socket.to(room).emit('system message', { 
        text: `${socket.user.email} подключился к чату` 
      });
    } catch (err) {
      console.error('History error:', err.message);
    }
  });

  socket.on('chat message', async ({ orderId, text }) => {
    const room = `order-${orderId}`;
    try {
      const msg = await Message.create({
        room,
        userId: socket.user.id,
        userName: socket.user.email,
        role: socket.user.role,
        text
      });
      io.to(room).emit('chat message', msg);
    } catch (err) {
      console.error('Message save error:', err.message);
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.email}`);
    if (socket.data.currentRoom) {
      socket.to(socket.data.currentRoom).emit('system message', { 
        text: `${socket.user.email} покинул чат` 
      });
    }
  });
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});