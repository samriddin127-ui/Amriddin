export interface User {
  id: string;
  email: string;
  username: string;
  avatar: string | null;
  bio: string | null;
  isOnline?: boolean;
  lastSeen?: string;
  createdAt?: string;
}

export interface Message {
  id: string;
  content: string;
  type: 'text' | 'image' | 'file';
  isRead: boolean;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
  sender: {
    id: string;
    username: string;
    avatar: string | null;
  };
  chatId: string;
  replyTo?: {
    id: string;
    content: string;
    sender: { id: string; username: string };
  } | null;
}

export interface Chat {
  id: string;
  type: 'private' | 'group';
  name: string | null;
  avatar: string | null;
  isOnline?: boolean;
  lastSeen?: string;
  members: User[];
  lastMessage: {
    id: string;
    content: string;
    sender: { id: string; username: string };
    createdAt: string;
  } | null;
  updatedAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
