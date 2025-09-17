class GameClient {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.worldImage = null;
        this.worldWidth = 2048;
        this.worldHeight = 2048;
        
        // Game state
        this.players = new Map();
        this.avatars = new Map();
        this.myPlayerId = null;
        this.websocket = null;
        this.connectionState = 'disconnected';
        
        // Viewport system
        this.viewport = {
            x: 0,
            y: 0,
            width: 0,
            height: 0
        };
        
        // Avatar settings
        this.avatarSize = 32; // Base size for avatars
        
        // Movement tracking
        this.pressedKeys = new Set();
        this.isMoving = false;
        
        // UI elements
        this.debugInfo = null;
        this.minimapCanvas = null;
        this.minimapCtx = null;
        this.chatMessages = null;
        this.chatInput = null;
        this.playersList = null;
        
        // Cool features
        this.movementTrail = [];
        this.particleEffects = [];
        this.chatHistory = [];
        this.lastMovementTime = 0;
        
        this.init();
    }
    
    init() {
        this.setupCanvas();
        this.loadWorldImage();
        this.setupUI();
        this.setupEventListeners();
        this.connectToServer();
    }
    
    setupCanvas() {
        // Set canvas size to fill the browser window
        this.resizeCanvas();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.resizeCanvas();
            this.draw();
        });
    }
    
    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.updateViewport();
    }
    
    updateViewport() {
        this.viewport.width = this.canvas.width;
        this.viewport.height = this.canvas.height;
        
        // If we have a player, center the viewport on them
        if (this.myPlayerId && this.players.has(this.myPlayerId)) {
            this.centerViewportOnPlayer();
        }
    }
    
    centerViewportOnPlayer() {
        const player = this.players.get(this.myPlayerId);
        if (!player) return;
        
        // Center the viewport on the player
        this.viewport.x = player.x - this.viewport.width / 2;
        this.viewport.y = player.y - this.viewport.height / 2;
        
        // Clamp to world bounds
        this.viewport.x = Math.max(0, Math.min(this.viewport.x, this.worldWidth - this.viewport.width));
        this.viewport.y = Math.max(0, Math.min(this.viewport.y, this.worldHeight - this.viewport.height));
    }
    
    loadWorldImage() {
        this.worldImage = new Image();
        this.worldImage.onload = () => {
            this.draw();
        };
        this.worldImage.src = 'world.jpg';
    }
    
    draw() {
        if (!this.worldImage) return;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw world map with viewport offset
        this.ctx.drawImage(
            this.worldImage,
            this.viewport.x, this.viewport.y, this.viewport.width, this.viewport.height,  // source rectangle
            0, 0, this.viewport.width, this.viewport.height   // destination rectangle
        );
        
        // Draw all players
        this.drawPlayers();
        
        // Draw debug info
        this.drawDebugInfo();
        
        // Draw minimap
        this.drawMinimap();
        
        // Update player list
        this.updatePlayerList();
    }
    
    drawPlayers() {
        for (const [playerId, player] of this.players) {
            this.drawPlayer(player);
        }
    }
    
    drawPlayer(player) {
        // Convert world coordinates to screen coordinates
        const screenX = player.x - this.viewport.x;
        const screenY = player.y - this.viewport.y;
        
        // Only draw if player is visible on screen
        if (screenX < -this.avatarSize || screenX > this.viewport.width + this.avatarSize ||
            screenY < -this.avatarSize || screenY > this.viewport.height + this.avatarSize) {
            return;
        }
        
        const isYou = player.id === this.myPlayerId;
        
        // Draw special effects for your character
        if (isYou) {
            this.drawPlayerEffects(screenX, screenY, player);
        }
        
        // Get avatar data
        const avatar = this.avatars.get(player.avatar);
        if (!avatar) return;
        
        // Get the appropriate frame based on facing direction and animation frame
        const direction = player.facing || 'south';
        const frameIndex = player.animationFrame || 0;
        const frames = avatar.frames[direction];
        
        if (!frames || !frames[frameIndex]) return;
        
        // Load and draw avatar image
        const avatarImg = new Image();
        avatarImg.onload = () => {
            // Calculate avatar size while preserving aspect ratio
            const aspectRatio = avatarImg.width / avatarImg.height;
            const avatarWidth = this.avatarSize;
            const avatarHeight = this.avatarSize / aspectRatio;
            
            // Draw avatar centered on player position
            const drawX = screenX - avatarWidth / 2;
            const drawY = screenY - avatarHeight / 2;
            
            // Special rendering for your character
            if (isYou) {
                this.drawYourCharacter(avatarImg, drawX, drawY, avatarWidth, avatarHeight, player);
            } else {
                this.ctx.drawImage(avatarImg, drawX, drawY, avatarWidth, avatarHeight);
            }
            
            // Draw username label with special styling for you
            this.drawPlayerLabel(player.username, screenX, screenY - avatarHeight / 2 - 5, isYou);
        };
        avatarImg.src = frames[frameIndex];
    }
    
    drawYourCharacter(avatarImg, drawX, drawY, avatarWidth, avatarHeight, player) {
        // Save context
        this.ctx.save();
        
        // Add glow effect
        this.ctx.shadowColor = '#00ff88';
        this.ctx.shadowBlur = 15;
        
        // Draw the avatar
        this.ctx.drawImage(avatarImg, drawX, drawY, avatarWidth, avatarHeight);
        
        // Reset shadow
        this.ctx.shadowBlur = 0;
        
        // Add pulsing border
        const time = Date.now() * 0.005;
        const pulse = Math.sin(time) * 0.3 + 0.7;
        this.ctx.strokeStyle = `rgba(0, 255, 136, ${pulse})`;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(drawX - 2, drawY - 2, avatarWidth + 4, avatarHeight + 4);
        
        // Add "YOU" indicator
        this.ctx.fillStyle = '#00ff88';
        this.ctx.font = 'bold 10px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('YOU', drawX + avatarWidth / 2, drawY - 8);
        
        this.ctx.restore();
    }
    
    drawPlayerEffects(screenX, screenY, player) {
        const time = Date.now() * 0.003;
        
        // Movement trail effect
        if (player.isMoving) {
            this.movementTrail.push({
                x: screenX,
                y: screenY,
                time: Date.now(),
                alpha: 1
            });
        }
        
        // Draw movement trail
        this.ctx.save();
        for (let i = this.movementTrail.length - 1; i >= 0; i--) {
            const trail = this.movementTrail[i];
            const age = Date.now() - trail.time;
            const alpha = Math.max(0, 1 - age / 1000);
            
            if (alpha <= 0) {
                this.movementTrail.splice(i, 1);
                continue;
            }
            
            this.ctx.globalAlpha = alpha * 0.5;
            this.ctx.fillStyle = '#00ff88';
            this.ctx.beginPath();
            this.ctx.arc(trail.x, trail.y, 3, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.restore();
        
        // Energy field around your character
        this.ctx.save();
        this.ctx.globalAlpha = 0.3;
        this.ctx.strokeStyle = '#00ff88';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(screenX, screenY, 25 + Math.sin(time) * 5, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.restore();
    }
    
    drawPlayerLabel(username, x, y, isYou = false) {
        this.ctx.save();
        
        if (isYou) {
            // Special styling for your character
            this.ctx.fillStyle = 'rgba(0, 255, 136, 0.9)';
            this.ctx.strokeStyle = '#00ff88';
            this.ctx.lineWidth = 1;
        } else {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        }
        
        this.ctx.fillRect(x - 50, y - 15, 100, 20);
        
        if (isYou) {
            this.ctx.strokeRect(x - 50, y - 15, 100, 20);
        }
        
        this.ctx.fillStyle = isYou ? '#000' : 'white';
        this.ctx.font = isYou ? 'bold 12px Arial' : '12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(username, x, y - 2);
        this.ctx.restore();
    }
    
    
    setupUI() {
        this.debugInfo = document.getElementById('debugInfo');
        this.minimapCanvas = document.getElementById('minimapCanvas');
        this.minimapCtx = this.minimapCanvas.getContext('2d');
        this.chatMessages = document.getElementById('chatMessages');
        this.chatInput = document.getElementById('chatInput');
        this.playersList = document.getElementById('playersList');
        
        // Setup chat input
        this.chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && this.chatInput.value.trim()) {
                this.sendChatMessage(this.chatInput.value.trim());
                this.chatInput.value = '';
            }
        });
    }
    
    drawDebugInfo() {
        if (!this.debugInfo) return;
        
        const myPlayer = this.myPlayerId ? this.players.get(this.myPlayerId) : null;
        const myPosition = myPlayer ? `(${Math.round(myPlayer.x)}, ${Math.round(myPlayer.y)})` : 'Unknown';
        
        this.debugInfo.innerHTML = `
            <div style="margin: 5px 0;"><strong>Players:</strong> ${this.players.size}</div>
            <div style="margin: 5px 0;"><strong>My ID:</strong> ${this.myPlayerId || 'None'}</div>
            <div style="margin: 5px 0;"><strong>Connection:</strong> <span style="color: ${this.connectionState === 'connected' ? '#00ff88' : '#ff4444'}">${this.connectionState}</span></div>
            <div style="margin: 5px 0;"><strong>Position:</strong> ${myPosition}</div>
            <div style="margin: 5px 0;"><strong>Viewport:</strong> (${Math.round(this.viewport.x)}, ${Math.round(this.viewport.y)})</div>
        `;
    }
    
    drawMinimap() {
        if (!this.minimapCtx) return;
        
        const canvas = this.minimapCanvas;
        const ctx = this.minimapCtx;
        
        // Clear minimap
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw world background
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Calculate scale
        const scale = canvas.width / this.worldWidth;
        
        // Draw all players
        for (const [playerId, player] of this.players) {
            const x = player.x * scale;
            const y = player.y * scale;
            
            ctx.fillStyle = playerId === this.myPlayerId ? '#00ff88' : '#4a9eff';
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
            
            // Add glow effect for your character
            if (playerId === this.myPlayerId) {
                ctx.shadowColor = '#00ff88';
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.arc(x, y, 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
        
        // Draw viewport rectangle
        ctx.strokeStyle = '#ffaa00';
        ctx.lineWidth = 1;
        ctx.strokeRect(
            this.viewport.x * scale,
            this.viewport.y * scale,
            this.viewport.width * scale,
            this.viewport.height * scale
        );
    }
    
    updatePlayerList() {
        if (!this.playersList) return;
        
        this.playersList.innerHTML = '';
        
        for (const [playerId, player] of this.players) {
            const isYou = playerId === this.myPlayerId;
            const playerItem = document.createElement('div');
            playerItem.className = 'player-item';
            playerItem.innerHTML = `
                <div class="player-indicator ${isYou ? 'you' : 'other'}"></div>
                <span style="color: ${isYou ? '#00ff88' : 'white'}">${player.username}</span>
                ${isYou ? '<span style="color: #888; margin-left: 10px;">(You)</span>' : ''}
            `;
            this.playersList.appendChild(playerItem);
        }
    }
    
    addChatMessage(message, isSystem = false) {
        if (!this.chatMessages) return;
        
        const messageDiv = document.createElement('div');
        messageDiv.style.color = isSystem ? '#888' : 'white';
        messageDiv.style.margin = '2px 0';
        messageDiv.textContent = message;
        
        this.chatMessages.appendChild(messageDiv);
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        
        // Keep only last 50 messages
        while (this.chatMessages.children.length > 50) {
            this.chatMessages.removeChild(this.chatMessages.firstChild);
        }
    }
    
    sendChatMessage(message) {
        if (this.connectionState !== 'connected') return;
        
        // For now, just add to local chat
        this.addChatMessage(`You: ${message}`);
        
        // TODO: Send to server when chat is implemented
    }
    
    setupEventListeners() {
        // Add click event for future click-to-move functionality
        this.canvas.addEventListener('click', (event) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            
            console.log(`Clicked at canvas coordinates: (${x}, ${y})`);
            // TODO: Implement click-to-move functionality
        });
        
        // Add keyboard event listeners for movement
        document.addEventListener('keydown', (event) => {
            this.handleKeyDown(event);
        });
        
        document.addEventListener('keyup', (event) => {
            this.handleKeyUp(event);
        });
    }
    
    handleKeyDown(event) {
        // Prevent default behavior for arrow keys
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
            event.preventDefault();
            
            // Only process if key wasn't already pressed (avoid repeat events)
            if (!this.pressedKeys.has(event.code)) {
                this.pressedKeys.add(event.code);
                this.sendMovementCommand(event.code);
            }
        }
    }
    
    handleKeyUp(event) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
            event.preventDefault();
            this.pressedKeys.delete(event.code);
            
            // Check if we should send stop command
            this.checkMovementState();
        }
    }
    
    sendMovementCommand(keyCode) {
        if (this.connectionState !== 'connected') return;
        
        const directionMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };
        
        const direction = directionMap[keyCode];
        if (direction) {
            const moveMessage = {
                action: 'move',
                direction: direction
            };
            
            this.websocket.send(JSON.stringify(moveMessage));
            this.isMoving = true;
            console.log(`Moving ${direction}`);
        }
    }
    
    checkMovementState() {
        if (this.connectionState !== 'connected') return;
        
        // If no movement keys are pressed, send stop command
        if (this.pressedKeys.size === 0 && this.isMoving) {
            const stopMessage = {
                action: 'stop'
            };
            
            this.websocket.send(JSON.stringify(stopMessage));
            this.isMoving = false;
            console.log('Stopped moving');
        }
    }
    
    connectToServer() {
        try {
            this.websocket = new WebSocket('wss://codepath-mmorg.onrender.com');
            this.connectionState = 'connecting';
            
            this.websocket.onopen = () => {
                console.log('Connected to game server');
                this.connectionState = 'connected';
                this.joinGame();
            };
            
            this.websocket.onmessage = (event) => {
                this.handleServerMessage(JSON.parse(event.data));
            };
            
            this.websocket.onclose = () => {
                console.log('Disconnected from game server');
                this.connectionState = 'disconnected';
                // Attempt to reconnect after 3 seconds
                setTimeout(() => {
                    if (this.connectionState === 'disconnected') {
                        this.connectToServer();
                    }
                }, 3000);
            };
            
            this.websocket.onerror = (error) => {
                console.error('WebSocket error:', error);
                this.connectionState = 'error';
            };
            
        } catch (error) {
            console.error('Failed to connect to server:', error);
            this.connectionState = 'error';
        }
    }
    
    joinGame() {
        if (this.connectionState !== 'connected') return;
        
        const joinMessage = {
            action: 'join_game',
            username: 'Kri Neupane'
        };
        
        this.websocket.send(JSON.stringify(joinMessage));
        console.log('Sent join game message');
    }
    
    handleServerMessage(message) {
        console.log('Received message:', message);
        
        switch (message.action) {
            case 'join_game':
                if (message.success) {
                    this.handleJoinGameSuccess(message);
                } else {
                    console.error('Join game failed:', message.error);
                }
                break;
                
            case 'player_joined':
                this.handlePlayerJoined(message);
                break;
                
            case 'players_moved':
                this.handlePlayersMoved(message);
                break;
                
            case 'player_left':
                this.handlePlayerLeft(message);
                break;
                
            default:
                console.log('Unknown message type:', message.action);
        }
    }
    
    handleJoinGameSuccess(message) {
        this.myPlayerId = message.playerId;
        
        // Store all players
        for (const [playerId, playerData] of Object.entries(message.players)) {
            this.players.set(playerId, playerData);
        }
        
        // Store all avatars
        for (const [avatarName, avatarData] of Object.entries(message.avatars)) {
            this.avatars.set(avatarName, avatarData);
        }
        
        // Center viewport on our player
        this.centerViewportOnPlayer();
        
        // Redraw with new data
        this.draw();
        
        console.log('Successfully joined game as:', message.playerId);
    }
    
    handlePlayerJoined(message) {
        this.players.set(message.player.id, message.player);
        this.avatars.set(message.avatar.name, message.avatar);
        this.addChatMessage(`${message.player.username} joined the game!`, true);
        this.draw();
    }
    
    handlePlayersMoved(message) {
        for (const [playerId, playerData] of Object.entries(message.players)) {
            this.players.set(playerId, playerData);
        }
        
        // If our player moved, update viewport to follow them
        if (this.myPlayerId && message.players[this.myPlayerId]) {
            this.centerViewportOnPlayer();
        }
        
        this.draw();
    }
    
    handlePlayerLeft(message) {
        const player = this.players.get(message.playerId);
        if (player) {
            this.addChatMessage(`${player.username} left the game.`, true);
        }
        this.players.delete(message.playerId);
        this.draw();
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new GameClient();
});
