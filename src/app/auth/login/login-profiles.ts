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
    email: 'admin1@email.com',
    name: 'Admin01',
    username: 'admin01',
    pass: '123',
    displayName: 'Staff',
    initials: 'ST',
    imagePath: 'assets/avatars/staff_avatar.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'client01@email.com',
    name: 'Cliente01',
    username: 'cliente01',
    pass: 'client123',
    displayName: 'Cliente',
    initials: 'CL',
    imagePath: 'assets/avatars/client_avatar.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'invitado@aperture.com',
    name: 'Admin03',
    username: 'admin3',
    pass: 'Aperture2026!',
    displayName: 'Invitado',
    initials: 'IN',
    variant: 'guest',
    selected: true
  }
];
