export type Car = {
  id: string; slug: string; brand: string; name: string; image: string;
  gallery: string[]; description: string; price: string; duration: string;
  compatibility: string; features: string[];
};
export type Service = { id: string; title: string; description: string; icon: string };
export type Review = { id: string; name: string; model: string; text: string; rating: number; image: string; demo: boolean };
export type Work = { id: string; brand: string; title: string; image: string; kind: 'photo' | 'video'; video?: string; demo: boolean };
export type Contacts = { phone: string; telegram: string; whatsapp: string; address: string; hours: string; mapUrl: string; company: string; privacyEmail: string };
export type Content = { cars: Car[]; services: Service[]; reviews: Review[]; works: Work[]; contacts: Contacts };

const models = [
  ['changan-uni-z', 'Changan', 'UNI-Z'], ['changan-cs75-plus', 'Changan', 'CS75 PLUS'],
  ['changan-uni-v', 'Changan', 'UNI-V'], ['changan-cs55-plus', 'Changan', 'CS55 PLUS'],
  ['changan-cs75-pro', 'Changan', 'CS75 PRO'], ['changan-q05', 'Changan', 'Q05'],
  ['toyota-camry-80', 'Toyota', 'Camry 80'], ['gac-aion', 'GAC', 'Aion'],
  ['gac-s7', 'GAC', 'S7'], ['changan-q07', 'Changan', 'Q07'], ['deepal-s05', 'Deepal', 'S05'],
];
export const initialContent: Content = {
  cars: models.map(([slug, brand, name]) => ({
    id: slug, slug, brand, name, image: ({ "changan-uni-v": "/images/uni-v-cutout.webp", "changan-uni-z": "/images/uni-z-cutout.webp", "changan-cs75-plus": "/images/cs75-plus-cutout.webp", "changan-cs75-pro": "/images/cs75-pro-cutout.webp", "changan-q05": "/images/q05-cutout.webp", "changan-q07": "/images/q07-cutout.webp", "gac-aion": "/images/gac-aion-cutout.webp", "gac-s7": "/images/gac-s7-cutout.webp" } as Record<string, string>)[slug] || `/images/${slug}.webp`,
    gallery: slug === 'changan-uni-v' ? ['/images/uni-v-interior.webp', '/images/uni-v-media.webp', '/images/uni-v-gallery-8.webp', '/images/uni-v-gallery-10.webp'] : [`/images/${slug}-interior.webp`, ...(['changan-uni-z', 'changan-cs75-pro', 'changan-q05', 'changan-q07', 'deepal-s05'].includes(slug) ? [`/images/${slug}-media.webp`] : [])],
    description: 'Русский интерфейс. Знакомые возможности.', price: 'По запросу',
    duration: 'Уточнить у специалиста', compatibility: 'Уточнить у специалиста',
    features: ['Перевод интерфейса мультимедиа', 'Настройка поддерживаемой навигации', 'Установка совместимых приложений', 'Проверка работы после настройки'],
  })),
  services: [
    { id: 'media', title: 'Русификация мультимедиа', description: 'Интерфейс головного устройства на привычном языке.', icon: 'monitor' },
    { id: 'dashboard', title: 'Русификация приборной панели', description: 'Понятные уведомления и системные сообщения.', icon: 'gauge' },
    { id: 'apps', title: 'Установка приложений', description: 'Совместимые приложения, которыми удобно пользоваться.', icon: 'apps' },
    { id: 'navigation', title: 'Навигация', description: 'Настройка доступных карт и навигационных сервисов.', icon: 'navigation' },
    { id: 'software', title: 'Обновление ПО', description: 'Актуальные версии поддерживаемых систем автомобиля.', icon: 'download' },
    { id: 'settings', title: 'Настройка функций', description: 'Возможности автомобиля, настроенные под вас.', icon: 'settings' },
  ],
  reviews: [
    { id: 'example-1', name: 'Пример отзыва', model: 'Changan UNI-V', text: 'Здесь появится настоящий отзыв владельца о русификации и работе сервиса.', rating: 5, image: '/images/changan-uni-v.webp', demo: true },
    { id: 'example-2', name: 'Пример отзыва', model: 'Toyota Camry 80', text: 'Владелец сможет поделиться впечатлениями от интерфейса, навигации и настройки автомобиля.', rating: 5, image: '/images/toyota-camry-80.webp', demo: true },
    { id: 'example-3', name: 'Пример отзыва', model: 'Deepal S05', text: 'Реальные отзывы и фотографии владельцев добавляются после выполнения работ.', rating: 5, image: '/images/deepal-s05.webp', demo: true },
    { id: 'example-4', name: 'Пример отзыва', model: 'Changan UNI-Z', text: 'Здесь можно разместить впечатления владельца о русификации, полученные с его согласия.', rating: 5, image: '/images/changan-uni-z.webp', demo: true },
  ],
  works: [
    { id: 'example-uni-v', brand: 'Changan', title: 'Салон Changan UNI-V', image: '/images/uni-v-interior.webp', kind: 'photo', demo: true },
    { id: 'example-camry', brand: 'Toyota', title: 'Toyota Camry 80', image: '/images/toyota-camry-80.webp', kind: 'photo', demo: true },
    { id: 'example-deepal', brand: 'Deepal', title: 'Deepal S05', image: '/images/deepal-s05.webp', kind: 'photo', demo: true },
  ],
  contacts: { phone: '', telegram: '', whatsapp: '', address: '', hours: '', mapUrl: '', company: '', privacyEmail: '' },
};

export const faqs = [
  ['Сколько стоит русификация?', 'Стоимость зависит от модели, комплектации и версии ПО. Оставьте заявку с фотографией версии прошивки — специалист проверит совместимость и рассчитает стоимость.'],
  ['Сколько времени занимает работа?', 'Срок зависит от автомобиля и выбранных услуг. Точное время специалист сообщит после проверки совместимости, до начала работ.'],
  ['Сохраняется ли заводская гарантия?', 'Условия гарантии определяет производитель или продавец автомобиля. Перед изменением ПО уточните их у вашего дилера. Мы не обещаем сохранение гарантии без проверки конкретных условий.'],
  ['Можно ли вернуть китайский язык?', 'Возможность возврата зависит от системы и способа русификации. Уточните её у специалиста для вашей версии ПО до начала работ.'],
  ['Что произойдёт после обновления автомобиля?', 'Обновление производителя может изменить или удалить русификацию. Перед установкой обновления свяжитесь со специалистом и уточните совместимость.'],
  ['Возможна ли удалённая русификация?', 'Это зависит от модели и версии ПО. Укажите город и автомобиль в заявке — специалист проверит, доступна ли удалённая работа.'],
  ['Какие модели поддерживаются?', 'В каталоге представлены 11 моделей Changan, Toyota, GAC и Deepal. Наличие модели в каталоге не гарантирует поддержку каждой прошивки: совместимость проверяется индивидуально.'],
  ['Как узнать версию прошивки?', 'Обычно версия указана в меню мультимедиа «Настройки» → «Система» → «Об устройстве». Названия разделов могут отличаться. Сфотографируйте экран с номером версии и приложите его к заявке.'],
];
