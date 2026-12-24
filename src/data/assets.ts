export const BRAND_ASSETS = {
  dawnValleyHero: '/src/assets/images/dawn_valley_hero_1798071849532.jpg',
  avatarBoy: '/src/assets/images/avatar_boy_1798071849718.jpg',
  avatarGirlLoose: '/src/assets/images/avatar_girl_loose_1798071849879.jpg',
  avatarGirlHijab: '/src/assets/images/avatar_girl_hijab_1798071850190.jpg',
  labFlasksTitration: '/src/assets/images/lab_flasks_titration_1798071850927.jpg',
  labPhTubes: '/src/assets/images/lab_ph_tubes_1798071850725.jpg',
} as const;

export const AVATAR_PRESETS = [
  { id: 'boy' as const, label: 'Yigit', src: BRAND_ASSETS.avatarBoy },
  { id: 'girl_loose' as const, label: 'Sochi yoyilgan qiz', src: BRAND_ASSETS.avatarGirlLoose },
  { id: 'girl_hijab' as const, label: 'Ro‘molli qiz', src: BRAND_ASSETS.avatarGirlHijab },
];
