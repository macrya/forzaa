# Button Communication System

## Overview

This document describes the comprehensive button communication system implemented for the FORZAA racing game. The system provides a decoupled, event-driven architecture for managing all UI button interactions.

## Architecture

### 1. EventBus (`src/EventBus.js`)

A centralized event system that enables decoupled communication between components:

**Features:**
- Subscribe/unsubscribe to events with `on()` and `off()`
- One-time event listeners with `once()`
- Event emission with `emit()`
- Error handling for listener callbacks
- Listener count tracking

**Usage Example:**
```javascript
const eventBus = new EventBus();

// Subscribe to an event
eventBus.on('game:start', (data) => {
    console.log('Game started!', data);
});

// Emit an event
eventBus.emit('game:start', { timestamp: Date.now() });
```

### 2. ButtonManager (`src/ButtonManager.js`)

Manages all game buttons and their communication:

**Features:**
- Button registration and configuration
- State management (enabled, disabled, active, loading)
- Visual feedback (click animations, state-based styling)
- Automatic event emission through EventBus
- Button visibility control (show/hide)
- Button text updates
- Accessibility support (ARIA attributes)

**Usage Example:**
```javascript
const buttonManager = new ButtonManager(eventBus);

// Register a button
buttonManager.registerButton('startButton', {
    event: 'game:start',
    enabled: true
});

// Control button state
buttonManager.disable('startButton');
buttonManager.enable('startButton');
buttonManager.hide('startButton');
buttonManager.show('startButton');
```

## Implemented Buttons

### Menu Buttons
1. **START RACE** (`startButton`)
   - Event: `game:start`
   - Starts the race countdown and gameplay

2. **CONTROLS** (`instructionsButton`)
   - Event: `game:showInstructions`
   - Displays game controls in an alert

### Game Control Buttons
3. **PAUSE** (`pauseButton`)
   - Event: `game:pause`
   - Pauses the game when racing
   - Hidden when not racing

4. **RESUME** (`resumeButton`)
   - Event: `game:resume`
   - Resumes the game from pause
   - Visible only when paused

5. **RESTART** (`restartButton`)
   - Event: `game:restart`
   - Restarts the race
   - Enabled during racing and after finishing

### Pause Menu Buttons
6. **RESUME** (`resumeMenuButton`)
   - Event: `game:resume`
   - Resumes game from pause menu

7. **RESTART** (`restartMenuButton`)
   - Event: `game:restart`
   - Restarts race from pause menu

8. **QUIT TO MENU** (`quitButton`)
   - Event: `game:quit`
   - Returns to main menu

## Event Flow

### Button Click Flow
```
User clicks button
    ↓
ButtonManager.handleClick()
    ↓
Execute onClick callback (if provided)
    ↓
Emit specific button event (e.g., 'game:start')
    ↓
Emit generic 'button:click' event
    ↓
Game responds to event
    ↓
Update game state
    ↓
Emit 'game:stateChanged' event
    ↓
ButtonManager updates button states
```

### Game State Changes

The system responds to game state changes and updates button availability:

**Menu State:**
- START RACE: Enabled
- CONTROLS: Enabled
- Game controls: Hidden

**Countdown State:**
- All buttons: Disabled

**Racing State:**
- PAUSE: Enabled, visible
- RESTART: Enabled, visible
- Menu buttons: Disabled

**Paused State:**
- RESUME: Enabled, visible
- RESTART: Enabled
- PAUSE: Hidden

**Finished State:**
- RESTART: Enabled
- Other controls: Disabled

## Key Features

### 1. Decoupled Architecture
Buttons don't directly call game methods. Instead, they emit events that the game listens for, making the code more maintainable and testable.

### 2. State Management
Buttons automatically update their visual state based on the game state, preventing invalid actions.

### 3. Visual Feedback
- Hover effects
- Click animations
- State-based styling (enabled/disabled)
- Smooth transitions

### 4. Accessibility
- Proper ARIA attributes
- Keyboard navigation support
- Disabled state handling

### 5. Extensibility
Easy to add new buttons:
```javascript
// 1. Add button to HTML
<button class="control-button" id="newButton">NEW</button>

// 2. Register button
buttonManager.registerButton('newButton', {
    event: 'game:newAction'
});

// 3. Listen for event
eventBus.on('game:newAction', () => {
    // Handle action
});
```

## Event Reference

### Game Events
- `game:start` - Start the race
- `game:showInstructions` - Show controls
- `game:pause` - Pause the game
- `game:resume` - Resume from pause
- `game:restart` - Restart the race
- `game:quit` - Quit to menu
- `game:stateChanged` - Game state changed

### Button Events
- `button:click` - Any button clicked
- `button:stateChanged` - Button state changed
- `button:visibility` - Button visibility changed

## CSS Classes

### Button States
- `.enabled` - Button is enabled and clickable
- `.disabled` - Button is disabled
- `.active` - Button is in active state
- `.clicked` - Temporary animation class

### Styling
All buttons follow the game's neon theme with:
- Glow effects
- Smooth transitions
- Hover animations
- Click feedback

## Keyboard Shortcuts

- **ESC** - Pause game (when racing)
- All other controls work through dedicated buttons

## Testing

To test the button communication system:

1. **Menu Screen:**
   - Click START RACE - should start countdown
   - Click CONTROLS - should show instructions

2. **During Race:**
   - Click PAUSE - should pause game and show pause menu
   - Press ESC - should also pause game
   - Click RESTART - should reload game

3. **Pause Menu:**
   - Click RESUME - should resume racing
   - Click RESTART - should restart race
   - Click QUIT TO MENU - should return to menu

4. **State Transitions:**
   - Verify buttons enable/disable correctly
   - Check button visibility changes
   - Confirm animations play on click

## Console Logging

The system logs button interactions for debugging:
```
Button clicked: startButton (event: game:start)
Game paused
Game resumed
Restarting race...
```

## Future Enhancements

Potential additions to the button system:
1. Settings button for audio/graphics controls
2. Leaderboard button
3. Time trial mode button
4. Car selection buttons
5. Track selection buttons
6. Sound effect triggers on button interactions
7. Button tooltips
8. Confirmation dialogs for destructive actions
