import { Router } from "express";
import { getChats, createChat, getChatMessages, searchUsers } from "../controllers/chatController";
import { authMiddleware } from "../middleware/auth";

const router = Router();

router.get("/", authMiddleware, getChats);
router.post("/", authMiddleware, createChat);
router.get("/search/users", authMiddleware, searchUsers);
router.get("/:chatId/messages", authMiddleware, getChatMessages);

export default router;
