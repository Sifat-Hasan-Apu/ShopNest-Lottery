/**
 * Shop Nest Lottery - Dual Mode System
 * Mode 1: Classic Wheel (Canvas)
 * Mode 2: Solar Orbit (DOM/CSS)
 */

// ========================================
// SHARED UTILITIES
// ========================================
const Utils = {
    triggerConfetti: () => {
        const duration = 5000;
        const end = Date.now() + duration;

        (function frame() {
            confetti({
                particleCount: 5,
                angle: 60,
                spread: 55,
                origin: { x: 0 },
                colors: ['#D4AF37', '#FFF', '#FBBF24']
            });
            confetti({
                particleCount: 5,
                angle: 120,
                spread: 55,
                origin: { x: 1 },
                colors: ['#D4AF37', '#FFF', '#FBBF24']
            });

            if (Date.now() < end) {
                requestAnimationFrame(frame);
            }
        }());
    },

    showWinnerModal: (name) => {
        const resultModal = document.getElementById('resultModal');
        document.getElementById('modalWinnerName').innerText = name;
        resultModal.classList.remove('opacity-0');
        resultModal.classList.add('modal-active');

        // Play Sound
        const audio = document.getElementById('winSound');
        if (audio) {
            audio.currentTime = 0;
            audio.play().catch(e => console.log("Audio play blocked:", e));
        }
    }
};

// ========================================
// CLASSIC WHEEL SYSTEM
// ========================================
class WheelSystem {
    constructor() {
        this.canvas = document.getElementById('wheelCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.container = document.getElementById('wheelView');

        // Configuration
        this.config = {
            colors: {
                segment1: '#1A1A1A',
                segment2: '#141414',
                text: '#FFFFFF',
                border: '#D4AF37',
                line: 'rgba(212, 175, 55, 0.2)'
            },
            font: '500 14px "Outfit", sans-serif',
            spinDuration: 6000
        };

        this.participants = [];
        this.currentAngle = 0;
        this.isSpinning = false;

        // Dimensions
        this.centerX = 0;
        this.centerY = 0;
        this.radius = 0;

        this.isActive = false; // Only draw when active

        window.addEventListener('resize', () => {
            if (this.isActive) this.resize();
        });
    }

    activate(names) {
        this.isActive = true;
        this.container.classList.remove('hidden', 'fade-out', 'opacity-0');
        this.container.classList.add('fade-in');
        this.container.style.pointerEvents = 'auto'; // Re-enable pointer events
        this.setParticipants(names);
        this.resize();
        this.animateIdle();
    }

    deactivate() {
        this.isActive = false;
        this.container.classList.remove('fade-in');
        this.container.classList.add('fade-out');
        this.container.classList.add('opacity-0'); // Ensure opacity is set

        // Do NOT use hidden, to preserve layout height for the absolute solar view
        // The container needs to keep its 'relative' footprint so the parent doesn't collapse
        // However, we must disable pointer events
        this.container.style.pointerEvents = 'none';
    }

    setParticipants(names) {
        this.participants = names;
        if (this.isActive) this.draw();
    }

    resize() {
        if (!this.isActive) return;
        const parent = this.canvas.parentElement;
        let size = parent.clientWidth;
        if (parent.clientHeight > 0 && parent.clientHeight < size) {
            size = parent.clientHeight;
        }

        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = size * dpr;
        this.canvas.height = size * dpr;
        this.ctx.scale(dpr, dpr);

        this.centerX = size / 2;
        this.centerY = size / 2;
        this.radius = (size / 2) - (size < 360 ? 5 : 10);

        const fontSize = Math.max(13, Math.min(size / 20, 24));
        this.config.font = `600 ${fontSize}px "Outfit", sans-serif`;

        if (!this.isSpinning) this.draw();
    }

    draw() {
        if (!this.isActive) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        if (this.participants.length === 0) {
            this.drawEmptyState();
            return;
        }

        const arcSize = (2 * Math.PI) / this.participants.length;

        this.ctx.save();
        this.ctx.translate(this.centerX, this.centerY);
        this.ctx.rotate(this.currentAngle);

        this.participants.forEach((name, index) => {
            const angle = index * arcSize;

            // Segment
            this.ctx.beginPath();
            this.ctx.moveTo(0, 0);
            this.ctx.arc(0, 0, this.radius, angle, angle + arcSize);
            this.ctx.closePath();

            if (index % 2 === 0) {
                this.ctx.fillStyle = this.config.colors.segment1;
            } else {
                const gradient = this.ctx.createLinearGradient(0, 0, this.radius, 0);
                gradient.addColorStop(0, '#1A1A1A');
                gradient.addColorStop(1, '#262626');
                this.ctx.fillStyle = gradient;
            }
            this.ctx.fill();
            this.ctx.lineWidth = 1;
            this.ctx.strokeStyle = this.config.colors.line;
            this.ctx.stroke();

            // Text
            this.ctx.save();
            this.ctx.rotate(angle + arcSize / 2);
            this.ctx.textAlign = 'right';
            this.ctx.textBaseline = 'middle';
            this.ctx.font = this.config.font;
            this.ctx.fillStyle = this.config.colors.text;

            let displayName = name;
            if (name.length > 20) displayName = name.substring(0, 18) + '...';

            this.ctx.fillText(displayName, this.radius - 20, 0);
            this.ctx.restore();
        });

        this.ctx.restore();

        // Rim
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, this.radius, 0, 2 * Math.PI);
        this.ctx.lineWidth = 8;
        this.ctx.strokeStyle = '#D4AF37';
        this.ctx.stroke();
        this.ctx.lineWidth = 2;
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.stroke();
    }

    drawEmptyState() {
        this.ctx.beginPath();
        this.ctx.arc(this.centerX, this.centerY, this.radius, 0, 2 * Math.PI);
        this.ctx.fillStyle = '#111';
        this.ctx.fill();
        this.ctx.lineWidth = 4;
        this.ctx.strokeStyle = '#333';
        this.ctx.stroke();

        this.ctx.fillStyle = '#555';
        this.ctx.font = '20px "Outfit", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText("Empty Wheel", this.centerX, this.centerY - 20);
        this.ctx.font = '14px "Outfit", sans-serif';
        this.ctx.fillText("Add names in settings", this.centerX, this.centerY + 20);
    }

    startSpin() {
        if (this.isSpinning) return;
        this.isSpinning = true;

        const winnerIndex = Math.floor(Math.random() * this.participants.length);
        const segmentAngle = (2 * Math.PI) / this.participants.length;

        // Calculate Target
        const fullSpins = 5 + Math.floor(Math.random() * 5);
        let destRotation = - (Math.PI / 2) - (winnerIndex * segmentAngle) - segmentAngle / 2;
        destRotation += (Math.random() - 0.5) * (segmentAngle * 0.8);

        const startState = this.currentAngle;
        // Make sure we spin only forward
        // Add minimal spins to ensure positive delta if needed, but the formula below forces forward
        const finalAngle = startState + (Math.PI * 2 * 6) + (Math.random() * 2 * Math.PI);
        // Note: The physics in previous version was a bit loose, 
        // let's stick to the simpler robust landing logic we had:

        // We will animate to `finalAngle`

        const startTime = performance.now();
        const duration = this.config.spinDuration;

        const animate = (time) => {
            const elapsed = time - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 4);

            this.currentAngle = startState + (finalAngle - startState) * ease;
            this.draw();

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.isSpinning = false;
                this.resolveWinner(this.currentAngle);
            }
        };

        requestAnimationFrame(animate);
    }

    resolveWinner(finalAngle) {
        const twoPI = 2 * Math.PI;
        const pointerPos = -Math.PI / 2;
        let relativeAngle = (pointerPos - finalAngle) % twoPI;
        if (relativeAngle < 0) relativeAngle += twoPI;

        const arcSize = twoPI / this.participants.length;
        const winnerIndex = Math.floor(relativeAngle / arcSize);

        Utils.showWinnerModal(this.participants[winnerIndex]);
        Utils.triggerConfetti();
    }

    animateIdle() {
        if (this.isActive && !this.isSpinning) {
            this.currentAngle += 0.002;
            this.draw();
            requestAnimationFrame(() => this.animateIdle());
        } else if (this.isActive) {
            // Keep loop alive if spinning
            // (Spin loop handles itself, but if we finish spin, we need to restart idle)
            // Check is handled in startSpin completion
        }
    }
}

// ========================================
// SOLAR ORBIT SYSTEM
// ========================================
class SolarSystem {
    constructor() {
        this.container = document.getElementById('solarView');
        this.planetContainer = document.getElementById('planetContainer');
        this.sun = document.getElementById('sun');

        this.isActive = false;
        this.participants = [];
        this.activeElements = [];
        this.isSpinning = false;

        // Configuration
        this.maxVisiblePlanets = 12; // Increased slightly
        // 8 minutes = 480 seconds
        // 60 frames per second * 480 seconds = 28,800 frames per rotation
        // 2 * PI / 28800
        this.baseSpeed = (Math.PI * 2) / (60 * 480);
        this.speed = this.baseSpeed;
        this.currentOffset = 0;
    }

    activate(names) {
        this.isActive = true;
        this.container.classList.remove('hidden', 'fade-out', 'opacity-0');
        this.container.classList.add('fade-in');
        document.body.classList.add('theme-solar');

        this.setParticipants(names);

        // Critical: Wait for layout to settle before starting loop so measurements work
        requestAnimationFrame(() => {
            this.startIdleLoop();
        });
    }

    deactivate() {
        this.isActive = false;
        this.container.classList.remove('fade-in');
        this.container.classList.add('fade-out');
        this.container.classList.add('opacity-0');
        document.body.classList.remove('theme-solar');

        setTimeout(() => {
            if (!this.isActive) this.container.classList.add('hidden');
        }, 500);
    }

    setParticipants(names) {
        this.participants = names;
        this.renderInitialState();
    }

    renderInitialState() {
        this.planetContainer.innerHTML = '';
        this.activeElements = [];

        const count = Math.min(this.participants.length, this.maxVisiblePlanets);

        for (let i = 0; i < count; i++) {
            // Wrapper
            const planetWrapper = document.createElement('div');
            planetWrapper.className = 'planet';

            // Planet Body
            const typeId = Math.floor(Math.random() * 5) + 1;
            const planetBody = document.createElement('div');
            // Make planets slightly smaller to match the "minimal" request
            planetBody.className = `planet-body planet-type-${typeId} scale-75 md:scale-90`;

            // Ring decoration for some
            if (typeId === 3 || typeId === 4) {
                const ring = document.createElement('div');
                ring.className = 'planet-ring';
                planetBody.appendChild(ring);
            }

            // Label
            const label = document.createElement('div');
            label.className = 'planet-label';
            label.textContent = this.participants[i];

            planetWrapper.appendChild(planetBody);
            planetWrapper.appendChild(label);
            this.planetContainer.appendChild(planetWrapper);

            // Evenly distribute angles: 0 to 2PI
            const angle = (i / count) * Math.PI * 2;

            this.activeElements.push({
                el: planetWrapper,
                labelEl: label,
                bodyEl: planetBody,
                angle: angle,
                originalAngle: angle, // Store for reference
                nameIndex: i
            });
        }

        // Immediate position update
        this.updatePositions();
    }

    startIdleLoop() {
        if (!this.isActive) return;

        const loop = () => {
            if (!this.isActive) return;
            if (!this.isSpinning) {
                this.currentOffset += this.speed;
                this.updatePositions();
            }
            requestAnimationFrame(loop);
        };
        loop();
    }

    updatePositions() {
        const count = this.activeElements.length;
        if (count === 0) return;

        // Get the single orbit ring dimensions
        const orbitRing = document.getElementById('orbitRing');

        let rx, ry;

        if (orbitRing && orbitRing.offsetWidth > 0) {
            // Use 85% of the orbit ring's radius to place planets nicely ON the orbit line
            // This ensures planets are evenly distributed and well-positioned
            const ringRadius = orbitRing.offsetWidth / 2;
            rx = ringRadius * 0.85;
            ry = (orbitRing.offsetHeight / 2) * 0.85;
        } else {
            // Fallback
            const isMobile = window.innerWidth < 768;
            const baseRadius = isMobile ? window.innerWidth * 0.325 : 225;
            rx = baseRadius * 0.85;
            ry = rx; // Circular fallback
        }

        this.activeElements.forEach((item, index) => {
            const currentAngle = item.angle + this.currentOffset;

            // Calculate Position on circular/elliptical orbit
            const x = Math.cos(currentAngle) * rx;
            const y = Math.sin(currentAngle) * ry;

            // Z-Depth for layering
            const sinVal = Math.sin(currentAngle);
            const depth = (sinVal + 1) / 2; // 0 (back) -> 1 (front)

            // Subtle scale and opacity variation for depth
            const scale = 0.8 + (depth * 0.4); // 0.8 to 1.2
            const opacity = 0.7 + (depth * 0.3); // 0.7 to 1.0
            const zIndex = Math.floor(depth * 100);

            // Apply position relative to center (0,0)
            item.el.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
            item.el.style.zIndex = zIndex;
            item.el.style.opacity = opacity;
        });
    }

    startSpin() {
        if (this.isSpinning) return;
        this.isSpinning = true;

        const duration = 10000; // 10 Seconds
        const startTime = performance.now();

        // Play Spin Sound
        const spinAudio = document.getElementById('spinSound');
        if (spinAudio) {
            spinAudio.volume = 1.0; // High volume
            spinAudio.currentTime = 0;
            spinAudio.play().catch(e => console.log("Spin audio error:", e));
        }

        // Pick winner immediately
        const winnerIndex = Math.floor(Math.random() * this.participants.length);
        const winnerName = this.participants[winnerIndex];

        // Active Orbit Name Cycling Logic
        // We cycle names aggressively during high speed
        let nameCycleInterval = 0;
        const cycleSpeed = 50; // ms per name switch
        let lastCycle = 0;

        const animate = (time) => {
            const elapsed = time - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Phase Logic
            // 0 -> 0.2: Accelerate
            // 0.2 -> 0.7: High Speed & Blur
            // 0.7 -> 1.0: Decelerate & Land

            let speedMultiplier = 1;

            if (progress < 0.2) {
                // Acceleration
                speedMultiplier = 1 + (progress / 0.2) * 20;
            } else if (progress < 0.7) {
                // Top Speed - NO BLUR as per user request
                speedMultiplier = 21;
                // Rapidly swap names to simulate full list
                if (time - lastCycle > cycleSpeed) {
                    this.shuffleNames();
                    lastCycle = time;
                }
            } else {
                // Deceleration
                const decelProgress = (progress - 0.7) / 0.3;
                speedMultiplier = 21 * (1 - decelProgress);
            }

            // Move Planets
            // Move Planets
            this.currentOffset += (this.baseSpeed * speedMultiplier * 8); // Scaled speed for drama
            this.updatePositions();

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.finalizeSpin(winnerName);
            }
        };

        requestAnimationFrame(animate);
    }

    shuffleNames() {
        // Randomly assign names from the full list to visible planets
        // to give illusion of the whole galaxy spinning by
        this.activeElements.forEach(item => {
            const rand = Math.floor(Math.random() * this.participants.length);
            item.labelEl.innerText = this.participants[rand];
        });
    }

    finalizeSpin(winnerName) {
        this.isSpinning = false;

        // Stop Spin Sound
        const spinAudio = document.getElementById('spinSound');
        if (spinAudio) {
            spinAudio.pause();
            spinAudio.currentTime = 0;
        }

        // Find planet closest to center (angle closest to current front position)
        const bestPlanet = this.activeElements.reduce((prev, curr) => {
            const currSin = Math.sin(curr.angle + this.currentOffset);
            const prevSin = Math.sin(prev.angle + this.currentOffset);
            return currSin > prevSin ? curr : prev;
        });

        // Set Winner Name
        bestPlanet.labelEl.innerText = winnerName;
        bestPlanet.el.classList.add('winner');

        // Scale it in place at CENTER (0, 0) - don't move it down
        // This keeps the sun in the middle and winner centered
        bestPlanet.el.style.transition = 'all 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        bestPlanet.el.style.transform = `translate(0px, 0px) scale(1.8)`; // Centered and enlarged
        bestPlanet.el.style.zIndex = 1000;
        bestPlanet.el.style.opacity = '1';

        // Fade out others
        this.activeElements.forEach(p => {
            if (p !== bestPlanet) p.el.style.opacity = '0';
        });

        setTimeout(() => {
            Utils.showWinnerModal(winnerName);
            Utils.triggerConfetti();
        }, 600);
    }
}


// ========================================
// APP CONTROLLER
// ========================================
class AppController {
    constructor() {
        this.participants = [];
        this.mode = 'WHEEL'; // 'WHEEL' or 'SOLAR'

        this.wheelSystem = new WheelSystem();
        this.solarSystem = new SolarSystem();

        this.initUI();

        // Start with Wheel
        this.wheelSystem.activate(this.participants);
    }

    initUI() {
        // Global UI Elements
        this.modal = document.getElementById('settingsModal');
        this.textarea = document.getElementById('namesInput');
        this.resultModal = document.getElementById('resultModal');
        this.spinBtn = document.getElementById('spinBtn');
        this.toggleBtn = document.getElementById('viewToggleBtn');

        // Inputs
        document.getElementById('saveNamesBtn').onclick = () => this.saveNames();
        this.spinBtn.onclick = () => this.spin();
        document.getElementById('closeResultBtn').onclick = () => this.resetGame();

        // Modals
        document.getElementById('settingsBtn').onclick = () => this.openSettings();
        document.getElementById('closeSettingsBtn').onclick = () => this.closeSettings();
        document.getElementById('modalBackdrop').onclick = () => this.closeSettings();
        document.getElementById('clearNamesBtn').onclick = () => this.clearNames();

        this.textarea.addEventListener('input', (e) => {
            const lines = e.target.value.split('\n').filter(l => l.trim());
            document.getElementById('participantCount').innerText = lines.length;
        });

        // Toggle Mode
        this.toggleBtn.onclick = () => this.toggleMode();
    }

    toggleMode() {
        if (this.spinBtn.disabled && this.participants.length >= 2) return; // Prevent toggle during spin? No, spinBtn disabled checks validation.

        if (this.mode === 'WHEEL') {
            this.mode = 'SOLAR';
            this.wheelSystem.deactivate();
            this.solarSystem.activate(this.participants);

            document.getElementById('iconWheel').classList.add('hidden');
            document.getElementById('iconSolar').classList.remove('hidden');
        } else {
            this.mode = 'WHEEL';
            this.solarSystem.deactivate();
            this.wheelSystem.activate(this.participants);

            document.getElementById('iconSolar').classList.add('hidden');
            document.getElementById('iconWheel').classList.remove('hidden');
        }
    }

    setParticipants(names) {
        this.participants = names;

        if (this.mode === 'WHEEL') this.wheelSystem.setParticipants(names);
        else this.solarSystem.setParticipants(names);

        this.updateButtons();
    }

    updateButtons() {
        if (this.participants.length < 2) {
            this.spinBtn.disabled = true;
            this.spinBtn.classList.add('opacity-50');
            document.getElementById('winnerDisplay').style.opacity = '1';
        } else {
            this.spinBtn.disabled = false;
            this.spinBtn.classList.remove('opacity-50');
            document.getElementById('winnerDisplay').style.opacity = '0';
        }
    }

    spin() {
        if (this.participants.length < 2) return;

        // Hide spin button during spin
        this.spinBtn.classList.add('opacity-0', 'pointer-events-none');

        if (this.mode === 'WHEEL') this.wheelSystem.startSpin();
        else this.solarSystem.startSpin();
    }

    resetGame() {
        this.resultModal.classList.remove('modal-active');
        this.resultModal.classList.add('opacity-0');

        // Show spin button again
        this.spinBtn.classList.remove('opacity-0', 'pointer-events-none');

        // Reset Visuals
        if (this.mode === 'SOLAR') {
            // Re-render solar system to clear winner state
            this.solarSystem.renderInitialState();
        }
    }

    // Modal Helpers
    openSettings() {
        this.modal.classList.remove('hidden');
        document.getElementById('modalBackdrop').classList.remove('hidden');
    }

    closeSettings() {
        this.modal.classList.add('hidden');
        // Ensure backdrop is also handled if it was manipulated independently
        const backdrop = document.getElementById('modalBackdrop');
        if (backdrop) backdrop.classList.add('hidden');
    }

    saveNames() {
        try {
            const text = this.textarea.value;
            const names = text.split('\n').map(n => n.trim()).filter(n => n.length > 0);
            this.setParticipants(names);
        } catch (e) {
            console.error("Error updating names:", e);
        } finally {
            this.closeSettings();
        }
    }

    clearNames() {
        this.textarea.value = '';
        document.getElementById('participantCount').innerText = '0';
    }
}

// Start App
const app = new AppController();
