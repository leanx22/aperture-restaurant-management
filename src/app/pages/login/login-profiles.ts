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
    email: 'admin@gmail.com',
    name: 'Vera Castillo',
    username: 'Vera_admin',
    pass: 'Aperture2026!',
    displayName: 'Dueño',
    initials: 'DU',
    imagePath: 'assets/avatars/admin.jpg',
    variant: 'photo',
    selected: false
  },
  {
    email: 'supervisor@gmail.com',
    name: 'Gonzalo',
    username: 'Gonza_sup',
    pass: 'Aperture2026!',
    displayName: 'Supervisor',
    initials: 'SU',
    imagePath: 'assets/avatars/supervisor.jpg',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cliente@gmail.com',
    name: 'Mariano',
    username: 'Mariano',
    pass: 'Aperture2026!',
    displayName: 'Cliente',
    initials: 'CL',
    imagePath: 'assets/avatars/cliente.jpg',
    variant: 'photo',
    selected: false
  },
  {
    email: 'mozo@gmail.com',
    name: 'Joaquin',
    username: 'Joaco_mozo',
    pass: 'Aperture2026!',
    displayName: 'Mozo',
    initials: 'MO',
    imagePath: 'assets/avatars/mozo.png',
    variant: 'photo',
    selected: false
  },
  {
    email: 'metre@gmail.com',
    name: 'Ezequiel',
    username: 'Eze_metre',
    pass: 'Aperture2026!',
    displayName: 'Metre',
    initials: 'ME',
    imagePath: 'assets/avatars/metre.jpg',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cantinero@gmail.com',
    name: 'Jeremías',
    username: 'Jere_bebidas',
    pass: 'Aperture2026!',
    displayName: 'Cantinero',
    initials: 'CN',
    imagePath: 'assets/avatars/cantinero.jpg',
    variant: 'photo',
    selected: false
  },
  {
    email: 'cocinero@gmail.com',
    name: 'Martin',
    username: 'Martin_cocina',
    pass: '123456',
    displayName: 'Cocinero',
    initials: 'MG',
    imagePath: 'assets/avatars/cocinero.jpg',
    variant: 'photo',
    selected: false
  }
];


