/** Company facts. The only place to change them. */
export const site = {
  name: 'Mitsuki Crop Energy',
  shortName: 'Mitsuki',
  tagline: 'Growing Strong',
  description:
    'Mitsuki Crop Energy supplies crop nutrition for fruits, vegetables, field crops and nurseries from Jamnagar, Gujarat, India.',
  since: 1976,
  address: {
    lines: ['Resident Zone, H/746, GJ\u00a0SH\u00a027', 'GIDC Phase-2, Dared', 'Jamnagar, Gujarat 361004', 'India'],
    street: 'Resident Zone, H/746, GJ SH 27, GIDC Phase-2, Dared',
    locality: 'Jamnagar',
    region: 'Gujarat',
    postalCode: '361004',
    country: 'IN',
  },
  phone: { display: '+91 84879 29208', tel: '+918487929208', whatsapp: '918487929208' },
  email: 'mitsukicrop@gmail.com',
  instagram: { handle: '@mitsukicrop.in', url: 'https://www.instagram.com/mitsukicrop.in' },
  amazon: 'https://www.amazon.in/stores/MitsukiCropEnergy/page/1672BDCF-DCC5-4D67-9D5C-AD57FBB238A3',
  mapQuery: 'GIDC Phase-2 Dared Jamnagar Gujarat 361004',
} as const;

export const nav = [
  { label: 'Products', href: '/products/' },
  { label: 'About', href: '/about/' },
  { label: 'Field notes', href: '/notes/' },
  { label: 'Contact', href: '/contact/' },
] as const;

export const whatsappLink = (text?: string) =>
  `https://wa.me/${site.phone.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.mapQuery)}`;
export const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`;
