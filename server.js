require("dotenv").config();

const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const { getSession } = require('./services/session');
const { processSubscriptionEmails } = require('./services/subscriptionEmails');
const { Order } = require('./models');

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const app = express();
const PORT = process.env.PORT || 3000;

const planRoutes = require("./routes/planRoutes");
const authRoutes = require("./routes/auth");
const deliveryRoutes = require("./routes/delivery");
const profileRoutes = require("./routes/profile");
const adminRoutes = require("./routes/admin");
const mongoPlanRoutes = require("./routes/mongoPlanRoutes");
const orderRoutes = require("./routes/orderRoutes");

app.use(helmet({
  strictTransportSecurity: false,
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
}));
if (process.env.CLIENT_ORIGIN) app.use(cors({ origin: process.env.CLIENT_ORIGIN }));
app.use("/api/plans", planRoutes);
app.use(express.json());

app.use("/api/mongo-plans", mongoPlanRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/delivery", deliveryRoutes);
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
  cors: { origin: process.env.CLIENT_ORIGIN, methods: ["GET", "POST"] }
});

const Message = require('./models/messageModel');

app.on('password-reset', userId => io.in(`session-user-${userId}`).disconnectSockets(true));

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Ошибка авторизации: нет токена"));
  try {
    socket.user = await getSession(token);
    if (!socket.user) return next(new Error("Сессия истекла"));
    next();
  } catch (err) {
    next(new Error("Ошибка авторизации: неверный токен"));
  }
});

io.on('connection', (socket) => {
  const sessionRoom = `session-user-${socket.user.id}`;
  socket.join(sessionRoom);
  if (socket.user.role === 'admin') socket.join('support-admins');
  console.log(`User connected: ${socket.user.email} (Role: ${socket.user.role})`);

  async function findChatOrder(orderId) {
    if (!Number.isInteger(orderId) || orderId < 1) return null;
    const where = { id: orderId };
    if (socket.user.role !== 'admin') where.userId = socket.user.id;
    return Order.findOne({ where });
  }

  socket.on('chat unread', async acknowledge => {
    if (typeof acknowledge !== 'function') return;
    try {
      const where = socket.user.role === 'admin' ? {} : { userId: socket.user.id };
      const orders = await Order.findAll({ where, attributes: ['id'], raw: true });
      const rooms = orders.map(order => `order-${order.id}`);
      const rows = rooms.length ? await Message.aggregate([
        { $match: { room: { $in: rooms }, role: { $ne: socket.user.role }, readBy: { $ne: socket.user.id } } },
        { $group: { _id: '$room', count: { $sum: 1 } } },
      ]) : [];
      acknowledge({ counts: Object.fromEntries(rows.map(row => [row._id.slice(6), row.count])) });
    } catch (error) {
      console.error('Unread chat count failed:', error.name);
      acknowledge({ error: 'Не удалось загрузить уведомления' });
    }
  });

  socket.on('chat read', async (payload, acknowledge) => {
    const { orderId, throughId } = payload ?? {};
    const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
    if (!Number.isInteger(orderId) || typeof throughId !== 'string' || !/^[a-f0-9]{24}$/i.test(throughId)) {
      return reply({ error: 'Сообщение не найдено' });
    }

    try {
      const room = `order-${orderId}`;
      if (socket.data.currentRoom !== room || !await findChatOrder(orderId) ||
          !await Message.exists({ _id: throughId, room })) return reply({ error: 'Чат недоступен' });

      const result = await Message.updateMany({
        room, _id: { $lte: throughId }, role: { $ne: socket.user.role }, readBy: { $ne: socket.user.id },
      }, { $addToSet: { readBy: socket.user.id } });
      if (result.modifiedCount) io.to(sessionRoom).emit('chat unread changed');
      reply({ ok: true });
    } catch (error) {
      console.error('Marking chat read failed:', error.name);
      reply({ error: 'Не удалось отметить сообщения прочитанными' });
    }
  });

  socket.on('join chat', async (payload, acknowledge) => {
    const { orderId } = payload ?? {};
    const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
    try {
      if (!await findChatOrder(orderId)) return reply({ error: 'Чат недоступен' });
      const room = `order-${orderId}`;
      if (socket.data.currentRoom) await socket.leave(socket.data.currentRoom);
      await socket.join(room);
      socket.data.currentRoom = room;
      const history = await Message.find({ room }).sort({ _id: -1 }).limit(50);
      socket.emit('chat history', history.reverse());
      reply({ ok: true });
      
      socket.to(room).emit('system message', { 
        text: `${socket.user.email} подключился к чату` 
      });
    } catch (err) {
      console.error('History error:', err.message);
      reply({ error: 'Не удалось открыть чат' });
    }
  });

  socket.on('chat message', async (payload, acknowledge) => {
    const { orderId, text } = payload ?? {};
    const reply = typeof acknowledge === 'function' ? acknowledge : () => {};
    const room = `order-${orderId}`;
    const content = typeof text === 'string' ? text.trim() : '';
    if (!content || content.length > 2000) return reply({ error: 'Введите до 2000 символов' });
    try {
      const order = await findChatOrder(orderId);
      if (socket.data.currentRoom !== room || !order) {
        return reply({ error: 'Чат недоступен' });
      }
      const msg = await Message.create({
        room,
        userId: socket.user.id,
        userName: socket.user.email,
        role: socket.user.role,
        text: content
      });
      // A new document has a readBy field even though queries normally exclude it.
      const message = msg.toObject();
      delete message.readBy;
      io.to(room).emit('chat message', message);
      const recipients = socket.user.role === 'admin' ? `session-user-${order.userId}` : 'support-admins';
      io.to(recipients).emit('chat unread changed');
      reply({ ok: true });
    } catch (err) {
      console.error('Message save error:', err.message);
      reply({ error: 'Не удалось отправить сообщение' });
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
  void processSubscriptionEmails();
  setInterval(processSubscriptionEmails, 5000).unref();
});