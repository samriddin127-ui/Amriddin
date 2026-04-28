import { create } from 'zustand';
import api from '../services/api';
import { getSocket } from '../services/socket';
import type { Chat, Message } from '../types';

interface ChatState {
  chats: Chat[];
  activeChat: Chat | null;
  messages: Message[];
  isLoading: boolean;
  typingUsers: Record<string, string[]>;
  fetchChats: () => Promise<void>;
  setActiveChat: (chat: Chat) => void;
  fetchMessages: (chatId: string) => Promise<void>;
  sendMessage: (content: string, type?: string) => void;
  createChat: (userId: string) => Promise<Chat>;
  addMessage: (message: Message) => void;
  updateMessageRead: (chatId: string) => void;
  setTyping: (chatId: string, userId: string, isTyping: boolean) => void;
  updateMessage: (message: Message) => void;
  removeMessage: (messageId: string) => void;
  updateUserOnline: (userId: string, isOnline: boolean) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chats: [],
  activeChat: null,
  messages: [],
  isLoading: false,
  typingUsers: {},

  fetchChats: async () => {
    try {
      const { data } = await api.get('/chats');
      set({ chats: data.chats });
    } catch (error) {
      console.error('Failed to fetch chats:', error);
    }
  },

  setActiveChat: (chat: Chat) => {
    const socket = getSocket();
    if (socket) {
      socket.emit('chat:join', chat.id);
      socket.emit('message:read', { chatId: chat.id });
    }
    set({ activeChat: chat, messages: [] });
    get().fetchMessages(chat.id);
  },

  fetchMessages: async (chatId: string) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/chats/${chatId}/messages`);
      set({ messages: data.messages, isLoading: false });
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      set({ isLoading: false });
    }
  },

  sendMessage: (content: string, type = 'text') => {
    const socket = getSocket();
    const { activeChat } = get();
    if (!socket || !activeChat) return;
    socket.emit('message:send', { chatId: activeChat.id, content, type });
  },

  createChat: async (userId: string) => {
    const { data } = await api.post('/chats', {
      type: 'private',
      memberIds: [userId],
    });
    await get().fetchChats();
    return data.chat;
  },

  addMessage: (message: Message) => {
    const { activeChat, chats } = get();

    if (activeChat && message.chatId === activeChat.id) {
      set((state) => ({ messages: [...state.messages, message] }));
    }

    const updatedChats = chats.map((chat) =>
      chat.id === message.chatId
        ? {
            ...chat,
            lastMessage: {
              id: message.id,
              content: message.content,
              sender: message.sender,
              createdAt: message.createdAt,
            },
            updatedAt: message.createdAt,
          }
        : chat
    );
    updatedChats.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    set({ chats: updatedChats });
  },

  updateMessageRead: (chatId: string) => {
    const { activeChat } = get();
    if (activeChat?.id === chatId) {
      set((state) => ({
        messages: state.messages.map((m) => ({ ...m, isRead: true })),
      }));
    }
  },

  setTyping: (chatId: string, userId: string, isTyping: boolean) => {
    set((state) => {
      const current = state.typingUsers[chatId] || [];
      const updated = isTyping
        ? [...new Set([...current, userId])]
        : current.filter((id) => id !== userId);
      return { typingUsers: { ...state.typingUsers, [chatId]: updated } };
    });
  },

  updateMessage: (message: Message) => {
    set((state) => ({
      messages: state.messages.map((m) => (m.id === message.id ? message : m)),
    }));
  },

  removeMessage: (messageId: string) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== messageId),
    }));
  },

  updateUserOnline: (userId: string, isOnline: boolean) => {
    set((state) => ({
      chats: state.chats.map((chat) => {
        if (chat.type === 'private') {
          const otherMember = chat.members.find((m) => m.id === userId);
          if (otherMember) {
            return { ...chat, isOnline };
          }
        }
        return chat;
      }),
    }));
  },
}));
