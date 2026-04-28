# ChatUz Messenger

Telegram-style real-time messenger built with React, Node.js, Socket.IO, and SQLite.

## Features

- User registration & login (JWT authentication)
- Real-time messaging (Socket.IO WebSocket)
- Private 1:1 chats
- User search
- Online/offline status
- Typing indicators
- Message read receipts
- Beautiful responsive UI (Tailwind CSS)

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS |
| Backend | Node.js + Express + TypeScript |
| Real-time | Socket.IO (WebSocket) |
| Database | SQLite + Prisma ORM |
| Auth | JWT + bcrypt |
| State | Zustand |

## Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/samriddin127-ui/chatuz-messenger.git
cd chatuz-messenger

# Install server dependencies
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init

# Install client dependencies
cd ../client
npm install
```

### Running

```bash
# Start the server (from /server directory)
npm run dev

# Start the client (from /client directory, in a new terminal)
npm run dev
```

The app will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Project Structure

```
messenger/
├── client/          # React frontend
│   ├── src/
│   │   ├── components/  # UI components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API & Socket services
│   │   ├── store/       # Zustand state management
│   │   └── types/       # TypeScript types
│   └── ...
├── server/          # Node.js backend
│   ├── src/
│   │   ├── controllers/ # Route handlers
│   │   ├── middleware/   # Auth middleware
│   │   ├── routes/       # API routes
│   │   ├── socket/       # WebSocket handlers
│   │   └── utils/        # Utilities
│   └── prisma/          # Database schema
└── README.md
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |
| GET | `/api/chats` | Get all chats |
| POST | `/api/chats` | Create new chat |
| GET | `/api/chats/:id/messages` | Get chat messages |
| GET | `/api/chats/search/users` | Search users |

## WebSocket Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `message:send` | Client -> Server | Send message |
| `message:receive` | Server -> Client | New message |
| `user:typing` | Bidirectional | Typing indicator |
| `user:online` | Server -> Client | Online status |
| `message:read` | Client -> Server | Mark as read |

## License

MIT
