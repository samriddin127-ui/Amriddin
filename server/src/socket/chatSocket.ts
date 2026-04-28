import { Server, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import prisma from "../utils/prisma";

const JWT_SECRET = process.env.JWT_SECRET || "messenger-secret-key";

interface AuthSocket extends Socket {
  userId?: string;
}

const onlineUsers = new Map<string, string>(); // userId -> socketId

export function setupSocket(io: Server) {
  io.use((socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Авторизация талаб қилинади"));
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error("Яроқсиз токен"));
    }
  });

  io.on("connection", async (socket: AuthSocket) => {
    const userId = socket.userId!;
    onlineUsers.set(userId, socket.id);

    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true, lastSeen: new Date() },
    });

    io.emit("user:online", { userId, isOnline: true });
    console.log(`User connected: ${userId}`);

    // Join user's chat rooms
    const userChats = await prisma.chatMember.findMany({
      where: { userId },
      select: { chatId: true },
    });
    userChats.forEach((cm) => socket.join(cm.chatId));

    // Send message
    socket.on("message:send", async (data: { chatId: string; content: string; type?: string; replyToId?: string }) => {
      try {
        const message = await prisma.message.create({
          data: {
            content: data.content,
            type: data.type || "text",
            senderId: userId,
            chatId: data.chatId,
            replyToId: data.replyToId,
          },
          include: {
            sender: { select: { id: true, username: true, avatar: true } },
            replyTo: {
              include: { sender: { select: { id: true, username: true } } },
            },
          },
        });

        await prisma.chat.update({
          where: { id: data.chatId },
          data: { updatedAt: new Date() },
        });

        io.to(data.chatId).emit("message:receive", message);
      } catch (error) {
        console.error("Message send error:", error);
        socket.emit("error", { message: "Хабар юборишда хато" });
      }
    });

    // Typing indicator
    socket.on("user:typing", (data: { chatId: string; isTyping: boolean }) => {
      socket.to(data.chatId).emit("user:typing", {
        userId,
        chatId: data.chatId,
        isTyping: data.isTyping,
      });
    });

    // Mark messages as read
    socket.on("message:read", async (data: { chatId: string }) => {
      try {
        await prisma.message.updateMany({
          where: { chatId: data.chatId, senderId: { not: userId }, isRead: false },
          data: { isRead: true },
        });

        socket.to(data.chatId).emit("message:read", { chatId: data.chatId, readBy: userId });
      } catch (error) {
        console.error("Message read error:", error);
      }
    });

    // Edit message
    socket.on("message:edit", async (data: { messageId: string; content: string }) => {
      try {
        const message = await prisma.message.update({
          where: { id: data.messageId, senderId: userId },
          data: { content: data.content, isEdited: true },
          include: { sender: { select: { id: true, username: true, avatar: true } } },
        });

        io.to(message.chatId).emit("message:edited", message);
      } catch (error) {
        console.error("Message edit error:", error);
      }
    });

    // Delete message
    socket.on("message:delete", async (data: { messageId: string }) => {
      try {
        const message = await prisma.message.delete({
          where: { id: data.messageId, senderId: userId },
        });

        io.to(message.chatId).emit("message:deleted", { messageId: data.messageId, chatId: message.chatId });
      } catch (error) {
        console.error("Message delete error:", error);
      }
    });

    // Join chat room
    socket.on("chat:join", (chatId: string) => {
      socket.join(chatId);
    });

    // Disconnect
    socket.on("disconnect", async () => {
      onlineUsers.delete(userId);
      await prisma.user.update({
        where: { id: userId },
        data: { isOnline: false, lastSeen: new Date() },
      });
      io.emit("user:online", { userId, isOnline: false });
      console.log(`User disconnected: ${userId}`);
    });
  });
}
