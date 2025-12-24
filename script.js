let socket = null;
let currentUserId = null;
let socketIOLoaded = false;

// Check if Socket.IO loaded
window.addEventListener('load', function () {
    if (typeof io !== 'undefined') {
        socketIOLoaded = true;
        console.log('✅ Socket.IO library loaded successfully');
    } else {
        console.error('❌ Socket.IO library failed to load');
        showError('Socket.IO library failed to load. Please check your internet connection.');
    }
});

// Fallback CDN loader
function loadSocketIOFallback() {
    console.log('Trying fallback CDN...');
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/socket.io/4.5.4/socket.io.min.js';
    script.onload = function () {
        socketIOLoaded = true;
        console.log('✅ Socket.IO loaded from fallback CDN');
    };
    script.onerror = function () {
        showError('Failed to load Socket.IO from all CDNs. Please check your internet connection or download the library manually.');
    };
    document.head.appendChild(script);
}

function showError(message) {
    const statusDiv = document.getElementById('connectionStatus');
    statusDiv.className = 'status disconnected';
    statusDiv.innerHTML = '❌ ' + message;
}

function connectSocket() {
    // Check if Socket.IO is loaded
    if (typeof io === 'undefined') {
        alert('❌ Socket.IO library is not loaded!\n\nPlease:\n1. Check your internet connection\n2. Refresh the page\n3. Or download socket.io.min.js manually');
        return;
    }

    let serverUrl = document.getElementById('serverUrl').value.trim();
    const token = document.getElementById('jwtToken').value.trim();

    // Auto-detect server URL if empty (for same-domain deployments)
    if (!serverUrl) {
        serverUrl = window.location.origin.replace(/\/$/, '');
        // If frontend is on a different port, try common backend ports
        if (window.location.port && !serverUrl.includes(':3000')) {
            serverUrl = `${window.location.protocol}//${window.location.hostname}:3000`;
        }
        document.getElementById('serverUrl').value = serverUrl;
    }

    if (!token) {
        alert('Please enter a JWT token!');
        return;
    }

    // Show loading status
    const statusDiv = document.getElementById('connectionStatus');
    statusDiv.className = 'status loading';
    statusDiv.textContent = '🔄 Connecting...';

    try {
        // Connect with authentication
        socket = io(serverUrl, {
            auth: {
                token: token
            },
            transports: ['websocket', 'polling']
        });

        // Connection successful
        socket.on('connect', () => {
            updateConnectionStatus(true);
            addEventLog('✅ Connected to server', 'system');
            document.getElementById('sendBtn').disabled = false;
            document.getElementById('typingCheckbox').disabled = false;
            document.getElementById('connectBtn').disabled = true;
            document.getElementById('disconnectBtn').disabled = false;
        });

        // Connection error
        socket.on('connect_error', (error) => {
            updateConnectionStatus(false);
            addEventLog('❌ Connection error: ' + error.message, 'system');
            alert('Connection failed: ' + error.message + '\n\nMake sure:\n1. Backend server is running\n2. JWT token is valid\n3. Server URL is correct');
            document.getElementById('connectBtn').disabled = false;
            document.getElementById('disconnectBtn').disabled = true;
        });

        // Disconnection
        socket.on('disconnect', (reason) => {
            updateConnectionStatus(false);
            addEventLog('⚠️ Disconnected: ' + reason, 'system');
            document.getElementById('sendBtn').disabled = true;
            document.getElementById('typingCheckbox').disabled = true;
            document.getElementById('connectBtn').disabled = false;
            document.getElementById('disconnectBtn').disabled = true;
        });

        // Receive online users list
        socket.on('online_users', (users) => {
            addEventLog(`📋 Online users: ${users.length}`, 'system');
            displayOnlineUsers(users);
        });

        // User status changed
        socket.on('user_status', (data) => {
            const status = data.isOnline ? '🟢 Online' : '🔴 Offline';
            addEventLog(`${status}: ${data.username} (${data.userId})`, 'system');
        });

        // Receive message
        socket.on('receive_message', (data) => {
            addMessage(
                `From: ${data.sender.username}`,
                data.content,
                'received'
            );
            addEventLog(`📨 Message received from ${data.sender.username}`, 'received');

            // Auto mark as read
            socket.emit('message_read', { messageId: data.messageId });
        });

        // Message sent confirmation
        socket.on('message_sent', (data) => {
            const deliveryStatus = data.delivered ? '✓✓' : '✓';
            addMessage(
                `To: ${data.receiver.username} ${deliveryStatus}`,
                data.content,
                'sent'
            );
            addEventLog(`📤 Message sent to ${data.receiver.username}`, 'sent');
        });

        // Typing indicator
        socket.on('user_typing', (data) => {
            const typingDiv = document.getElementById('typingIndicator');
            if (data.isTyping) {
                typingDiv.textContent = `${data.username} is typing...`;
            } else {
                typingDiv.textContent = '';
            }
        });

        // Read receipt
        socket.on('message_read_receipt', (data) => {
            addEventLog(`✓✓ Message read at ${new Date(data.readAt).toLocaleTimeString()}`, 'system');
        });

        // Error
        socket.on('error', (data) => {
            addEventLog(`❌ Error: ${data.message}`, 'system');
            alert('Error: ' + data.message);
        });

    } catch (error) {
        console.error('Connection error:', error);
        alert('Failed to connect: ' + error.message);
        updateConnectionStatus(false);
    }
}

function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
        updateConnectionStatus(false);
        document.getElementById('sendBtn').disabled = true;
        document.getElementById('typingCheckbox').disabled = true;
        document.getElementById('connectBtn').disabled = false;
        document.getElementById('disconnectBtn').disabled = true;
        addEventLog('👋 Manually disconnected', 'system');
    }
}

function sendMessage() {
    if (!socket || !socket.connected) {
        alert('Not connected! Please connect first.');
        return;
    }

    const receiverId = document.getElementById('receiverId').value.trim();
    const content = document.getElementById('messageContent').value.trim();

    if (!receiverId || !content) {
        alert('Please enter receiver ID and message!');
        return;
    }

    socket.emit('send_message', {
        receiverId: receiverId,
        content: content
    });

    document.getElementById('messageContent').value = '';

    // Stop typing indicator
    document.getElementById('typingCheckbox').checked = false;
    sendTypingIndicator();
}

function sendTypingIndicator() {
    if (!socket || !socket.connected) return;

    const receiverId = document.getElementById('receiverId').value.trim();
    const isTyping = document.getElementById('typingCheckbox').checked;

    if (receiverId) {
        socket.emit('typing', {
            receiverId: receiverId,
            isTyping: isTyping
        });
    }
}

function updateConnectionStatus(connected) {
    const statusDiv = document.getElementById('connectionStatus');
    if (connected) {
        statusDiv.className = 'status connected';
        statusDiv.textContent = '✅ Connected';
    } else {
        statusDiv.className = 'status disconnected';
        statusDiv.textContent = '⚠️ Disconnected';
        document.getElementById('onlineUsers').innerHTML = '<p style="color: #999;">Connect to see online users...</p>';
    }
}

function displayOnlineUsers(users) {
    const container = document.getElementById('onlineUsers');
    if (users.length === 0) {
        container.innerHTML = '<p style="color: #999;">No other users online</p>';
        return;
    }

    container.innerHTML = users.map(userId => `
        <div class="user-item">
            <div class="user-status online"></div>
            <span>${userId}</span>
            <button onclick="document.getElementById('receiverId').value='${userId}'" style="margin-left: auto; padding: 5px 10px; width: auto; margin-top: 0;">Select</button>
        </div>
    `).join('');
}

function addMessage(sender, content, type) {
    const messagesBox = document.getElementById('messagesBox');
    if (messagesBox.querySelector('p')) {
        messagesBox.innerHTML = '';
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <strong>${sender}</strong><br>
        ${content}
        <div class="timestamp">${new Date().toLocaleTimeString()}</div>
    `;
    messagesBox.appendChild(messageDiv);
    messagesBox.scrollTop = messagesBox.scrollHeight;
}

function addEventLog(message, type = 'system') {
    const eventsLog = document.getElementById('eventsLog');
    if (eventsLog.querySelector('p')) {
        eventsLog.innerHTML = '';
    }

    const eventDiv = document.createElement('div');
    eventDiv.className = `message ${type}`;
    eventDiv.innerHTML = `
        ${message}
        <div class="timestamp">${new Date().toLocaleTimeString()}</div>
    `;
    eventsLog.appendChild(eventDiv);
    eventsLog.scrollTop = eventsLog.scrollHeight;
}

function clearMessages() {
    document.getElementById('messagesBox').innerHTML = '<p style="color: #999; text-align: center;">Messages cleared</p>';
}

function clearEvents() {
    document.getElementById('eventsLog').innerHTML = '<p style="color: #999;">Events log cleared</p>';
}

// Send message on Enter key (Shift+Enter for new line)
document.getElementById('messageContent').addEventListener('keypress', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

