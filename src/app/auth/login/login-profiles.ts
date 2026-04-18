export type QuickProfile = {
  email: string;
  name: string;
  username: string;
  pass: string;
  displayName: string;
  initials: string;
  imagePath?: string;
  variant: 'photo' | 'guest';
  selected: boolean;
};

export const LOGIN_QUICK_PROFILES: QuickProfile[] = [
  {
    email: 'staff@aperture.com',
    name: 'Admin01',
    username: 'admin01',
    pass: 'Aperture2026!',
    displayName: 'Personal',
    initials: 'PE',
    imagePath: 'assets/avatars/staff_avatar.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cliente@aperture.com',
    name: 'Admin02',
    username: 'admin2',
    pass: 'Aperture2026!',
    displayName: 'Cliente registrado',
    initials: 'CR',
    imagePath: 'assets/avatars/client_avatar.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'invitado@aperture.com',
    name: 'Admin03',
    username: 'admin3',
    pass: 'Aperture2026!',
    displayName: 'Cliente anónimo',
    initials: 'CA',
    variant: 'guest',
    selected: true
  }
];
