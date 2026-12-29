/** Everything here is invented for the demo. No real people or vehicles. */
export interface DemoDriver {
  readonly firstName: string;
  readonly fullName: string;
  readonly initials: string;
  readonly rating: string;
}

export const DEMO_DRIVERS: readonly DemoDriver[] = [
  {
    firstName: 'Hamza',
    fullName: 'Hamza Raza',
    initials: 'HR',
    rating: '4.8',
  },
  {
    firstName: 'Bilal',
    fullName: 'Bilal Ahmed',
    initials: 'BA',
    rating: '4.9',
  },
  { firstName: 'Sana', fullName: 'Sana Iqbal', initials: 'SI', rating: '4.9' },
  {
    firstName: 'Imran',
    fullName: 'Imran Shah',
    initials: 'IS',
    rating: '4.7',
  },
];

export const DEMO_PLATES = {
  bike: ['KHI-264', 'KHI-482', 'KHI-731', 'KHI-915'],
  car: ['BDM-264', 'BKR-482', 'BLP-731', 'BHN-915'],
} as const;

export const DEMO_PINS = ['2684', '4827', '3916', '7350'] as const;
