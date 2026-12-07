# LiveKit Local Setup & Integration Guide (Beginner-Friendly)

A step-by-step guide to running **LiveKit (Open Source)** locally with **Docker Compose**, generating access tokens with **Node.js + Express**, and building a simple **Host & Student** video call app in **React**.

---

## 1. What is LiveKit and Why Do We Use It?

When you build a video call app with plain WebRTC, every browser has to connect directly to every other browser. That works for 2 people, but breaks down quickly when a Host talks to many Students.

**LiveKit** is an open-source **WebRTC media server (SFU — Selective Forwarding Unit)**. Instead of everyone connecting to everyone else:
1. Each user sends their audio/video **once** to the LiveKit server.
2. LiveKit forwards those streams to everyone else in the same room.

**Why we use it:**
- Handles rooms, participants, cameras, microphones, and reconnects out of the box.
- Works great for 1-to-many classrooms (Host + Students) and group calls.
- Free and open source — you can run it right on your laptop using Docker.

---

## 2. Prerequisites

Make sure you have these installed before starting:
1. **Docker Desktop** (includes `docker` and `docker compose`) — make sure Docker Desktop is open and running.
2. **Node.js** (v18 or newer, includes `npm`).

You can check both in your terminal:

```bash
docker --version
node -v
npm -v
```

---

## 3. Project Folder Structure

Create a main folder called `UsingLiveKit` with this layout:

```text
UsingLiveKit/
├── docker-compose.yml       # Runs the local LiveKit server
├── backend/
│   ├── package.json         # Backend dependencies
│   └── server.js            # Express backend server (port 5000)
└── frontend/
    ├── package.json         # React + LiveKit SDK dependencies
    ├── index.html           # HTML entry page
    ├── vite.config.js       # Vite bundler config
    └── src/
        ├── main.jsx         # React entry point
        └── App.jsx          # Join form + Host/Student video room
```

---

## 4. Step 1: Set Up LiveKit Server with Docker Compose

Create `docker-compose.yml` inside `UsingLiveKit/`:

```yaml
services:
  livekit:
    image: livekit/livekit-server:latest
    command: --dev --bind 0.0.0.0
    ports:
      - "7880:7880"       # WebSocket & HTTP API
      - "7881:7881"       # WebRTC over TCP
      - "7882:7882/udp"   # WebRTC over UDP
    environment:
      LIVEKIT_KEYS: "devkey: secret"
    restart: unless-stopped
```

### What each line means:
- `image: livekit/livekit-server:latest` — Downloads and runs the official open-source LiveKit server.
- `command: --dev --bind 0.0.0.0` — Runs LiveKit in **local development mode** (no SSL/HTTPS needed on `localhost`).
- `ports`:
  - `7880` — Used by your React app to connect via WebSocket (`ws://localhost:7880`).
  - `7881` & `7882/udp` — Used to send/receive audio and video packets.
- `LIVEKIT_KEYS: "devkey: secret"` — Sets your **API Key** (`devkey`) and **API Secret** (`secret`). Your backend will use these exact same values to sign tokens.

### Start LiveKit:
Open a terminal inside `UsingLiveKit/` and run:

```bash
docker compose up -d
```

- `up` starts the container.
- `-d` (detached) runs it in the background so you can keep using your terminal.

Check that it is running:

```bash
docker compose ps
```

---

## 5. Step 2: Create the Node.js + Express Backend (Port 5000)

Why do we need a backend?  
Your React app should **never** hold your `API Secret`. Instead, React asks your Express backend for a **temporary JWT Access Token**, and LiveKit checks that token before letting the user into a room.

### 5.1 Install backend packages

Go into the `backend` folder and install the dependencies:

```bash
cd backend
npm install express cors livekit-server-sdk
```

- `express` — Creates the HTTP server on port `5000`.
- `cors` — Allows your React app (`localhost:5173`) to call your backend (`localhost:5000`).
- `livekit-server-sdk` — Official LiveKit library to generate signed access tokens.

### 5.2 `backend/package.json`

```json
{
  "name": "livekit-backend",
  "version": "1.0.0",
  "description": "Simple Express backend to generate LiveKit access tokens",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "express": "^4.21.2",
    "livekit-server-sdk": "^2.9.1"
  }
}
```

### 5.3 `backend/server.js`

```javascript
const express = require('express');
const cors = require('cors');
const { AccessToken } = require('livekit-server-sdk');

const app = express();
const PORT = 5000;

// Must match the key and secret in docker-compose.yml
const LIVEKIT_API_KEY = 'devkey';
const LIVEKIT_API_SECRET = 'secret';

app.use(cors());
app.use(express.json());

// Health check route
app.get('/', (req, res) => {
  res.json({ status: 'LiveKit token server is running!' });
});

// Generate a LiveKit access token for a Host or Student
app.post('/get-token', async (req, res) => {
  try {
    const { roomName, participantName, role } = req.body;

    if (!roomName || !participantName) {
      return res.status(400).json({
        error: 'roomName and participantName are required',
      });
    }

    const userRole = role === 'host' ? 'host' : 'student';

    // Create a new token for this user
    const token = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, {
      identity: participantName,
      name: `${participantName} (${userRole})`,
      metadata: JSON.stringify({ role: userRole }),
    });

    // Give permission to join the room and publish/subscribe audio & video
    token.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
      roomAdmin: userRole === 'host',
    });

    const jwt = await token.toJwt();
    res.json({ token: jwt });
  } catch (error) {
    console.error('Error creating token:', error);
    res.status(500).json({ error: 'Failed to generate token' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
```

### Start the backend:

```bash
npm start
```

You should see: `Backend running at http://localhost:5000`. Keep this terminal open.

---

## 6. Step 3: Create the React Frontend (Host & Student)

Now let's build a simple React app where a user enters their **Name**, **Room Name**, and chooses **Host** or **Student**.

### 6.1 Install frontend packages

Open a **new terminal** inside `UsingLiveKit/frontend` and run:

```bash
cd frontend
npm install react react-dom @livekit/components-react @livekit/components-styles livekit-client
npm install -D vite @vitejs/plugin-react
```

- `livekit-client` — Core LiveKit WebRTC client.
- `@livekit/components-react` — Ready-made React components like `<LiveKitRoom>` and `<VideoConference>`.
- `@livekit/components-styles` — Default styles for the video grid and mic/camera buttons.
- `vite` — Fast local development server for React.

### 6.2 `frontend/package.json`

```json
{
  "name": "livekit-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "@livekit/components-react": "^2.9.2",
    "@livekit/components-styles": "^1.1.4",
    "livekit-client": "^2.9.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.3.4",
    "vite": "^6.0.5"
  }
}
```

### 6.3 `frontend/index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>LiveKit Classroom (Host & Student)</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

### 6.4 `frontend/vite.config.js`

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```

### 6.5 `frontend/src/main.jsx`

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### 6.6 `frontend/src/App.jsx`

```jsx
import { useState } from 'react';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';

// Local LiveKit server WebSocket URL and Express backend URL
const LIVEKIT_URL = 'ws://localhost:7880';
const BACKEND_URL = 'http://localhost:5000';

export default function App() {
  const [name, setName] = useState('');
  const [roomName, setRoomName] = useState('class-1');
  const [role, setRole] = useState('student');
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Ask our Express backend for a LiveKit access token
  async function handleJoin(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${BACKEND_URL}/get-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomName: roomName.trim(),
          participantName: name.trim(),
          role,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not get token');
      }

      setToken(data.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // If we have a token, connect to the LiveKit room
  if (token) {
    return (
      <div style={{ height: '100vh', width: '100vw' }}>
        <LiveKitRoom
          serverUrl={LIVEKIT_URL}
          token={token}
          connect={true}
          video={true}
          audio={true}
          data-lk-theme="default"
          style={{ height: '100%' }}
          onDisconnected={() => setToken('')}
        >
          <VideoConference />
        </LiveKitRoom>
      </div>
    );
  }

  // Otherwise, show a simple join form
  return (
    <div style={styles.container}>
      <form onSubmit={handleJoin} style={styles.card}>
        <h2 style={{ marginTop: 0 }}>Join LiveKit Room</h2>

        <label style={styles.label}>Your Name</label>
        <input
          type="text"
          placeholder="e.g. Rahul"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={styles.input}
        />

        <label style={styles.label}>Room Name</label>
        <input
          type="text"
          placeholder="e.g. class-1"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          required
          style={styles.input}
        />

        <label style={styles.label}>Join As</label>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          style={styles.input}
        >
          <option value="host">Host (Teacher)</option>
          <option value="student">Student</option>
        </select>

        {error && <p style={{ color: 'red', margin: '8px 0' }}>{error}</p>}

        <button type="submit" disabled={loading} style={styles.button}>
          {loading ? 'Joining...' : 'Join Room'}
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    fontFamily: 'sans-serif',
  },
  card: {
    backgroundColor: '#1f2937',
    color: '#f9fafb',
    padding: '24px',
    borderRadius: '10px',
    width: '320px',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  label: {
    fontSize: '14px',
    color: '#d1d5db',
  },
  input: {
    padding: '10px',
    borderRadius: '6px',
    border: '1px solid #374151',
    backgroundColor: '#111827',
    color: '#f9fafb',
    fontSize: '14px',
  },
  button: {
    marginTop: '8px',
    padding: '12px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: 'pointer',
  },
};
```

### Start the frontend:

```bash
npm run dev
```

Vite will start on `http://localhost:5173`.

---

## 7. Step 4: Test Host & Student Communication

Make sure all 3 services are running:
1. **LiveKit Server** (`docker compose up -d` -> port `7880`)
2. **Express Backend** (`npm start` in `backend/` -> port `5000`)
3. **React Frontend** (`npm run dev` in `frontend/` -> port `5173`)

Now test in your browser:
1. Open **Tab 1** at `http://localhost:5173`.
   - Name: `Teacher`
   - Room Name: `class-1`
   - Join As: `Host (Teacher)`
   - Click **Join Room** and allow Camera & Microphone permissions.
2. Open **Tab 2** at `http://localhost:5173`.
   - Name: `Student1` (use a different name from Tab 1!)
   - Room Name: `class-1` (must match Tab 1!)
   - Join As: `Student`
   - Click **Join Room** and allow Camera & Microphone permissions.
3. **Verify:**
   - Both tabs show two video tiles: `Teacher (host)` and `Student1 (student)`.
   - Mute one tab to avoid echo, and verify you can **see and hear** each other!

---

## 8. Common Beginner Troubleshooting

- **Can't connect to `ws://localhost:7880`:** Make sure Docker Desktop is running and `docker compose ps` shows the `livekit` container as `Up`.
- **Failed to fetch token:** Make sure `node server.js` is running on port `5000`.
- **Same user kicks out the other tab:** Each tab must use a **different Name** (`identity` in LiveKit must be unique per participant).
- **No camera/mic:** Check your browser's address bar for the camera/mic permission icon and click **Allow**.

---

## 9. Stopping Everything

When you are done:
- Press `Ctrl + C` in the frontend and backend terminals.
- Stop LiveKit with:

```bash
docker compose down
```
