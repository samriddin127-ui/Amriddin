import { useEffect } from 'react';
import ChatList from '../components/chat/ChatList';
import ChatWindow from '../components/chat/ChatWindow';
import { useChatStore } from '../store/chatStore';
import { getSocket } from '../services/socket';
import type { Message } from '../types';

export default function ChatPage() {
  const { addMessage, updateMessageRead, setTyping, updateMessage, removeMessage, updateUserOnline } = useChatStore();

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.on('message:receive', (message: Message) => {
      addMessage(message);
    });

    socket.on('message:read', (data: { chatId: string }) => {
      updateMessageRead(data.chatId);
    });

    socket.on('user:typing', (data: { chatId: string; userId: string; isTyping: boolean }) => {
      setTyping(data.chatId, data.userId, data.isTyping);
    });

    socket.on('message:edited', (message: Message) => {
      updateMessage(message);
    });

    socket.on('message:deleted', (data: { messageId: string }) => {
      removeMessage(data.messageId);
    });

    socket.on('user:online', (data: { userId: string; isOnline: boolean }) => {
      updateUserOnline(data.userId, data.isOnline);
    });

    return () => {
      socket.off('message:receive');
      socket.off('message:read');
      socket.off('user:typing');
      socket.off('message:edited');
      socket.off('message:deleted');
      socket.off('user:online');
    };
  }, [addMessage, updateMessageRead, setTyping, updateMessage, removeMessage, updateUserOnline]);

  return (
    <div className="flex h-screen">
      <ChatList />
      <ChatWindow />
    </div>
  );
}
