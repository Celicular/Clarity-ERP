try {
  const dotenv = require("dotenv");
  dotenv.config({ path: ".env.local" });
  dotenv.config();
} catch {}

const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");
const { Pool, Client } = require("pg");
const { createSecretKey } = require("crypto");

const PORT = Number(process.env.WS_PORT || 3001);
const SECRET = process.env.JWT_SECRET;

if (!SECRET) {
  console.error("WS: JWT_SECRET not set");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const query = (text, params) => pool.query(text, params);

query("UPDATE call_sessions SET status='ended', ended_at=NOW() WHERE status IN ('ringing','active')").catch(() => {});
query("UPDATE call_participants SET left_at=NOW() WHERE left_at IS NULL").catch(() => {});

let pgListener = null;

function connectPgListener() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  pgListener = client;

  client
    .connect()
    .then(() => {
      client.query("LISTEN erp_sync");
      console.log("[WS] Listening for Postgres notifications on 'erp_sync'");
    })
    .catch((err) => {
      console.error("[WS] Failed to connect pgClient for LISTEN, retrying in 3s", err.message);
      setTimeout(connectPgListener, 3000);
    });

  client.on("notification", (msg) => {
    if (msg.channel === "erp_sync") {
      try {
        const payload = JSON.parse(msg.payload);
        broadcastGlobalSync(payload);
      } catch (e) {
        console.error("[WS] Invalid erp_sync payload", e);
      }
    }
  });

  client.on("error", (err) => {
    console.error("[WS] pgListener error:", err.message);
  });

  client.on("end", () => {
    console.warn("[WS] pgListener disconnected, reconnecting in 3s...");
    setTimeout(connectPgListener, 3000);
  });
}

connectPgListener();

function broadcastGlobalSync(payload) {
  const globClients = rooms.get("global");
  if (!globClients) return;
  const out = JSON.stringify({ type: "erp_sync", ...payload });
  for (const ws of globClients) {
    if (ws.readyState === WebSocket.OPEN) {
      const u = ws._user;
      if (!u) continue;

      let canSee = false;
      if (!payload.target_users && !payload.target_roles) {
        canSee = true;
      } else {
        if (payload.target_users && payload.target_users.includes(u.id)) canSee = true;
        if (payload.target_roles && payload.target_roles.length > 0) {
          if (payload.target_roles.includes(u.role)) canSee = true;
          if (payload.target_roles.includes(u.department)) canSee = true;
          if (payload.target_roles.includes(u.sub_role_dept)) canSee = true;
        }
      }

      if (canSee) ws.send(out);
    }
  }
}

const jwtKey = createSecretKey(Buffer.from(SECRET, "utf8"));

const rooms = new Map();
const presence = new Map();
const callPresence = new Map();
const callRooms = new Map();

function addSocketToMap(map, userId, ws) {
  if (!map.has(userId)) map.set(userId, new Set());
  map.get(userId).add(ws);
}

function removeSocketFromMap(map, userId, ws) {
  const set = map.get(userId);
  if (!set) return;
  set.delete(ws);
  if (set.size === 0) map.delete(userId);
}

function getSockets(map, userId) {
  return map.get(userId);
}

let _jwtVerify = null;

async function verifyToken(token) {
  try {
    if (!_jwtVerify) {
      ({ jwtVerify: _jwtVerify } = await import("jose"));
    }
    const { payload } = await _jwtVerify(token, jwtKey, { algorithms: ["HS256"] });
    return payload;
  } catch {
    return null;
  }
}

function broadcast(roomId, data, except = null) {
  const clients = rooms.get(roomId);
  if (!clients) return;
  const payload = JSON.stringify(data);
  for (const ws of clients) {
    if (ws !== except && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function broadcastCall(callId, data, except = null) {
  const clients = callRooms.get(callId);
  if (!clients) return;
  const payload = JSON.stringify(data);
  for (const ws of clients) {
    if (ws !== except && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

async function fetchHistory(roomId, limit = 60) {
  const { rows } = await query(
    `SELECT m.*,
            u.name AS sender_name,
            rm.content AS reply_to_content,
            ru.name AS reply_to_sender,
            (
              SELECT COALESCE(json_agg(
                json_build_object('id', crr.user_id, 'name', uu.name, 'read_at', crr.last_read_at)
              ), '[]'::json)
              FROM chat_room_reads crr
              JOIN users uu ON uu.id = crr.user_id
              WHERE crr.room_id = m.room_id
                AND crr.user_id != m.sender_id
                AND crr.last_read_at >= (m.created_at - interval '1 second')
            ) AS read_by,
            (
              SELECT COUNT(*)::int
              FROM chat_room_members
              WHERE room_id = m.room_id
            ) AS total_members
     FROM chat_messages m
     JOIN users u ON u.id = m.sender_id
     LEFT JOIN chat_messages rm ON rm.id = m.reply_to_id
     LEFT JOIN users ru ON ru.id = rm.sender_id
     WHERE m.room_id = $1
     ORDER BY m.created_at DESC
     LIMIT $2`,
    [roomId, limit]
  );
  return rows.reverse();
}

async function handleMessage(ws, user, data) {
  const {
    roomId,
    content,
    msg_type = "text",
    file_url,
    file_name,
    reply_to_id,
  } = data;
  if (!roomId) return;

  const { rows: [member] } = await query(
    "SELECT 1 FROM chat_room_members WHERE room_id=$1 AND user_id=$2",
    [roomId, user.id]
  );
  if (!member) {
    return ws.send(JSON.stringify({ type: "error", message: "Not a member of this room" }));
  }

  let replyId = null;
  let replyContent = null;
  let replySender = null;
  if (reply_to_id) {
    const { rows: [rm] } = await query(
      `SELECT cm.content, cm.file_name, u.name AS sender_name
       FROM chat_messages cm JOIN users u ON u.id = cm.sender_id
       WHERE cm.id = $1 AND cm.room_id = $2`,
      [reply_to_id, roomId]
    );
    if (rm) {
      replyId = reply_to_id;
      replyContent = rm.content || rm.file_name;
      replySender = rm.sender_name;
    }
  }

  const { rows: [msg] } = await query(
    `INSERT INTO chat_messages (room_id, sender_id, content, msg_type, file_url, file_name, reply_to_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [roomId, user.id, content || null, msg_type, file_url || null, file_name || null, replyId]
  );

  const outgoing = {
    type: "message",
    id: msg.id,
    room_id: roomId,
    sender_id: user.id,
    sender_name: user.name,
    content: msg.content,
    msg_type: msg.msg_type,
    file_url: msg.file_url,
    file_name: msg.file_name,
    reply_to_id: replyId,
    reply_to_content: replyContent,
    reply_to_sender: replySender,
    read_by: [],
    total_members: (
      await query("SELECT COUNT(*)::int FROM chat_room_members WHERE room_id=$1", [roomId])
    ).rows[0].count,
    created_at: msg.created_at,
  };

  broadcast(roomId, outgoing);

  const { rows: allMembers } = await query(
    "SELECT user_id FROM chat_room_members WHERE room_id=$1",
    [roomId]
  );
  const memberIds = new Set(allMembers.map((m) => m.user_id));

  const globClients = rooms.get("global");
  if (globClients) {
    for (const globWs of globClients) {
      if (globWs.readyState === WebSocket.OPEN && memberIds.has(globWs._user.id)) {
        globWs.send(JSON.stringify({ type: "global_message", room_id: roomId }));
      }
    }
  }
}

async function handleStartCall(ws, user, data) {
  const { roomId } = data;
  const { rows: [member] } = await query(
    "SELECT 1 FROM chat_room_members WHERE room_id=$1 AND user_id=$2",
    [roomId, user.id]
  );
  if (!member) return;

  const { rows: existing } = await query(
    "SELECT id FROM call_sessions WHERE room_id=$1 AND status IN ('ringing','active') LIMIT 1",
    [roomId]
  );
  if (existing.length > 0 && callRooms.has(existing[0].id)) {
    return handleAcceptCall(ws, user, { callId: existing[0].id });
  }
  if (existing.length > 0) {
    await query("UPDATE call_sessions SET status='ended', ended_at=NOW() WHERE id=$1", [existing[0].id]);
  }

  const { rows: [sess] } = await query(
    "INSERT INTO call_sessions (room_id, initiator_id, status) VALUES ($1,$2,'active') RETURNING id",
    [roomId, user.id]
  );
  const callId = sess.id;

  callRooms.set(callId, new Set([ws]));
  ws._callId = callId;

  await query(
    "INSERT INTO call_participants (call_id, user_id) VALUES ($1,$2) ON CONFLICT (call_id,user_id) DO UPDATE SET left_at = NULL",
    [callId, user.id]
  );

  const { rows: [startMsg] } = await query(
    `INSERT INTO chat_messages (room_id, sender_id, content, msg_type)
     VALUES ($1, $2, $3, 'system') RETURNING *`,
    [roomId, user.id, `${user.name} started a voice call`]
  );
  broadcast(roomId, {
    type: "message",
    id: startMsg.id,
    room_id: roomId,
    sender_id: user.id,
    sender_name: user.name,
    content: startMsg.content,
    msg_type: "system",
    created_at: startMsg.created_at,
  });

  ws.send(JSON.stringify({ type: "call-joined", callId, roomId, participants: [], isInitiator: true }));
}

async function handleAcceptCall(ws, user, data) {
  const { callId } = data;
  const { rows: [sess] } = await query(
    "SELECT * FROM call_sessions WHERE id=$1 AND status IN ('ringing','active')",
    [callId]
  );
  if (!sess) {
    return ws.send(JSON.stringify({ type: "call-error", message: "Call not found or ended" }));
  }

  if (!callRooms.has(callId)) callRooms.set(callId, new Set());
  callRooms.get(callId).add(ws);
  ws._callId = callId;

  if (sess.status === "ringing") {
    await query("UPDATE call_sessions SET status='active' WHERE id=$1", [callId]);
  }
  await query(
    "INSERT INTO call_participants (call_id, user_id) VALUES ($1,$2) ON CONFLICT (call_id,user_id) DO UPDATE SET left_at = NULL",
    [callId, user.id]
  );

  const { rows: currentParticipants } = await query(
    `SELECT cp.user_id AS "userId", u.name AS "userName"
     FROM call_participants cp
     JOIN users u ON u.id = cp.user_id
     WHERE cp.call_id = $1 AND cp.left_at IS NULL AND cp.user_id <> $2`,
    [callId, user.id]
  );

  ws.send(JSON.stringify({ type: "call-joined", callId, participants: currentParticipants }));
  broadcastCall(
    callId,
    { type: "call-participant-joined", callId, userId: user.id, userName: user.name },
    ws
  );
}

async function handleLeaveCall(ws, user, data) {
  await _removeFromCall(ws, user, data.callId);
}

async function handleEndCall(ws, user, data) {
  const { callId } = data;
  const { rows: [sess] } = await query("SELECT initiator_id, room_id FROM call_sessions WHERE id=$1", [callId]);
  if (!sess) return;
  if (sess.initiator_id !== user.id && user.role !== "ADMIN") return;

  await query("UPDATE call_sessions SET status='ended', ended_at=NOW() WHERE id=$1", [callId]);
  await query("UPDATE call_participants SET left_at=NOW() WHERE call_id=$1 AND left_at IS NULL", [callId]);
  broadcastCall(callId, { type: "call-ended", callId });

  const { rows: [endMsg] } = await query(
    `INSERT INTO chat_messages (room_id, sender_id, content, msg_type)
     VALUES ($1, $2, $3, 'system') RETURNING *`,
    [sess.room_id, user.id, "Voice call ended"]
  );
  broadcast(sess.room_id, {
    type: "message",
    id: endMsg.id,
    room_id: sess.room_id,
    sender_id: user.id,
    sender_name: user.name,
    content: endMsg.content,
    msg_type: "system",
    created_at: endMsg.created_at,
  });

  const callClients = callRooms.get(callId);
  if (callClients) {
    for (const c of callClients) c._callId = null;
    callRooms.delete(callId);
  }
}

async function _removeFromCall(ws, user, callId) {
  if (!callId) return;
  const callClients = callRooms.get(callId);
  if (callClients) {
    callClients.delete(ws);
    if (callClients.size === 0) {
      await query(
        "UPDATE call_sessions SET status='ended', ended_at=NOW() WHERE id=$1 AND status != 'ended'",
        [callId]
      );
      callRooms.delete(callId);
    }
  }
  await query(
    "UPDATE call_participants SET left_at=NOW() WHERE call_id=$1 AND user_id=$2 AND left_at IS NULL",
    [callId, user.id]
  ).catch(() => {});

  broadcastCall(callId, {
    type: "call-participant-left",
    callId,
    userId: user.id,
    userName: user.name,
  });
  ws._callId = null;
}

function handleRelay(user, data) {
  const { targetUserId } = data;
  if (!targetUserId) return;
  const targets = getSockets(callPresence, targetUserId) || getSockets(presence, targetUserId);
  if (!targets) return;
  const payload = JSON.stringify({ ...data, fromUserId: user.id, fromUserName: user.name });
  for (const target of targets) {
    if (target.readyState === WebSocket.OPEN) {
      target.send(payload);
    }
  }
}

const server = http.createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "clarity-crm-socket" }));
    return;
  }
  res.writeHead(426, { "Content-Type": "text/plain" });
  res.end("WebSocket endpoint");
});

const wss = new WebSocketServer({ server });
server.listen(PORT, "0.0.0.0", () => {
  console.log(`[WS] Chat+Call server listening on ws://0.0.0.0:${PORT}`);
});

wss.on("connection", async (ws, req) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const token = url.searchParams.get("token");
  const roomId = url.searchParams.get("room");

  if (!token) return ws.close(4001, "No token");
  const user = await verifyToken(token);
  if (!user) return ws.close(4003, "Invalid token");

  if (roomId === "global") {
    if (!rooms.has("global")) rooms.set("global", new Set());
    rooms.get("global").add(ws);
    ws._user = user;
    ws._roomId = "global";

    addSocketToMap(presence, user.id, ws);
    addSocketToMap(callPresence, user.id, ws);

    ws.on("message", async (raw) => {
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return;
      }

      switch (data.type) {
        case "start-call":
          await handleStartCall(ws, user, data);
          break;
        case "accept-call":
        case "join-call":
          await handleAcceptCall(ws, user, data);
          break;
        case "leave-call":
          await handleLeaveCall(ws, user, data);
          break;
        case "end-call":
          await handleEndCall(ws, user, data);
          break;
        case "offer":
        case "answer":
        case "ice-candidate":
          handleRelay(user, data);
          break;
      }
    });

    ws.on("close", async () => {
      const globClients = rooms.get("global");
      if (globClients) {
        globClients.delete(ws);
        if (globClients.size === 0) rooms.delete("global");
      }
      removeSocketFromMap(presence, user.id, ws);
      removeSocketFromMap(callPresence, user.id, ws);
      if (ws._callId) {
        await _removeFromCall(ws, user, ws._callId).catch(() => {});
      }
    });

    return;
  }

  const { rows: [room] } = await query(
    "SELECT * FROM chat_rooms WHERE id=$1 AND status='active'",
    [roomId]
  );
  if (!room) return ws.close(4004, "Room not found or inactive");

  const { rows: [member] } = await query(
    "SELECT * FROM chat_room_members WHERE room_id=$1 AND user_id=$2",
    [roomId, user.id]
  );
  if (!member) return ws.close(4005, "Not a member");

  if (!rooms.has(roomId)) rooms.set(roomId, new Set());
  rooms.get(roomId).add(ws);
  ws._user = user;
  ws._roomId = roomId;
  ws._callId = null;

  addSocketToMap(presence, user.id, ws);

  const history = await fetchHistory(roomId);
  ws.send(JSON.stringify({ type: "history", messages: history }));

  broadcast(roomId, { type: "join", user_id: user.id, user_name: user.name }, ws);

  ws.on("message", async (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    switch (data.type) {
      case "message":
        await handleMessage(ws, user, data);
        break;
      case "delete_message": {
        try {
          const { messageId } = data;
          const delQ =
            user.role === "ADMIN"
              ? await query("DELETE FROM chat_messages WHERE id=$1 AND room_id=$2", [messageId, roomId])
              : await query("DELETE FROM chat_messages WHERE id=$1 AND room_id=$2 AND sender_id=$3", [
                  messageId,
                  roomId,
                  user.id,
                ]);
          if (delQ.rowCount > 0) broadcast(roomId, { type: "delete_message", messageId });
        } catch (err) {
          console.error("[WS] Delete error:", err.message);
        }
        break;
      }
      case "typing":
        broadcast(roomId, { type: "typing", user_id: user.id, user_name: user.name }, ws);
        break;
      case "mark_read":
        broadcast(
          roomId,
          {
            type: "read_receiptUpdate",
            room_id: roomId,
            user_id: user.id,
            user_name: user.name,
            read_at: new Date().toISOString(),
          },
          ws
        );
        break;
      case "offer":
      case "answer":
      case "ice-candidate":
        handleRelay(user, data);
        break;
    }
  });

  ws.on("close", async () => {
    const clients = rooms.get(roomId);
    if (clients) {
      clients.delete(ws);
      if (clients.size === 0) rooms.delete(roomId);
    }
    if (ws._callId) await _removeFromCall(ws, user, ws._callId).catch(() => {});
    removeSocketFromMap(presence, user.id, ws);
    broadcast(roomId, { type: "leave", user_id: user.id, user_name: user.name });
  });

  ws.on("error", (err) => console.error("[WS] Client error:", err.message));
});

wss.on("error", (err) => console.error("[WS] Server error:", err.message));
