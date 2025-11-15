# FORZAA - Ultimate Racing Experience

A high-performance 3D racing game built with Three.js and Cannon.js physics engine, featuring realistic car physics, AI opponents, and immersive gameplay.

## Features

### Core Gameplay
- **Realistic Physics**: Advanced vehicle physics with suspension, traction control, and realistic handling
- **AI Opponents**: Race against 4 intelligent AI drivers with varied skill levels
- **3-Lap Racing**: Complete 3 laps around a figure-8 circuit to win
- **Checkpoint System**: Progress tracking with 8 checkpoints per lap

### Graphics & Visuals
- **Beautiful 3D Environment**: Detailed race track with barriers, grandstands, trees, and buildings
- **Particle Effects**: Dynamic dust clouds, tire smoke when drifting
- **Multiple Camera Modes**: Follow camera, chase camera, and cockpit view
- **Day Scene**: Bright outdoor environment with realistic lighting and shadows

### User Interface
- **Speedometer**: Real-time speed display in KM/H
- **RPM Gauge**: Engine RPM indicator
- **Gear Indicator**: Current gear display (N, R, B, 1-6)
- **Lap Timer**: Precise lap time tracking
- **Position Tracker**: Current race position (1st-5th)
- **Minimap**: Bird's-eye view of track and opponent positions
- **Boost Bar**: Visual boost energy indicator

### Controls
- **W / ↑** - Accelerate
- **S / ↓** - Brake / Reverse
- **A / ←** - Turn Left
- **D / →** - Turn Right
- **SPACE** - Handbrake (for drifting)
- **SHIFT** - Nitro Boost
- **C** - Change Camera View
- **R** - Reset Car Position

### Audio
- **Engine Sounds**: Dynamic engine audio that responds to speed and RPM
- **Race Ambiance**: Countdown beeps and lap completion sounds
- **Synthesized Audio**: Procedurally generated sound effects using Web Audio API

## Installation

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd forzaa
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:3000`

## Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
forzaa/
├── src/
│   ├── main.js           # Main game engine and loop
│   ├── Car.js            # Player car with physics
│   ├── AIOpponent.js     # AI opponent logic
│   ├── Track.js          # Race track and environment
│   ├── ParticleSystem.js # Visual effects
│   └── AudioManager.js   # Sound system
├── index.html            # Game UI and HUD
├── package.json          # Dependencies
├── vite.config.js        # Vite configuration
└── README.md            # This file
```

## Gameplay Tips

1. **Master the Handbrake**: Use SPACE to drift around tight corners. Drifting reduces rear wheel traction for spectacular slides.

2. **Manage Your Boost**: The SHIFT key provides a speed boost, but the boost bar depletes quickly. Use it strategically on straightaways.

3. **Choose Your Camera**: Press C to cycle through camera views. The cockpit view offers the most immersive experience.

4. **Learn the Track**: The figure-8 track has a challenging center intersection. Time your approach carefully.

5. **Watch Your Position**: Keep an eye on the minimap to track opponent positions and plan your racing line.

## Technical Details

### Physics Engine
- **Cannon.js**: Realistic rigid body physics
- **Raycast Vehicle**: Suspension simulation with customizable parameters
- **Dynamic Friction**: Different friction values for normal driving vs. drifting

### Rendering
- **Three.js**: WebGL-based 3D rendering
- **Shadow Mapping**: Real-time shadows for enhanced realism
- **Fog Effects**: Distance fog for atmospheric depth

### Performance
- **Optimized Particle System**: Limited particle count for smooth performance
- **Efficient Physics**: Optimized collision detection and physics stepping
- **60 FPS Target**: Designed to run smoothly on modern hardware

## Browser Compatibility

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**Note**: WebGL and Web Audio API support required.

## Known Limitations

- No multiplayer support (single-player only)
- Audio is synthesized (no recorded engine samples)
- Limited to keyboard controls (gamepad support not fully implemented)

## Future Enhancements

- [ ] Multiple tracks
- [ ] More car models with different handling characteristics
- [ ] Time trial mode
- [ ] Ghost racing (race against your best lap)
- [ ] Weather effects (rain, night mode)
- [ ] Damage system
- [ ] More realistic car models
- [ ] Recorded engine audio samples

## Credits

Built with:
- [Three.js](https://threejs.org/) - 3D graphics library
- [Cannon.js](https://github.com/pmndrs/cannon-es) - Physics engine
- [Vite](https://vitejs.dev/) - Build tool

## License

MIT License - feel free to use and modify!

---

**Have fun racing! Try to beat your best lap time!**
