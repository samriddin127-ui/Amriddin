import { useEffect, useState } from 'react';
import { Search, Plus, LogOut, MessageCircle } from 'lucide-react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import type { Chat, User } from '../../types';
import toast from 'react-hot-toast';

function formatTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return date.toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit' });
  } else if (days === 1) {
    return 'Кеча';
  } else if (days < 7) {
    return date.toLocaleDateString('uz', { weekday: 'short' });
  }
  return date.toLocaleDateString('uz', { day: '2-digit', month: '2-digit' });
}

function getInitials(name: string | null) {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
}

export default function ChatList() {
  const { chats, activeChat, setActiveChat, fetchChats, createChat } = useChatStore();
  const { user, logout } = useAuthStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    const timeout = setTimeout(async () => {
      setIsSearching(true);
      try {
        const { data } = await api.get(`/chats/search/users?q=${searchQuery}`);
        setSearchResults(data.users);
      } catch {
        console.error('Search failed');
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timeout);
  }, [searchQuery]);

  const handleSelectUser = async (selectedUser: User) => {
    try {
      const chat = await createChat(selectedUser.id);
      setActiveChat(chat as unknown as Chat);
      setShowSearch(false);
      setSearchQuery('');
    } catch {
      toast.error('Чат яратишда хатолик');
    }
  };

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
              {getInitials(user?.username || null)}
            </div>
            <div>
              <p className="font-semibold text-gray-800 text-sm">{user?.username}</p>
              <p className="text-xs text-green-500">Онлайн</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="p-2 hover:bg-gray-100 rounded-full transition"
              title="Янги чат"
            >
              <Plus className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 rounded-full transition"
              title="Чиқиш"
            >
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              if (!showSearch) setShowSearch(true);
            }}
            placeholder={showSearch ? 'Фойдаланувчини қидириш...' : 'Чатларда қидириш...'}
            className="w-full pl-9 pr-4 py-2 bg-gray-100 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      {/* Search Results */}
      {showSearch && searchResults.length > 0 && (
        <div className="border-b border-gray-200 max-h-48 overflow-y-auto">
          <p className="px-4 py-2 text-xs text-gray-500 font-medium">Фойдаланувчилар</p>
          {searchResults.map((u) => (
            <button
              key={u.id}
              onClick={() => handleSelectUser(u)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition"
            >
              <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                {getInitials(u.username)}
              </div>
              <div className="text-left">
                <p className="font-medium text-sm text-gray-800">{u.username}</p>
                <p className="text-xs text-gray-500">{u.isOnline ? 'Онлайн' : 'Оффлайн'}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {isSearching && (
        <div className="p-4 text-center text-sm text-gray-500">Қидирилмоқда...</div>
      )}

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <MessageCircle className="w-12 h-12 mb-2" />
            <p className="text-sm">Чатлар йўқ</p>
            <p className="text-xs mt-1">Янги чат бошлаш учун + тугмасини босинг</p>
          </div>
        ) : (
          chats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setActiveChat(chat)}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition ${
                activeChat?.id === chat.id ? 'bg-blue-50 border-r-2 border-blue-500' : ''
              }`}
            >
              <div className="relative">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                  {getInitials(chat.name)}
                </div>
                {chat.isOnline && (
                  <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white" />
                )}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <div className="flex justify-between items-center">
                  <p className="font-semibold text-sm text-gray-800 truncate">{chat.name || 'Чат'}</p>
                  {chat.lastMessage && (
                    <span className="text-xs text-gray-400 ml-2 shrink-0">
                      {formatTime(chat.lastMessage.createdAt)}
                    </span>
                  )}
                </div>
                {chat.lastMessage && (
                  <p className="text-xs text-gray-500 truncate mt-0.5">
                    {chat.lastMessage.sender.username}: {chat.lastMessage.content}
                  </p>
                )}
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
