/**
 * ButtonManager - Manages all game buttons and their communication
 * Handles button states, events, and visual feedback
 */
export class ButtonManager {
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.buttons = new Map();
        this.buttonStates = new Map();
    }

    /**
     * Register a button with the manager
     * @param {string} id - Button element ID
     * @param {Object} config - Button configuration
     */
    registerButton(id, config = {}) {
        const button = document.getElementById(id);

        if (!button) {
            console.warn(`Button with id "${id}" not found`);
            return;
        }

        const buttonConfig = {
            element: button,
            event: config.event || id,
            enabled: config.enabled !== false,
            onClick: config.onClick || null,
            states: config.states || ['enabled', 'disabled'],
            ...config
        };

        this.buttons.set(id, buttonConfig);
        this.buttonStates.set(id, buttonConfig.enabled ? 'enabled' : 'disabled');

        // Set up click handler
        button.addEventListener('click', (e) => this.handleClick(id, e));

        // Initialize button state
        this.updateButtonState(id);
    }

    /**
     * Handle button click
     * @param {string} id - Button ID
     * @param {Event} event - Click event
     */
    handleClick(id, event) {
        const config = this.buttons.get(id);

        if (!config) return;

        const state = this.buttonStates.get(id);

        // Don't handle clicks for disabled buttons
        if (state === 'disabled') {
            event.preventDefault();
            return;
        }

        // Add click animation
        this.addClickAnimation(config.element);

        // Execute custom onClick handler if provided
        if (config.onClick) {
            config.onClick(event);
        }

        // Emit event through EventBus
        this.eventBus.emit(config.event, {
            buttonId: id,
            timestamp: Date.now(),
            element: config.element
        });

        // Emit generic button click event
        this.eventBus.emit('button:click', {
            buttonId: id,
            event: config.event
        });
    }

    /**
     * Set button state
     * @param {string} id - Button ID
     * @param {string} state - New state
     */
    setState(id, state) {
        if (!this.buttons.has(id)) {
            console.warn(`Button "${id}" not registered`);
            return;
        }

        this.buttonStates.set(id, state);
        this.updateButtonState(id);

        // Emit state change event
        this.eventBus.emit('button:stateChanged', {
            buttonId: id,
            state: state
        });
    }

    /**
     * Enable a button
     * @param {string} id - Button ID
     */
    enable(id) {
        this.setState(id, 'enabled');
    }

    /**
     * Disable a button
     * @param {string} id - Button ID
     */
    disable(id) {
        this.setState(id, 'disabled');
    }

    /**
     * Toggle button enabled/disabled
     * @param {string} id - Button ID
     */
    toggle(id) {
        const state = this.buttonStates.get(id);
        this.setState(id, state === 'enabled' ? 'disabled' : 'enabled');
    }

    /**
     * Update button visual state
     * @param {string} id - Button ID
     */
    updateButtonState(id) {
        const config = this.buttons.get(id);
        const state = this.buttonStates.get(id);

        if (!config) return;

        const button = config.element;

        // Update disabled attribute
        button.disabled = (state === 'disabled');

        // Update CSS classes
        button.classList.remove('enabled', 'disabled', 'active', 'loading');
        button.classList.add(state);

        // Update aria attributes for accessibility
        button.setAttribute('aria-disabled', state === 'disabled');
    }

    /**
     * Add click animation to button
     * @param {HTMLElement} button - Button element
     */
    addClickAnimation(button) {
        button.classList.add('clicked');

        setTimeout(() => {
            button.classList.remove('clicked');
        }, 200);
    }

    /**
     * Show button
     * @param {string} id - Button ID
     */
    show(id) {
        const config = this.buttons.get(id);
        if (config) {
            config.element.style.display = '';
            this.eventBus.emit('button:visibility', {
                buttonId: id,
                visible: true
            });
        }
    }

    /**
     * Hide button
     * @param {string} id - Button ID
     */
    hide(id) {
        const config = this.buttons.get(id);
        if (config) {
            config.element.style.display = 'none';
            this.eventBus.emit('button:visibility', {
                buttonId: id,
                visible: false
            });
        }
    }

    /**
     * Update button text
     * @param {string} id - Button ID
     * @param {string} text - New text
     */
    setText(id, text) {
        const config = this.buttons.get(id);
        if (config) {
            config.element.textContent = text;
        }
    }

    /**
     * Get button state
     * @param {string} id - Button ID
     * @returns {string} Current state
     */
    getState(id) {
        return this.buttonStates.get(id);
    }

    /**
     * Check if button is enabled
     * @param {string} id - Button ID
     * @returns {boolean} True if enabled
     */
    isEnabled(id) {
        return this.buttonStates.get(id) === 'enabled';
    }

    /**
     * Unregister a button
     * @param {string} id - Button ID
     */
    unregisterButton(id) {
        this.buttons.delete(id);
        this.buttonStates.delete(id);
    }

    /**
     * Unregister all buttons
     */
    clear() {
        this.buttons.clear();
        this.buttonStates.clear();
    }
}
