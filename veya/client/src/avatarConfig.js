// شخصيات جاهزة قابلة للاختيار. الألوان تصف مظهر الشخصية الافتراضية فقط.
export const AVATARS = [
  { id: 'sage', label: 'Sage', skin: '#d9a982', hair: '#49352d', outfit: '#879b86', style: 'short' },
  { id: 'cocoa', label: 'Cocoa', skin: '#8d5b43', hair: '#211d1a', outfit: '#b98267', style: 'curly' },
  { id: 'amber', label: 'Amber', skin: '#efc6a0', hair: '#9a623c', outfit: '#c7a96b', style: 'long' },
  { id: 'noor', label: 'Noor', skin: '#bd8060', hair: '#29212a', outfit: '#9c91b1', style: 'long' },
  { id: 'sky', label: 'Sky', skin: '#e2b995', hair: '#4b4038', outfit: '#7f9fa3', style: 'curly' },
  { id: 'olive', label: 'Olive', skin: '#a96f51', hair: '#342820', outfit: '#a5a96e', style: 'short' },
];
export const SESSION_TYPES = [
  { id: 'lesson', label: 'درس / Classroom', hint: 'مقاعد باتجاه المدرّس ومساحة للشرح' },
  { id: 'work', label: 'اجتماع عمل', hint: 'طاولة تعاونية وترتيب متوازن' },
  { id: 'gossip', label: 'Gossip / دردشة', hint: 'جلسة مريحة وغير رسمية' },
  { id: 'interview', label: 'مقابلة عمل', hint: 'مقعدان متقابلان وتركيز على المتحدث' },
  { id: 'debate', label: 'مناظرة', hint: 'مجموعتان متقابلتان' },
  { id: 'roundtable', label: 'نقاش مفتوح', hint: 'حلقة نقاش حول مركز واحد' },
  { id: 'panel', label: 'Panel Discussion', hint: 'متحدثون في الأمام وجمهور أمامهم' },
];
export const avatarById = id => AVATARS.find(a => a.id === id) || AVATARS[0];
