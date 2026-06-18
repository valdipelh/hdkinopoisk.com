import fs from 'node:fs';
import path from 'node:path';

export interface Movie {
  id: number;
  url: string;
  ru_title: string;
  origin_title: string;
  kp_id: string;
  kp_rating: string;
  imdb_id: string;
  imdb_rating: string;
  tmdb_id: string;
  poster: string;
  backdrop: string;
  overview: string;
  slug: string;
}

export interface Serial {
  id: number;
  url: string;
  name: string;
  ename: string;
  kp_id: string;
  kp_rating: string;
  imdb_id: string;
  imdb_rating: string;
  tmdb_id: string;
  poster: string;
  backdrop: string;
  about: string;
  slug: string;
}

export interface Collection {
  id: number;
  collection_title: string;
  content_type: 'movie' | 'serial';
  content_id: number;
}

export type PlatformGroup = 'paid' | 'freemium' | 'free';

export interface Platform {
  name: string;
  url: string;
  type: string;
  price: string;
  ads: string;
  description: string;
  logo: string;
  group: PlatformGroup;
}

// Парсер CSV, корректно обрабатывающий многострочные поля в кавычках и экранированные кавычки ("").
function parseCSVRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const char = content[i];

    if (inQuotes) {
      if (char === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
    } else if (char === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\r') {
      // пропускаем — обработается вместе с \n
    } else {
      field += char;
    }
  }
  // последний field/row, если файл не заканчивается \n
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

function parseCSV(filePath: string): string[][] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const rows = parseCSVRows(content);
  // skip header
  return rows.slice(1);
}

function extractSlug(url: string): string {
  if (!url) return '';
  const slug = url.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  // Отсекаем битые URL (с пробелами или слишком длинные) — это артефакты парсинга
  if (slug.includes(' ') || slug.length > 100) return '';
  return slug;
}

export function getMovies(): Movie[] {
  const rows = parseCSV(path.join(process.cwd(), 'data/movies.csv'));
  return rows.map(row => ({
    id: parseInt(row[0]),
    url: row[1],
    slug: extractSlug(row[1]),
    ru_title: row[2],
    origin_title: row[3],
    kp_id: row[4],
    kp_rating: row[5]?.replace(',', '.'),
    imdb_id: row[6],
    imdb_rating: row[7]?.replace(',', '.'),
    tmdb_id: row[8],
    poster: row[9],
    backdrop: row[10],
    overview: row[11] || '',
  })).filter(m => m.id && m.ru_title);
}

export function getSerials(): Serial[] {
  const rows = parseCSV(path.join(process.cwd(), 'data/serials.csv'));
  return rows.map(row => ({
    id: parseInt(row[0]),
    url: row[1],
    slug: extractSlug(row[1]),
    name: row[2],
    ename: row[3],
    kp_id: row[4],
    kp_rating: row[5]?.replace(',', '.'),
    imdb_id: row[6],
    imdb_rating: row[7]?.replace(',', '.'),
    tmdb_id: row[8],
    poster: row[9],
    backdrop: row[10],
    about: row[11] || '',
  })).filter(s => s.id && s.name);
}

export function getCollections(): Collection[] {
  const rows = parseCSV(path.join(process.cwd(), 'data/collections.csv'));
  return rows.map(row => ({
    id: parseInt(row[0]),
    collection_title: row[1],
    content_type: row[2] as 'movie' | 'serial',
    content_id: parseInt(row[3]),
  })).filter(c => c.id && c.collection_title);
}

export function getCollectionGroups(collections: Collection[]): Map<string, Collection[]> {
  const groups = new Map<string, Collection[]>();
  for (const c of collections) {
    const title = c.collection_title;
    if (!groups.has(title)) {
      groups.set(title, []);
    }
    groups.get(title)!.push(c);
  }
  return groups;
}

export function slugify(text: string): string {
  const map: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'sch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    '«': '', '»': '', '\u201C': '', '\u201D': '', '"': '',
  };
  return text
    .toLowerCase()
    .split('')
    .map(ch => map[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function generateLinks(item: { url: string; kp_id: string }, type: 'movie' | 'serial'): { label: string; url: string; primary?: boolean; sakhtv?: boolean }[] {
  const links: { label: string; url: string; primary?: boolean; sakhtv?: boolean }[] = [];

  const seriescastType = type === 'movie' ? 'movie' : 'show';
  const slugFromUrl = item.url.split('/').filter(Boolean).pop();
  links.push({
    label: 'SakhTV',
    url: `https://sakhtv.club/${seriescastType}/${slugFromUrl}/`,
    sakhtv: true,
  });
  links.push({
    label: 'SeriesCast',
    url: `https://seriescast.ru/${seriescastType}/${slugFromUrl}/`,
    primary: true,
  });

  if (item.kp_id) {
    const kpPath = type === 'movie' ? 'film' : 'series';
    links.push(
      { label: 'Кинопоиск', url: `https://kinopoisk.ru/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск Gold', url: `https://kinopoisk.gold/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск Film', url: `https://kinopoisk.film/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск GG', url: `https://kinopoisk.gg/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск CX', url: `https://kinopoisk.cx/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск K', url: `https://kinopoiskkk.ru/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск VIP', url: `https://kinopoisk.vip/${kpPath}/${item.kp_id}/` },
      { label: 'Кинопоиск CFD', url: `https://kinopoisk.cfd/${kpPath}/${item.kp_id}/` },
    );
  }

  return links;
}

// Возвращает путь к логотипу площадки по её имени
export function getPlatformLogo(name: string): string {
  const files = fs.existsSync(path.join(process.cwd(), 'public/logo'))
    ? fs.readdirSync(path.join(process.cwd(), 'public/logo'))
    : [];
  const lower = name.toLowerCase();
  const match = files.find(f => {
    const base = f.replace(/\.[^.]+$/, '').toLowerCase();
    return base === lower || base.includes(lower) || lower.includes(base);
  });
  return match ? `/logo/${encodeURI(match)}` : '/logo/Кинопоиск HD.png';
}

// Все площадки, сгруппированные по типу из prmt/all.md
export function getPlatforms(): { paid: Platform[]; freemium: Platform[]; free: Platform[] } {
  const paid: Platform[] = [
    { name: 'Кинопоиск HD', url: 'https://hd.kinopoisk.ru', type: 'стриминг', price: '~499–699 ₽', ads: 'нет', description: 'Смотреть фильмы и сериалы онлайн без рекламы. Новинки, HBO и эксклюзивы в хорошем качестве.', group: 'paid' },
    { name: 'Okko', url: 'https://okko.tv', type: 'стриминг', price: '~499–799 ₽', ads: 'нет', description: 'Онлайн-кинотеатр с фильмами в 4K и Dolby Vision. Премьеры и новинки без рекламы.', group: 'paid' },
    { name: 'IVI', url: 'https://ivi.ru', type: 'стриминг', price: '~499–699 ₽', ads: 'частично', description: 'Смотреть фильмы онлайн легально. Большая библиотека, включая бесплатный контент с рекламой.', group: 'paid' },
    { name: 'START', url: 'https://start.ru', type: 'стриминг', price: '~499–799 ₽', ads: 'нет', description: 'Российские сериалы и эксклюзивные премьеры без рекламы.', group: 'paid' },
    { name: 'Wink', url: 'https://wink.ru', type: 'стриминг + ТВ', price: '~499–799 ₽', ads: 'нет', description: 'Онлайн ТВ и фильмы в одном сервисе. Каналы и сериалы на всех устройствах.', group: 'paid' },
    { name: 'Premier', url: 'https://premier.one', type: 'стриминг', price: '~499–599 ₽', ads: 'нет', description: 'Смотреть сериалы ТНТ и эксклюзивный контент онлайн без рекламы.', group: 'paid' },
    { name: 'Амедиатека', url: 'https://amediateka.ru', type: 'стриминг', price: '~599–899 ₽', ads: 'нет', description: 'Официальный доступ к HBO и мировым сериалам.', group: 'paid' },
    { name: 'Netflix', url: 'https://netflix.com', type: 'стриминг', price: '~700–1200 ₽', ads: 'нет', description: 'Популярный мировой сервис для просмотра фильмов и сериалов онлайн.', group: 'paid' },
    { name: 'Apple TV+', url: 'https://tv.apple.com', type: 'стриминг', price: '~499 ₽', ads: 'нет', description: 'Оригинальные фильмы и сериалы Apple без рекламы.', group: 'paid' },
    { name: 'Amazon Prime Video', url: 'https://primevideo.com', type: 'стриминг', price: '~700–1000 ₽', ads: 'нет', description: 'Зарубежные фильмы и сериалы онлайн.', group: 'paid' },
    { name: 'Disney+', url: 'https://disneyplus.com', type: 'стриминг', price: '~700–1000 ₽', ads: 'нет', description: 'Marvel, Star Wars и Disney фильмы онлайн.', group: 'paid' },
  ];

  const freemium: Platform[] = [
    { name: 'SakhTV', url: 'https://sakhtv.club', type: 'стриминг', price: '~0–300 ₽', ads: 'нет', description: 'Смотреть фильмы и сериалы онлайн без рекламы. 3 дня бесплатно при подключении Telegram-бота — без банковской карты.', group: 'freemium' },
    { name: 'SeriesCast', url: 'https://seriescast.ru', type: 'стриминг', price: '~0–300 ₽', ads: 'нет', description: 'Смотреть фильмы и сериалы онлайн без рекламы. Удобный интерфейс и новые релизы.', group: 'freemium' },
    { name: 'Кинопаб', url: 'https://kinopub.me', type: 'стриминг', price: '~150–300 ₽', ads: 'нет', description: 'Популярный сервис без рекламы с хорошим качеством видео.', group: 'freemium' },
    { name: 'Soap4.me', url: 'https://soap4.me', type: 'стриминг', price: '~0 ₽', ads: 'нет', description: 'Смотреть сериалы онлайн без рекламы. Удобная система отслеживания.', group: 'freemium' },
    { name: 'Lampa', url: 'https://lampa.mx', type: 'агрегатор', price: '0 ₽', ads: 'нет', description: 'Приложение для просмотра фильмов через разные источники.', group: 'freemium' },
    { name: 'LazyMedia Deluxe', url: 'https://lazycatsoftware.com', type: 'агрегатор', price: '0 ₽', ads: 'нет', description: 'Android-приложение для просмотра фильмов без рекламы.', group: 'freemium' },
    { name: 'Zona', url: 'https://zona.ru', type: 'торрент-стриминг', price: '0 ₽', ads: 'нет', description: 'Смотреть фильмы через торрент онлайн без скачивания.', group: 'freemium' },
    { name: 'Filmix (премиум)', url: 'https://filmix.ac', type: 'стриминг', price: '~200–300 ₽', ads: 'нет', description: 'Премиум доступ без рекламы к фильмам и сериалам.', group: 'freemium' },
  ];

  const free: Platform[] = [
    { name: 'HDrezka', url: 'https://hdrezka.ag', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Смотреть фильмы и сериалы онлайн бесплатно в хорошем качестве.', group: 'free' },
    { name: 'Rezka (зеркала)', url: 'https://rezka.ag', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Онлайн-кинотеатр с фильмами и сериалами через зеркала.', group: 'free' },
    { name: 'LordFilm', url: 'https://lordfilm.lu', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Смотреть фильмы онлайн бесплатно без регистрации.', group: 'free' },
    { name: 'Kinogo', url: 'https://kinogo.biz', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Бесплатный онлайн-кинотеатр с большой базой фильмов.', group: 'free' },
    { name: 'Filmix (free)', url: 'https://filmix.ac', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Смотреть фильмы бесплатно с рекламой.', group: 'free' },
    { name: 'Seasonvar', url: 'https://seasonvar.ru', type: 'стриминг', price: '0 ₽', ads: 'умеренно', description: 'Смотреть сериалы онлайн бесплатно по сезонам.', group: 'free' },
    { name: 'SerialZona', url: 'https://serialzona.ru', type: 'агрегатор', price: '0 ₽', ads: 'много', description: 'Подборки сериалов и ссылки на просмотр.', group: 'free' },
    { name: 'VseSeriali', url: 'https://vseseriali.ru', type: 'агрегатор', price: '0 ₽', ads: 'мало', description: 'Найти где смотреть сериал онлайн.', group: 'free' },
    { name: 'Zetflix', url: 'https://zetflix.online', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Смотреть фильмы онлайн бесплатно.', group: 'free' },
    { name: 'Kinokrad', url: 'https://kinokrad.co', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Большая база фильмов и сериалов.', group: 'free' },
    { name: 'Baskino', url: 'https://baskino.me', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Смотреть фильмы бесплатно онлайн.', group: 'free' },
    { name: 'Gidonline', url: 'https://gidonline.io', type: 'стриминг', price: '0 ₽', ads: 'много', description: 'Старый сайт с фильмами онлайн.', group: 'free' },
  ];

  const all = [...paid, ...freemium, ...free];
  for (const p of all) p.logo = getPlatformLogo(p.name);

  return { paid, freemium, free };
}

export const ITEMS_PER_PAGE = 48;
