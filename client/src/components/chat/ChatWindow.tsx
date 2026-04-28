import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Phone, Video, MoreVertical } from 'lucide-react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { getSocket } from '../../services/socket';
import type { Message } from '../../types';

function formatMessageTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' });
}

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Бугун';
  if (date.toDateString() === yesterday.toDateString()) return 'Кеча';
  return date.toLocaleDateString('uz', { day: 'numeric', month: 'long', year: 'numeric' });
}

function getInitials(name: string | null) {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
}

function groupMessagesByDate(messages: Message[]) {
  const groups: { date: string; messages: Message[] }[] = [];
  let currentDate = '';

  for (const msg of messages) {
    const date = new Date(msg.createdAt).toDateString();
    if (date !== currentDate) {
      currentDate = date;
      groups.push({ date: msg.createdAt, messages: [msg] });
    } else {
      groups[groups.length - 1].messages.push(msg);
    }
  }
  return groups;
}

export default function ChatWindow() {
  const { activeChat, messages, sendMessage, typingUsers } = useChatStore();
  const { user } = useAuthStore();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeChat]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    sendMessage(newMessage.trim());
    setNewMessage('');
  };

  const handleTyping = () => {
    const socket = getSocket();
    if (!socket || !activeChat) return;

    socket.emit('user:typing', { chatId: activeChat.id, isTyping: true });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('user:typing', { chatId: activeChat.id, isTyping: false });
    }, 2000);
  };

  if (!activeChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="w-10 h-10 text-blue-500" />
          </div>
          <h2 className="text-xl font-semibold text-gray-700">ChatUz Messenger</h2>
          <p className="text-gray-500 mt-2">Суҳбатни бошлаш учун чатни танланг</p>
        </div>
      </div>
    );
  }

  const typingInChat = typingUsers[activeChat.id] || [];
  const messageGroups = groupMessagesByDate(messages);

  return (
    <div className="flex-1 flex flex-col h-screen bg-gray-50">
      {/* Chat Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button className="md:hidden p-1 hover:bg-gray-100 rounded-full">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
              {getInitials(activeChat.name)}
            </div>
            {activeChat.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
            )}
          </div>
          <div>
            <p className="font-semibold text-gray-800">{activeChat.name || 'Чат'}</p>
            <p className="text-xs text-gray-500">
              {typingInChat.length > 0
                ? 'ёзмоқда...'
                : activeChat.isOnline
                ? 'Онлайн'
                : activeChat.lastSeen
                ? `Охирги марта: ${new Date(activeChat.lastSeen).toLocaleString('uz')}`
                : 'Оффлайн'}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button className="p-2 hover:bg-gray-100 rounded-full transition">
            <Phone className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition">
            <Video className="w-5 h-5 text-gray-600" />
          </button>
          <button className="p-2 hover:bg-gray-100 rounded-full transition">
            <MoreVertical className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messageGroups.map((group, gi) => (
          <div key={gi}>
            <div className="flex justify-center my-4">
              <span className="bg-white text-gray-500 text-xs px-3 py-1 rounded-full shadow-sm">
                {formatDate(group.date)}
              </span>
            </div>
            {group.messages.map((msg) => {
              const isOwn = msg.sender.id === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex mb-2 ${isOwn ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] px-4 py-2 rounded-2xl ${
                      isOwn
                        ? 'bg-blue-500 text-white rounded-br-md'
                        : 'bg-white text-gray-800 shadow-sm rounded-bl-md'
                    }`}
                  >
                    {!isOwn && activeChat.type === 'group' && (
                      <p className="text-xs font-semibold text-blue-600 mb-1">{msg.sender.username}</p>
                    )}
                    {msg.replyTo && (
                      <div
                        className={`text-xs p-2 rounded-lg mb-1 border-l-2 ${
                          isOwn
                            ? 'bg-blue-400/30 border-white/50'
                            : 'bg-gray-100 border-blue-500'
                        }`}
                      >
                        <p className="font-semibold">{msg.replyTo.sender.username}</p>
                        <p className="truncate">{msg.replyTo.content}</p>
                      </div>
                    )}
                    <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : ''}`}>
                      <span className={`text-[10px] ${isOwn ? 'text-blue-100' : 'text-gray-400'}`}>
                        {formatMessageTime(msg.createdAt)}
                      </span>
                      {msg.isEdited && (
                        <span className={`text-[10px] ${isOwn ? 'text-blue-100' : 'text-gray-400'}`}>
                          (таҳрирланган)
                        </span>
                      )}
                      {isOwn && (
                        <span className={`text-[10px] ${msg.isRead ? 'text-blue-100' : 'text-blue-200'}`}>
                          {msg.isRead ? '✓✓' : '✓'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Typing indicator */}
      {typingInChat.length > 0 && (
        <div className="px-4 pb-1">
          <p className="text-xs text-gray-500 italic">ёзмоқда...</p>
        </div>
      )}

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={handleSend} className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            placeholder="Хабар ёзинг..."
            className="flex-1 px-4 py-3 bg-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="p-3 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition disabled:opacity-50 disabled:hover:bg-blue-500"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
