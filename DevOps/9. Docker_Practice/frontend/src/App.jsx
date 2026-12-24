import { Room, RoomEvent, Track } from "livekit-client";
import { useEffect, useRef, useState } from "react";

function VideoTile({ track, label, isLocal }) {
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !track) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return (
    <div className="video-tile">
      {track ? (
        <video ref={videoRef} autoPlay playsInline muted={isLocal} />
      ) : (
        <span style={{ color: "#64748b" }}>Camera off</span>
      )}
      <div className="video-label">{label}</div>
    </div>
  );
}

function AudioTrack({ track }) {
  const audioRef = useRef(null);

  useEffect(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    track.attach(el);
    return () => {
      track.detach(el);
    };
  }, [track]);

  return <audio ref={audioRef} autoPlay />;
}

export default function App() {
  const [health, setHealth] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [source, setSource] = useState("");
  const [roomName, setRoomName] = useState("");
  const [userName, setUserName] = useState("Student-" + Math.floor(Math.random() * 90 + 10));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Active video call state
  const roomRef = useRef(null);
  const [activeRoom, setActiveRoom] = useState("");
  const [localVideo, setLocalVideo] = useState(null);
  const [remoteTracks, setRemoteTracks] = useState([]);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);

  async function fetchStatus() {
    try {
      const [hRes, rRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/rooms"),
      ]);
      if (!hRes.ok || !rRes.ok) throw new Error("API request failed");

      const hData = await hRes.json();
      const rData = await rRes.json();
      setHealth(hData);
      setRooms(rData.rooms || []);
      setSource(rData.source || "");
      setError("");
    } catch {
      setError("Cannot reach Backend via /api (check Caddy & Backend containers)");
    }
  }

  async function createRoom(e) {
    e.preventDefault();
    if (!roomName.trim()) return;
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: roomName.trim() }),
      });
      if (!res.ok) throw new Error("Failed to create room");
      setRoomName("");
      await fetchStatus();
    } catch (err) {
      setError(err.message);
    }
  }

  function syncRemoteTracks(room) {
    const list = [];
    room.remoteParticipants.forEach((participant) => {
      participant.trackPublications.forEach((pub) => {
        if (pub.isSubscribed && pub.track) {
          list.push({
            sid: pub.trackSid,
            kind: pub.track.kind,
            track: pub.track,
            participantName: participant.name || participant.identity,
            source: pub.source,
          });
        }
      });
    });
    setRemoteTracks(list);
  }

  function syncLocalVideo(room) {
    const camPub = room.localParticipant.getTrackPublication(Track.Source.Camera);
    const screenPub = room.localParticipant.getTrackPublication(Track.Source.ScreenShare);
    const activePub = screenPub?.track ? screenPub : camPub;
    setLocalVideo(activePub?.track || null);
  }

  async function joinRoom(targetRoom) {
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(targetRoom)}/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantName: userName.trim() || "Guest" }),
      });
      if (!res.ok) throw new Error("Failed to get room token");
      const { token } = await res.json();

      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const sfuWsUrl = `${wsProtocol}//${window.location.host}/sfu`;

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, () => syncRemoteTracks(room));
      room.on(RoomEvent.TrackUnsubscribed, () => syncRemoteTracks(room));
      room.on(RoomEvent.ParticipantDisconnected, () => syncRemoteTracks(room));
      room.on(RoomEvent.LocalTrackPublished, () => syncLocalVideo(room));
      room.on(RoomEvent.LocalTrackUnpublished, () => syncLocalVideo(room));
      room.on(RoomEvent.Disconnected, () => {
        setActiveRoom("");
        setLocalVideo(null);
        setRemoteTracks([]);
      });

      await room.connect(sfuWsUrl, token);
      setActiveRoom(targetRoom);

      // Enable camera & mic gracefully (in case testing 2 tabs on 1 laptop)
      try {
        await room.localParticipant.setCameraEnabled(true);
        setCamEnabled(true);
      } catch {
        setCamEnabled(false);
        setNotice("Camera busy or unavailable — joined as viewer/screen-share mode.");
      }

      try {
        await room.localParticipant.setMicrophoneEnabled(true);
        setMicEnabled(true);
      } catch {
        setMicEnabled(false);
      }

      syncLocalVideo(room);
      syncRemoteTracks(room);
    } catch (err) {
      setError(`Could not join SFU video call: ${err.message}`);
    }
  }

  async function leaveRoom() {
    if (roomRef.current) {
      await roomRef.current.disconnect();
      roomRef.current = null;
    }
    setActiveRoom("");
    setLocalVideo(null);
    setRemoteTracks([]);
    setScreenSharing(false);
    setNotice("");
  }

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    const next = !micEnabled;
    await room.localParticipant.setMicrophoneEnabled(next);
    setMicEnabled(next);
  }

  async function toggleCam() {
    const room = roomRef.current;
    if (!room) return;
    const next = !camEnabled;
    try {
      await room.localParticipant.setCameraEnabled(next);
      setCamEnabled(next);
      syncLocalVideo(room);
    } catch {
      setNotice("Camera is busy in another tab. Try 'Share Screen' instead!");
    }
  }

  async function toggleScreenShare() {
    const room = roomRef.current;
    if (!room) return;
    const next = !screenSharing;
    try {
      await room.localParticipant.setScreenShareEnabled(next);
      setScreenSharing(next);
      syncLocalVideo(room);
    } catch {
      setScreenSharing(false);
    }
  }

  useEffect(() => {
    fetchStatus();
    return () => {
      if (roomRef.current) roomRef.current.disconnect();
    };
  }, []);

  const remoteVideos = remoteTracks.filter((t) => t.kind === Track.Kind.Video);
  const remoteAudios = remoteTracks.filter((t) => t.kind === Track.Kind.Audio);

  return (
    <div className="container">
      <h1>6-Service Docker Ecosystem + Live Video Call</h1>
      <p className="subtitle">
        Caddy ➔ Frontend + Backend ➔ MongoDB + Redis + LiveKit SFU (WebRTC)
      </p>

      {error && <p className="bad" style={{ marginBottom: 16 }}>{error}</p>}
      {notice && <p style={{ color: "#fbbf24", marginBottom: 16 }}>{notice}</p>}

      <div className="grid">
        <div className="card">
          <div className="card-label">Backend API</div>
          <div className={`status ${health ? "ok" : "bad"}`}>
            {health ? `Connected (${health.host})` : "Disconnected"}
          </div>
        </div>
        <div className="card">
          <div className="card-label">MongoDB</div>
          <div className={`status ${health?.mongo === "connected" ? "ok" : "bad"}`}>
            {health?.mongo || "unknown"}
          </div>
        </div>
        <div className="card">
          <div className="card-label">Redis</div>
          <div className={`status ${health?.redis === "connected" ? "ok" : "bad"}`}>
            {health?.redis || "unknown"}
          </div>
        </div>
        <div className="card">
          <div className="card-label">SFU Media Server</div>
          <div className={`status ${health?.sfu === "connected" ? "ok" : "bad"}`}>
            {health?.sfu || "unknown"}
          </div>
        </div>
      </div>

      {activeRoom ? (
        <div className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <h2>Live Call: {activeRoom}</h2>
            <span className="badge">Connected via Caddy (/sfu) ➔ LiveKit SFU</span>
          </div>

          <div className="controls">
            <button className="secondary" onClick={toggleMic}>
              {micEnabled ? "Mute Mic" : "Unmute Mic"}
            </button>
            <button className="secondary" onClick={toggleCam}>
              {camEnabled ? "Turn Camera Off" : "Turn Camera On"}
            </button>
            <button onClick={toggleScreenShare}>
              {screenSharing ? "Stop Screen Share" : "Share Screen"}
            </button>
            <button className="danger" onClick={leaveRoom}>
              Leave Call
            </button>
          </div>

          <div className="video-grid">
            <VideoTile
              track={localVideo}
              label={`You (${userName})`}
              isLocal={true}
            />
            {remoteVideos.map((item) => (
              <VideoTile
                key={item.sid}
                track={item.track}
                label={`${item.participantName}${item.source === Track.Source.ScreenShare ? " (Screen)" : ""}`}
                isLocal={false}
              />
            ))}
          </div>

          {remoteAudios.map((item) => (
            <AudioTrack key={item.sid} track={item.track} />
          ))}
        </div>
      ) : (
        <>
          <div className="panel">
            <h2>Your Display Name & Create Room</h2>
            <div className="row">
              <input
                type="text"
                placeholder="Your Name (e.g. Sarang)"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
              />
            </div>
            <form onSubmit={createRoom}>
              <input
                type="text"
                placeholder="Enter room name (e.g. devops-batch)"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
              />
              <button type="submit">Create Room</button>
            </form>
          </div>

          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2>Rooms ({rooms.length})</h2>
              {source && <span className="badge">Served from: {source}</span>}
            </div>
            <ul className="room-list">
              {rooms.length === 0 ? (
                <li className="room-item" style={{ color: "#94a3b8" }}>
                  No rooms yet. Create one above and click Join Call in 2 tabs!
                </li>
              ) : (
                rooms.map((room) => (
                  <li key={room._id} className="room-item">
                    <span>{room.name}</span>
                    <button onClick={() => joinRoom(room.name)}>Join Video Call</button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
