export const CONFIG = {
  canvas: {
    width: 960,
    height: 540,
    backgroundColor: '#141926',
  },
  loop: {
    maxDeltaTime: 0.05, // Clamp dt to 50ms to prevent tunneling on tab switch
  },
  player: {
    width: 28,
    height: 28,
    walkSpeed: 185,
    runSpeed: 295,
    acceleration: 1800,
    friction: 1600,
    disguises: {
      1: {
        id: 'agent',
        name: 'AGENT',
        suit: '#3b82f6',
        trim: '#1e3a8a',
        hat: 'visor',
        hatColor: '#0f172a',
        restrictedAccess: false,
      },
      2: {
        id: 'guard',
        name: 'GUARD',
        suit: '#0d9488',
        trim: '#115e59',
        hat: 'cap',
        hatColor: '#0f766e',
        restrictedAccess: true,
      },
      3: {
        id: 'tech',
        name: 'TECHNICIAN',
        suit: '#f59e0b',
        trim: '#b45309',
        hat: 'hardhat',
        hatColor: '#facc15',
        restrictedAccess: true,
      },
    },
  },
  grid: {
    size: 40,
    color: 'rgba(255, 255, 255, 0.04)',
  },
};
