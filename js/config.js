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
    speed: 240, // pixels per second
    colors: {
      default: '#4f8cff',
      disguised: '#38c172',
    },
  },
  grid: {
    size: 40,
    color: 'rgba(255, 255, 255, 0.04)',
  },
};
