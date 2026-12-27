export const color = {
  bgTop: '#1C1440',
  bgBottom: '#0A0A1C',
  panel: '#241C4F',
  panelEdge: '#3D3278',
  text: '#F6F2FF',
  muted: '#B0A6D6',
  accent: '#FFC94A',
  accentText: '#2A1B00',
  hard: '#FF7A3D',
  expert: '#FF4D7A',
  glass: '#C9D4FF',
};

export const font = {
  regular: 'Baloo2_500Medium',
  bold: 'Baloo2_700Bold',
  heavy: 'Baloo2_800ExtraBold',
};

/** Kolory cieczy, od najłatwiejszych do odróżnienia. [główny, jaśniejsza powierzchnia] */
export const LIQUIDS: [string, string][] = [
  ['#F5384F', '#FF7584'],
  ['#2478FF', '#6BA6FF'],
  ['#FFCB2E', '#FFE27F'],
  ['#1FB862', '#5EDD95'],
  ['#9A4DFF', '#BF8EFF'],
  ['#FF8420', '#FFAC68'],
  ['#FF8FD0', '#FFBDE3'],
  ['#1FD3E0', '#7FEFF6'],
  ['#9A5B32', '#C58A60'],
  ['#B4F03C', '#D5FA8C'],
  ['#EDF1FA', '#FFFFFF'],
  ['#64748F', '#8F9DB6'],
];
export const HIDDEN: [string, string] = ['#3A3363', '#4D4580'];

/** Symbole dla daltonistów, w polu 24x24, w tej samej kolejności co LIQUIDS. */
export const SYMBOLS = [
  'M12 4a8 8 0 1 0 0 16a8 8 0 0 0 0-16z',
  'M12 4l9 16H3z',
  'M5 5h14v14H5z',
  'M12 2l8 10l-8 10l-8-10z',
  'M12 2l3 7l7 .6l-5.300 4.700l1.700 7.200l-6.400-4l-6.400 4l1.700-7.200L2 9.600L9 9z',
  'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  'M12 21C4 15 2 11 3.500 7.500C5.500 3.500 10 4 12 8c2-4 6.500-4.500 8.500-.5C22 11 20 15 12 21z',
  'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13z',
  'M7 3h10l5 9l-5 9H7l-5-9z',
  'M16 3a9 9 0 1 0 5 13A8 8 0 0 1 16 3z',
  'M4 5h16v4H4zM4 15h16v4H4z',
  'M6 3l6 6l6-6l3 3l-6 6l6 6l-3 3l-6-6l-6 6l-3-3l6-6l-6-6z',
];
