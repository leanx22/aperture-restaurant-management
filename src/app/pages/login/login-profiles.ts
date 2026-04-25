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
    email: 'duenio@gmail.com',
    name: 'Duenio',
    username: 'duenio',
    pass: 'Aperture2026!',
    displayName: 'Dueño',
    initials: 'DU',
    imagePath: 'assets/avatars/staff_dueño.webp',
    variant: 'photo',
    selected: false
  },
  {
    email: 'supervisor@gmail.com',
    name: 'Supervisor',
    username: 'supervisor',
    pass: 'Aperture2026!',
    displayName: 'Supervisor',
    initials: 'SU',
    imagePath: 'assets/avatars/staff_supervisor.webp',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cliente_anonimo@gmail.com',
    name: 'ClienteAnonimo',
    username: 'cliente_anonimo',
    pass: 'Aperture2026!',
    displayName: 'Cliente anónimo',
    initials: 'CA',
    variant: 'guest',
    selected: false
  },
  {
    email: 'cliente_registrado@gmail.com',
    name: 'ClienteRegistrado',
    username: 'cliente_registrado',
    pass: 'Aperture2026!',
    displayName: 'Cliente registrado',
    initials: 'CR',
    imagePath: 'assets/avatars/client_avatar.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'mozo@gmail.com',
    name: 'Mozo',
    username: 'mozo',
    pass: 'Aperture2026!',
    displayName: 'Mozo',
    initials: 'MO',
    imagePath: 'assets/avatars/staff_mesero.webp',
    variant: 'photo',
    selected: false
  },
  {
    email: 'metre@gmail.com',
    name: 'Metre',
    username: 'metre',
    pass: 'Aperture2026!',
    displayName: 'Metré',
    initials: 'ME',
    imagePath: 'assets/avatars/staff_metre.webp',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cantinero@gmail.com',
    name: 'Cantinero',
    username: 'cantinero',
    pass: 'Aperture2026!',
    displayName: 'Cantinero',
    initials: 'CN',
    imagePath: 'assets/avatars/stapp_cantinero.webp',
    variant: 'photo',
    selected: false
  },
  {
    email: 'martin.garcia.cocinero@gmail.com',
    name: 'Martin',
    username: 'Garcia',
    pass: '123456',
    displayName: 'Cocinero',
    initials: 'MG',
    imagePath: 'assets/avatars/staff_cocinero.webp',
    variant: 'photo',
    selected: false
  }
];


