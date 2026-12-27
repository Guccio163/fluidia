export const sources = {
  pour: require('../../assets/sounds/pour.wav'),
  select: require('../../assets/sounds/select.wav'),
  error: require('../../assets/sounds/error.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  win: require('../../assets/sounds/win.wav'),
};
export type Sound = keyof typeof sources;
