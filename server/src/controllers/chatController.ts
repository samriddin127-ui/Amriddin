import { Response } from "express";
import prisma from "../utils/prisma";
import { AuthRequest } from "../middleware/auth";

export async function getChats(req: AuthRequest, res: Response): Promise<void> {
  try {
    const chats = await prisma.chat.findMany({
      where: { members: { some: { userId: req.userId } } },
      include: {
        members: {
          include: { user: { select: { id: true, username: true, avatar: true, isOnline: true, lastSeen: true } } },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: { sender: { select: { id: true, username: true } } },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    const formattedChats = chats.map((chat) => {
      const otherMembers = chat.members.filter((m) => m.userId !== req.userId);
      const lastMessage = chat.messages[0] || null;

      return {
        id: chat.id,
        type: chat.type,
        name: chat.type === "private" ? otherMembers[0]?.user.username : chat.name,
        avatar: chat.type === "private" ? otherMembers[0]?.user.avatar : chat.avatar,
        isOnline: chat.type === "private" ? otherMembers[0]?.user.isOnline : undefined,
        lastSeen: chat.type === "private" ? otherMembers[0]?.user.lastSeen : undefined,
        members: chat.members.map((m) => m.user),
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              sender: lastMessage.sender,
              createdAt: lastMessage.createdAt,
            }
          : null,
        updatedAt: chat.updatedAt,
      };
    });

    res.json({ chats: formattedChats });
  } catch (error) {
    console.error("GetChats error:", error);
    res.status(500).json({ error: "Сервер хатоси" });
  }
}

export async function createChat(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { type, name, memberIds } = req.body;

    if (!memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      res.status(400).json({ error: "Аъзолар рўйхати керак" });
      return;
    }

    if (type === "private") {
      const existingChat = await prisma.chat.findFirst({
        where: {
          type: "private",
          AND: [
            { members: { some: { userId: req.userId } } },
            { members: { some: { userId: memberIds[0] } } },
          ],
        },
      });

      if (existingChat) {
        res.json({ chat: existingChat });
        return;
      }
    }

    const allMembers = [req.userId!, ...memberIds];

    const chat = await prisma.chat.create({
      data: {
        type: type || "private",
        name: type === "group" ? name : null,
        members: {
          create: allMembers.map((userId, index) => ({
            userId,
            role: index === 0 ? "admin" : "member",
          })),
        },
      },
      include: {
        members: {
          include: { user: { select: { id: true, username: true, avatar: true, isOnline: true } } },
        },
      },
    });

    res.status(201).json({ chat });
  } catch (error) {
    console.error("CreateChat error:", error);
    res.status(500).json({ error: "Сервер хатоси" });
  }
}

export async function getChatMessages(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { chatId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const isMember = await prisma.chatMember.findUnique({
      where: { userId_chatId: { userId: req.userId!, chatId } },
    });

    if (!isMember) {
      res.status(403).json({ error: "Сиз бу чат аъзоси эмассиз" });
      return;
    }

    const messages = await prisma.message.findMany({
      where: { chatId },
      include: {
        sender: { select: { id: true, username: true, avatar: true } },
        replyTo: {
          include: { sender: { select: { id: true, username: true } } },
        },
      },
      orderBy: { createdAt: "asc" },
      skip,
      take: limit,
    });

    const total = await prisma.message.count({ where: { chatId } });

    res.json({ messages, total, page, limit });
  } catch (error) {
    console.error("GetChatMessages error:", error);
    res.status(500).json({ error: "Сервер хатоси" });
  }
}

export async function searchUsers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const query = req.query.q as string;

    if (!query || query.length < 2) {
      res.status(400).json({ error: "Камида 2 та белги керак" });
      return;
    }

    const users = await prisma.user.findMany({
      where: {
        AND: [
          { id: { not: req.userId } },
          {
            OR: [
              { username: { contains: query } },
              { email: { contains: query } },
            ],
          },
        ],
      },
      select: { id: true, username: true, avatar: true, isOnline: true, lastSeen: true },
      take: 20,
    });

    res.json({ users });
  } catch (error) {
    console.error("SearchUsers error:", error);
    res.status(500).json({ error: "Сервер хатоси" });
  }
}
