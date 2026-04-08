export type QuickProfile = {
  email: string;
  name: string;
  username: string;
  pass: string;
  displayName: string;
  initials: string;
  imagePath?: string;
  variant: 'photo' | 'guest';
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
    variant: 'photo'
  },
  {
    email: 'admin2@email.com',
    name: 'Admin02',
    username: 'admin2',
    pass: '123',
    displayName: 'Cliente',
    initials: 'CL',
    imagePath: 'assets/avatars/client_avatar.png',
    variant: 'photo'
  },
  {
    email: 'admin3@email.com',
    name: 'Admin03',
    username: 'admin3',
    pass: '123',
    displayName: 'Invitado',
    initials: 'IN',
    variant: 'guest'
  }
];
