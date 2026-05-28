const express = require('express');
const app = express();
app.use(express.json());

const PORT = process.env.PORT || 8000;

// Dynamic In-Memory States
let radioState = {
  status: 'online',
  nowPlaying: {
    title: 'Echoes of tomorrow',
    artist: 'Antigravity Synthwave',
    album: 'Zero Gravity Vol. 1',
    duration: 240,
    elapsed: 85,
    listeners: 42,
    art: 'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=400&auto=format&fit=crop'
  },
  playlists: [
    { id: 1, name: 'Synthwave Mornings', type: 'standard', is_enabled: true, weight: 3 },
    { id: 2, name: 'Heavy Rotations', type: 'standard', is_enabled: true, weight: 5 },
    { id: 3, name: 'Midnight Chillout', type: 'scheduled', is_enabled: false, weight: 2 }
  ],
  files: [
    { id: 'f1', filename: 'echoes_of_tomorrow.mp3', title: 'Echoes of tomorrow', artist: 'Antigravity Synthwave', duration: 240, size: 9600000 },
    { id: 'f2', filename: 'cyberpunk_ride.mp3', title: 'Cyberpunk Ride', artist: 'Neon Voyager', duration: 180, size: 7200000 }
  ]
};

let videoState = {
  isLive: true,
  viewerCount: 128,
  title: 'Building a Multi-Tenant Media SaaS Console LIVE!',
  description: 'Pair programming with Antigravity to build beautiful React and Node.js solutions.',
  streamKey: 'live_saas_tk_874139824_glowing_edge',
  chatMessages: [
    { id: 'm1', user: 'Coder42', message: 'This dashboard UI looks incredible! Wow.' },
    { id: 'm2', user: 'RadioFanatic', message: 'Is the audio stream using Icecast or HLS?' },
    { id: 'm3', user: 'TrollSpam', message: 'Buy cheap coins now at spamlink.com !!!' }
  ],
  bannedUsers: []
};

// ==========================================
// AZURACAST MOCK API
// ==========================================

// Now playing & Station Status
app.get('/api/station/:station_id/nowplaying', (req, res) => {
  if (radioState.status === 'offline') {
    return res.json({
      station: { name: 'Tenant Radio ' + req.params.station_id, status: 'offline' },
      now_playing: { song: { title: 'Station Stopped', artist: 'None' }, duration: 0, elapsed: 0 },
      listeners: { total: 0 }
    });
  }

  // Auto-advance elapsed time for realism
  radioState.nowPlaying.elapsed = (radioState.nowPlaying.elapsed + 5) % radioState.nowPlaying.duration;

  res.json({
    station: {
      name: 'Tenant Radio ' + req.params.station_id,
      status: radioState.status,
      mounts: [{ url: 'http://localhost:8000/radio/stream.mp3' }]
    },
    now_playing: {
      song: {
        title: radioState.nowPlaying.title,
        artist: radioState.nowPlaying.artist,
        album: radioState.nowPlaying.album,
        art: radioState.nowPlaying.art
      },
      duration: radioState.nowPlaying.duration,
      elapsed: radioState.nowPlaying.elapsed
    },
    listeners: {
      total: radioState.nowPlaying.listeners
    }
  });
});

// Control station (start/stop/restart)
app.post('/api/station/:station_id/control/:action', (req, res) => {
  const { action } = req.params;
  if (['stop', 'start', 'restart'].includes(action)) {
    radioState.status = action === 'stop' ? 'offline' : 'online';
    if (action === 'restart') {
      radioState.nowPlaying.elapsed = 0;
    }
    return res.json({ success: true, message: `Station ${action}ed successfully.` });
  }
  res.status(400).json({ error: 'Invalid action' });
});

// Playlists
app.get('/api/station/:station_id/playlists', (req, res) => {
  res.json(radioState.playlists);
});

app.post('/api/station/:station_id/playlists', (req, res) => {
  const { name, type, is_enabled, weight } = req.body;
  const newPlaylist = {
    id: radioState.playlists.length + 1,
    name: name || 'Untitled Playlist',
    type: type || 'standard',
    is_enabled: is_enabled !== undefined ? is_enabled : true,
    weight: weight || 3
  };
  radioState.playlists.push(newPlaylist);
  res.status(201).json(newPlaylist);
});

// Audio media uploads & list
app.get('/api/station/:station_id/files', (req, res) => {
  res.json(radioState.files);
});

app.post('/api/station/:station_id/files', (req, res) => {
  // Simulate multipart upload success
  const newFile = {
    id: 'f' + (radioState.files.length + 1),
    filename: req.headers['x-filename'] || 'uploaded_track.mp3',
    title: req.headers['x-title'] || 'Uploaded Track',
    artist: req.headers['x-artist'] || 'Unknown Artist',
    duration: 180,
    size: 5400000
  };
  radioState.files.push(newFile);
  res.status(201).json({ success: true, file: newFile });
});


// ==========================================
// OWNCAST MOCK API
// ==========================================

// Current status (includes metadata like title/description)
app.get('/api/status', (req, res) => {
  res.json({
    online: videoState.isLive,
    viewerCount: videoState.isLive ? videoState.viewerCount : 0,
    streamTitle: videoState.title,
    summary: videoState.description,
    hlsUrl: 'http://localhost:8000/video/stream.m3u8'
  });
});

// Retrieve stream key (Admin authorized)
app.get('/api/admin/config/video/streamkey', (req, res) => {
  res.json({ streamKey: videoState.streamKey });
});

// Regenerate stream key (Admin authorized)
app.post('/api/admin/config/video/streamkey/regenerate', (req, res) => {
  const randomStr = Math.random().toString(36).substring(7);
  videoState.streamKey = `live_saas_tk_${randomStr}_glowing_edge`;
  res.json({ success: true, streamKey: videoState.streamKey });
});

// Set stream title/description (Admin metadata config)
app.post('/api/admin/config/metadata', (req, res) => {
  const { title, summary } = req.body;
  if (title) videoState.title = title;
  if (summary) videoState.description = summary;
  res.json({ success: true, title: videoState.title, description: videoState.description });
});

// Fetch chat messages (Simulated WebSocket feed fallback or HTTP list)
app.get('/api/chat/messages', (req, res) => {
  res.json(videoState.chatMessages);
});

// Delete chat message (Admin authorized)
app.delete('/api/admin/chat/message/:id', (req, res) => {
  const { id } = req.params;
  videoState.chatMessages = videoState.chatMessages.filter(msg => msg.id !== id);
  res.json({ success: true, message: `Message ${id} deleted.` });
});

// Ban user (Admin authorized)
app.post('/api/admin/chat/user/ban', (req, res) => {
  const { username } = req.body;
  if (username && !videoState.bannedUsers.includes(username)) {
    videoState.bannedUsers.push(username);
    // Auto-delete all messages from banned user
    videoState.chatMessages = videoState.chatMessages.filter(msg => msg.user !== username);
    return res.json({ success: true, message: `User ${username} has been permanently banned.` });
  }
  res.status(400).json({ error: 'Username is required or already banned.' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Mock Streaming API running on port ${PORT}`);
});
