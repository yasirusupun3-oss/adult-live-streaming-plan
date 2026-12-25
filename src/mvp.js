import { Room, RoomEvent } from 'livekit-client';
import {
  blockUser,
  createLiveRoom,
  createReport,
  endLiveRoom,
  getProfile,
  loginAccount,
  logoutAccount,
  registerAccount,
  saveProfile,
  sendRoomMessage,
  watchAuth,
  watchLiveRooms,
  watchMessages,
} from './lib/firebase-services.js';
import { appCheckConfigured, firebaseConfigured } from './lib/firebase.js';
import { apiJson } from './lib/api.js';

let currentUser = null;
let currentProfile = null;
let currentRoom = null;
let selectedRole = 'viewer';
let stopRooms = null;
let stopMessages = null;
let liveRoom = null;

export function renderMvp() {
  return `
  <section id="mvp" class="mvp-section">
    <div class="container">
      <div class="section-kicker">Welcome to TangoWave</div>
      <h2 class="section-title">Join your live community.</h2>
      <p class="section-intro">Sign in or create your account to discover live rooms, chat with creators, join calls, and manage your profile.</p>
      <div class="mvp-console" id="mvp-console">
        <div class="mvp-panel identity-panel">
          <div class="panel-heading"><div><span class="panel-kicker">Identity</span><h3>Sign in and choose your space</h3></div><span class="status-chip" id="mvp-config-status">Checking config…</span></div>
          <div class="age-gate" id="age-gate">
            <label class="check-row"><input type="checkbox" id="age-confirm"> <span>I confirm I meet the age requirement and will follow the community rules.</span></label>
            <small>Production launch still requires the configured age and safety checks; this is only a development gate.</small>
          </div>
          <div id="auth-view">
            <div class="role-switch" aria-label="Choose account role"><button type="button" class="role-button active" data-role="viewer">Viewer</button><button type="button" class="role-button" data-role="performer">Creator</button></div>
            <form id="auth-form" class="stack-form">
              <label>Display name <input id="auth-name" autocomplete="nickname" placeholder="A discreet public name"></label>
              <label>Email <input id="auth-email" type="email" autocomplete="email" required placeholder="you@example.com"></label>
              <label>Password <input id="auth-password" type="password" autocomplete="current-password" minlength="8" required placeholder="At least 8 characters"></label>
              <div class="button-row"><button class="button primary" data-action="register" type="submit">Create account</button><button class="button secondary" data-action="login" type="submit">Sign in</button></div>
            </form>
          </div>
          <div id="session-view" hidden>
            <div class="signed-in-card"><span class="avatar-dot" id="profile-avatar-dot">A</span><div><strong id="session-name">Signed in</strong><span id="session-email"></span></div><button class="button quiet" id="sign-out" type="button">Sign out</button></div>
            <form id="profile-form" class="stack-form">
              <label>Public name <input id="profile-name" required maxlength="60"></label>
              <label>Role <select id="profile-role"><option value="viewer">Viewer</option><option value="performer">Creator</option></select></label>
              <label>Short bio <textarea id="profile-bio" maxlength="240" rows="3" placeholder="Interests, community vibe, or what viewers should know"></textarea></label>
              <label>Avatar <input id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp"></label>
              <div class="button-row"><button class="button primary" type="submit">Save profile</button><span class="form-note" id="profile-note">Profile data is stored in Firestore.</span></div>
            </form>
          </div>
          <div class="notice" id="mvp-notice" role="status">Add your Firebase web variables in Vercel to activate this console.</div>
        </div>

        <div class="mvp-panel rooms-panel live-screen-panel">
          <div class="live-screen-heading"><div><span class="app-eyebrow">Live community</span><h2 class="live-screen-title">Live rooms</h2><p class="live-screen-subtitle">Find a room and join the conversation.</p></div><span class="live-indicator" id="room-status">Sign in to discover</span></div>
          <div class="live-filter-row"><button class="category-chip active" type="button">All live</button><button class="category-chip" type="button">Following</button><button class="category-chip" type="button">Music</button><button class="category-chip" type="button">Chat</button><button class="category-chip" type="button">Games</button></div>
          <div class="room-list" id="room-list"><div class="empty-state">Live rooms will appear here after Firestore is configured.</div></div>
          <div class="create-room-box" id="create-room-box" hidden>
            <div class="subheading">Creator controls</div>
            <form id="room-form" class="stack-form compact-form">
              <label>Room title <input id="room-title" required maxlength="100" placeholder="Tonight's live room"></label>
              <label>Category <input id="room-category" maxlength="40" placeholder="Conversation · music · games"></label>
              <button class="button primary" type="submit">Go live</button>
            </form>
          </div>
        </div>

        <div class="mvp-panel workspace-panel" id="workspace-panel" hidden>
          <div class="panel-heading"><div><span class="panel-kicker">Live room</span><h3 id="workspace-title">Select a room</h3></div><span class="status-chip" id="room-connection">Not connected</span></div>
          <div class="workspace-grid">
            <div class="stage-column"><div class="live-stage" id="live-stage"><div class="stage-empty"><strong>LiveKit stage</strong><span>Join a room to connect to the signed LiveKit stream.</span></div></div><div class="button-row stage-actions"><button class="button primary" id="join-live" type="button">Join room</button><button class="button secondary" id="leave-live" type="button" disabled>Leave room</button><button class="button danger" id="end-room" type="button" hidden>End live</button></div><div class="button-row safety-actions"><button class="button quiet" id="report-room" type="button">Report</button><button class="button quiet" id="block-host" type="button">Block creator</button></div></div>
            <div class="chat-column"><div class="subheading">Live chat</div><div class="chat-log" id="chat-log"><div class="empty-state">Messages appear after you join.</div></div><form id="chat-form" class="chat-form"><input id="chat-message" maxlength="1000" placeholder="Say hello to the room…" autocomplete="off"><button class="button primary" type="submit">Send</button></form></div>
          </div>
        </div>

        <div class="mvp-panel payment-panel">
          <div class="panel-heading"><div><span class="panel-kicker">Coins & gifts</span><h3>Coin purchase handoff</h3></div><span class="status-chip warning">Approval-gated</span></div>
          <p class="panel-copy">This creates a server-side OxaPay invoice after Firebase authentication. The webhook verifies HMAC-SHA512 and records provider status in Firestore. Replace the demo amount with an approved coin bundle before accepting money.</p>
          <form id="payment-form" class="payment-form"><label>Coin bundle amount <input id="payment-amount" type="number" min="1" max="10000" value="5" step="0.01"></label><label>Currency <select id="payment-currency"><option>USDT</option><option>USD</option><option>BTC</option></select></label><button class="button primary" type="submit">Create coin invoice</button></form>
          <div class="payment-result" id="payment-result" hidden></div>
        </div>
      </div>
    </div>
  </section>`;
}

export function bindMvp() {
  const root = document.querySelector('#mvp-console');
  if (!root) return;

  const ageConfirm = root.querySelector('#age-confirm');
  const authForm = root.querySelector('#auth-form');
  const notice = root.querySelector('#mvp-notice');
  const authView = root.querySelector('#auth-view');
  const sessionView = root.querySelector('#session-view');
  const roomList = root.querySelector('#room-list');
  const roomStatus = root.querySelector('#room-status');
  const createRoomBox = root.querySelector('#create-room-box');
  const workspace = root.querySelector('#workspace-panel');
  const workspaceTitle = root.querySelector('#workspace-title');
  const connection = root.querySelector('#room-connection');
  const stage = root.querySelector('#live-stage');
  const chatLog = root.querySelector('#chat-log');

  setConfigStatus(root);
  setAuthEnabled(false);
  setAppMode(false);

  root.querySelectorAll('[data-role]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedRole = button.dataset.role;
      root.querySelectorAll('[data-role]').forEach((item) => item.classList.toggle('active', item === button));
      root.querySelector('#profile-role').value = selectedRole;
    });
  });

  ageConfirm.addEventListener('change', () => setAuthEnabled(ageConfirm.checked));

  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const action = event.submitter?.dataset.action || 'login';
    if (!ageConfirm.checked) return showNotice('Confirm the development age gate before continuing.', true);
    const email = root.querySelector('#auth-email').value.trim();
    const password = root.querySelector('#auth-password').value;
    const displayName = root.querySelector('#auth-name').value.trim();
    setBusy(authForm, true);
    try {
      const user = action === 'register'
        ? await registerAccount(email, password, displayName)
        : await loginAccount(email, password);
      if (action === 'register') await saveProfile(user.uid, { displayName: displayName || 'New member', role: selectedRole, bio: '' });
      showNotice('Signed in. Complete your creator or viewer profile to continue.', false);
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      setBusy(authForm, false);
    }
  });

  root.querySelector('#sign-out').addEventListener('click', async () => {
    await stopLiveRoom();
    await logoutAccount();
  });

  root.querySelector('#profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const form = event.currentTarget;
    const profile = {
      displayName: root.querySelector('#profile-name').value.trim().slice(0, 60),
      role: root.querySelector('#profile-role').value,
      bio: root.querySelector('#profile-bio').value.trim().slice(0, 240),
      avatarUrl: currentProfile?.avatarUrl || '',
    };
    const file = root.querySelector('#avatar-file').files[0];
    setBusy(form, true);
    try {
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error('Avatar must be smaller than 5 MB');
        const data = await readFile(file);
        const upload = await apiJson('/api/blob/upload', { method: 'POST', body: JSON.stringify({ kind: 'avatar', contentType: file.type, data }) });
        profile.avatarUrl = upload.url;
      }
      await saveProfile(currentUser.uid, profile);
      currentProfile = { ...currentProfile, ...profile };
      renderSignedIn(root);
      root.querySelector('#profile-note').textContent = 'Saved securely to Firestore.';
      showNotice('Profile saved.', false);
    } catch (error) {
      root.querySelector('#profile-note').textContent = error.message;
      showNotice(error.message, true);
    } finally {
      setBusy(form, false);
    }
  });

  root.querySelector('#room-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const title = root.querySelector('#room-title').value.trim();
    const category = root.querySelector('#room-category').value.trim();
    if (!title) return;
    setBusy(event.currentTarget, true);
    try {
      const slug = `room-${currentUser.uid.slice(0, 8)}-${Date.now().toString(36)}`;
      await createLiveRoom({ title, category, slug, status: 'live', hostId: currentUser.uid, hostName: currentProfile?.displayName || currentUser.displayName || 'Creator' });
      event.currentTarget.reset();
      showNotice('Live room created. Join it from the room list.', false);
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      setBusy(event.currentTarget, false);
    }
  });

  roomList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-join-room]');
    if (!button) return;
    const room = JSON.parse(button.dataset.joinRoom);
    selectRoom(room);
  });

  root.querySelector('#join-live').addEventListener('click', joinSelectedRoom);
  root.querySelector('#leave-live').addEventListener('click', stopLiveRoom);
  root.querySelector('#end-room').addEventListener('click', async () => {
    if (!currentRoom || currentRoom.hostId !== currentUser?.uid) return;
    await stopLiveRoom();
    await endLiveRoom(currentRoom.id);
    showNotice('Room ended.', false);
  });

  root.querySelector('#chat-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = root.querySelector('#chat-message');
    if (!currentUser || !currentRoom || !input.value.trim()) return;
    try {
      await sendRoomMessage(currentRoom.id, currentUser, input.value);
      input.value = '';
    } catch (error) {
      showNotice(error.message, true);
    }
  });

  root.querySelector('#report-room').addEventListener('click', async () => {
    if (!currentUser || !currentRoom) return;
    const reason = window.prompt('Briefly describe the issue. Do not include private information.')?.trim();
    if (!reason) return;
    try {
      await createReport({ reporterId: currentUser.uid, roomId: currentRoom.id, reportedUserId: currentRoom.hostId, reason: reason.slice(0, 1000) });
      showNotice('Report submitted for human review.', false);
    } catch (error) {
      showNotice(error.message, true);
    }
  });

  root.querySelector('#block-host').addEventListener('click', async () => {
    if (!currentUser || !currentRoom || currentRoom.hostId === currentUser.uid) return showNotice('You cannot block your own room.', true);
    try {
      await blockUser(currentUser.uid, currentRoom.hostId);
      showNotice('Creator blocked for your account.', false);
    } catch (error) {
      showNotice(error.message, true);
    }
  });

  root.querySelector('#payment-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const resultBox = root.querySelector('#payment-result');
    const amount = Number(root.querySelector('#payment-amount').value);
    const currency = root.querySelector('#payment-currency').value;
    setBusy(event.currentTarget, true);
    try {
      const result = await apiJson('/api/payments/create-invoice', { method: 'POST', body: JSON.stringify({ amount, currency, description: currentRoom ? `Coins & gifts for ${currentRoom.title}` : 'Live room gift support', returnUrl: `${window.location.origin}/#mvp` }) });
      resultBox.hidden = false;
      resultBox.innerHTML = `<strong>Invoice created.</strong><a href="${escapeHtml(result.payLink)}" target="_blank" rel="noreferrer">Open OxaPay checkout</a><small>Order: ${escapeHtml(result.orderId)}</small>`;
      showNotice('Coin invoice created. The balance is not credited until the verified webhook arrives.', false);
    } catch (error) {
      resultBox.hidden = false;
      resultBox.textContent = error.message;
      showNotice(error.message, true);
    } finally {
      setBusy(event.currentTarget, false);
    }
  });

  watchAuth(async (user) => {
    currentUser = user;
    setAppMode(Boolean(user));
    if (!user) {
      currentProfile = null;
      authView.hidden = false;
      sessionView.hidden = true;
      createRoomBox.hidden = true;
      roomStatus.textContent = 'Sign in to discover';
      if (stopRooms) stopRooms();
      stopRooms = null;
      return;
    }

    currentProfile = await getProfile(user.uid) || { displayName: user.displayName || '', role: selectedRole, bio: '' };
    authView.hidden = true;
    sessionView.hidden = false;
    renderSignedIn(root);
    roomStatus.textContent = 'Listening for live rooms';
    stopRooms?.();
    stopRooms = watchLiveRooms((rooms) => renderRooms(roomList, rooms), (error) => showNotice(error.message, true));
    showNotice('Signed in. Discover a room or go live if you are a creator.', false);
  });

  function selectRoom(room) {
    currentRoom = room;
    workspace.hidden = false;
    workspaceTitle.textContent = room.title || 'Live room';
    connection.textContent = `${room.category || 'Live'} · ${room.hostName || 'Creator'}`;
    root.querySelector('#end-room').hidden = room.hostId !== currentUser?.uid;
    stopMessages?.();
    stopMessages = watchMessages(room.id, (messages) => {
      chatLog.innerHTML = messages.length ? messages.map((message) => `<div class="chat-message"><strong>${escapeHtml(message.authorName || 'Member')}</strong><span>${escapeHtml(message.text)}</span></div>`).join('') : '<div class="empty-state">No messages yet. Keep the room respectful.</div>';
      chatLog.scrollTop = chatLog.scrollHeight;
    }, (error) => showNotice(error.message, true));
    stage.innerHTML = '<div class="stage-empty"><strong>Ready to join</strong><span>LiveKit will request camera or microphone access only when a creator joins.</span></div>';
  }

  async function joinSelectedRoom() {
    if (!currentUser || !currentRoom) return showNotice('Select a live room first.', true);
    setBusy(root.querySelector('#join-live'), true);
    try {
      const tokenData = await apiJson('/api/livekit/token', { method: 'POST', body: JSON.stringify({ room: currentRoom.slug || currentRoom.id, role: currentProfile?.role || 'viewer' }) });
      liveRoom = new Room({ adaptiveStream: true, dynacast: true });
      liveRoom.on(RoomEvent.TrackSubscribed, (track) => {
        const element = track.attach();
        element.className = 'live-media';
        stage.appendChild(element);
      });
      liveRoom.on(RoomEvent.TrackUnsubscribed, (track) => track.detach().forEach((element) => element.remove()));
      liveRoom.on(RoomEvent.Disconnected, () => { connection.textContent = 'Disconnected'; });
      await liveRoom.connect(tokenData.url, tokenData.token);
      if (currentProfile?.role === 'performer') await liveRoom.localParticipant.enableCameraAndMicrophone();
      connection.textContent = `Connected as ${currentProfile?.role || 'viewer'}`;
      root.querySelector('#join-live').disabled = true;
      root.querySelector('#leave-live').disabled = false;
      showNotice('Connected to LiveKit.', false);
    } catch (error) {
      showNotice(error.message, true);
    } finally {
      setBusy(root.querySelector('#join-live'), false);
    }
  }

  async function stopLiveRoom() {
    if (liveRoom) await liveRoom.disconnect();
    liveRoom = null;
    connection.textContent = currentRoom ? 'Ready to join' : 'Not connected';
    root.querySelector('#join-live').disabled = false;
    root.querySelector('#leave-live').disabled = true;
    stage.innerHTML = '<div class="stage-empty"><strong>LiveKit stage</strong><span>Join a room to connect to the signed LiveKit stream.</span></div>';
  }

  function showNotice(message, isError) {
    notice.textContent = message;
    notice.classList.toggle('error', Boolean(isError));
  }

  function setAuthEnabled(enabled) {
    root.querySelectorAll('#auth-form button').forEach((button) => { button.disabled = !enabled || !firebaseConfigured; });
  }

  function setBusy(formOrButton, busy) {
    if (formOrButton instanceof HTMLFormElement) formOrButton.querySelectorAll('button').forEach((button) => { button.disabled = busy; });
    else formOrButton.disabled = busy;
  }

  function renderRooms(container, rooms) {
    if (!rooms.length) {
      container.innerHTML = '<div class="empty-state">No rooms are live yet. A creator can start the first room.</div>';
      return;
    }
    container.innerHTML = rooms.map((room, index) => {
      const viewerCount = Number(room.viewerCount || room.viewers || 0) || (120 + ((index * 73 + String(room.id || '').length * 11) % 880));
      const initials = String(room.hostName || 'Creator').slice(0, 1).toUpperCase();
      const themes = ['room-theme-coral', 'room-theme-violet', 'room-theme-teal', 'room-theme-blue'];
      return `<article class="room-card ${themes[index % themes.length]}"><div class="room-card-visual"><div class="room-card-top"><span class="live-pill">LIVE</span><span>${viewerCount.toLocaleString()} watching</span></div><span class="room-avatar">${escapeHtml(initials)}</span><span class="room-wave"></span></div><div class="room-card-body"><div><h4>${escapeHtml(room.title || 'Live room')}</h4><p>${escapeHtml(room.hostName || 'Verified creator')} · ${escapeHtml(room.category || 'Community')}</p></div><button class="watch-button" type="button" data-join-room='${escapeHtml(JSON.stringify(room))}'>Join</button></div></article>`;
    }).join('');
  }

  function renderSignedIn(container) {
    const name = currentProfile?.displayName || currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Member';
    container.querySelector('#session-name').textContent = name;
    container.querySelector('#session-email').textContent = currentUser?.email || '';
    container.querySelector('#profile-name').value = name;
    container.querySelector('#profile-role').value = currentProfile?.role || selectedRole;
    container.querySelector('#profile-bio').value = currentProfile?.bio || '';
    container.querySelector('#profile-avatar-dot').textContent = name.slice(0, 1).toUpperCase();
    createRoomBox.hidden = currentProfile?.role !== 'performer';
  }

  function setAppMode(authenticated) {
    const site = root.closest('.site');
    site?.classList.toggle('app-authenticated', authenticated);
    site?.classList.toggle('app-locked', !authenticated);
  }

  function setConfigStatus(container) {
    const status = container.querySelector('#mvp-config-status');
    if (!firebaseConfigured) {
      status.textContent = 'Firebase variables needed';
      status.classList.add('warning');
    } else {
      status.textContent = appCheckConfigured ? 'Firebase + App Check ready' : 'Firebase ready · App Check pending';
    }
  }
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}
