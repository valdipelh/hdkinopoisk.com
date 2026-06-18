# hdkinopoisk.com

Статический сайт-каталог площадок для просмотра фильмов и сериалов онлайн. Список легальных и альтернативных стримингов, база фильмов и сериалов с описаниями и рейтингами, подборки и ссылки на просмотр.

**Live:** <https://hdkinopoisk.com>

---

## Возможности

- **Каталог площадок** — 30+ сервисов в 3 группах: платные официальные, почти бесплатные (freemium), бесплатные с рекламой
- **База фильмов и сериалов** — ~12 000 фильмов и ~8 000 сериалов с описаниями, рейтингами Кинопоиска и IMDb, постерами
- **Подборки** — тематические коллекции (Оскар, Канны, фильмы про космос и т.д.)
- **Карточки контента** — для каждого фильма/сериала прямые ссылки на просмотр в разных сервисах
- **Инструкции** — пошаговое руководство по подключению SakhTV / SeriesCast (3 дня бесплатно через Telegram-бота)
- **SEO** — sitemap.xml, robots.txt, чистые URL, мета-теги для каждой страницы
- **Адаптивный дизайн** — без UI-фреймворков, один vanilla CSS

---

## Технологии

| Назначение | Решение |
|---|---|
| Генератор статики | [Astro 6](https://astro.build) (SSG) |
| Стили | Vanilla CSS, один файл `src/styles/global.css` |
| Данные | CSV → парсер в `src/utils/data.ts` |
| Типы | TypeScript только в утилитах |
| Карта сайта | `@astrojs/sitemap` |
| Деплой | rsync по SSH |

Никаких React/Vue/Tailwind — сайт собирает ~20 000 статических страниц за ~25 секунд.

---

## Структура проекта

```
hdkinopoisk.com/
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro          # шапка, футер, мета-теги
│   ├── components/
│   │   ├── MovieCard.astro           # карточка фильма/сериала
│   │   ├── PlatformCard.astro        # карточка площадки
│   │   ├── WatchLinks.astro          # блок ссылок «Смотреть онлайн»
│   │   └── Pagination.astro          # пагинация
│   ├── pages/
│   │   ├── index.astro               # главная
│   │   ├── platforms/index.astro     # все площадки по группам
│   │   ├── movies/
│   │   │   ├── index.astro           # первая страница фильмов
│   │   │   ├── [page].astro          # пагинация
│   │   │   └── [slug].astro          # карточка фильма
│   │   ├── serials/                  # аналогично movies
│   │   ├── collections/              # подборки
│   │   ├── sakhtv/index.astro        # инструкция SakhTV
│   │   └── seriescast/index.astro    # инструкция SeriesCast
│   ├── styles/
│   │   └── global.css                # все стили проекта
│   └── utils/
│       └── data.ts                   # парсер CSV + генератор ссылок + getPlatforms()
├── public/
│   ├── logo/                         # логотипы площадок (30 файлов)
│   ├── pic/                          # скриншоты инструкции SakhTV
│   ├── seriescast/                   # скриншоты инструкции SeriesCast
│   ├── favicon.svg
│   └── robots.txt
├── data/
│   ├── movies.csv                    # ~12 000 фильмов
│   ├── serials.csv                   # ~8 000 сериалов
│   └── collections.csv               # ~2 700 связей контент-подборка
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

---

## Установка

Требуется Node.js 18+.

```bash
# клонируем
git clone git@github.com:valdipelh/hdkinopoisk.com.git
cd hdkinopoisk.com

# зависимости
npm install
```

## Разработка

```bash
npm run dev      # локальный сервер на http://localhost:4321
npm run build    # сборка в dist/ (~25 сек, ~20 000 страниц)
npm run preview  # предпросмотр собранного dist/
```

---

## Как устроены данные

Источник контента — три CSV в `data/`:

| Файл | Что содержит |
|---|---|
| `movies.csv` | id, URL, названия, рейтинги, постер, backdrop, описание |
| `serials.csv` | то же для сериалов |
| `collections.csv` | связи «подборка → контент» |

Парсер (`parseCSVRows` в `src/utils/data.ts`) корректно обрабатывает многострочные поля в кавычках и экранированные `""`.

Постеры и backdrops приходят с внешнего CDN — в CSV хранятся только URL.

---

## Ссылки «Смотреть онлайн»

Для каждого фильма/сериала `generateLinks()` в `src/utils/data.ts` создаёт набор ссылок:

- **SakhTV** — `sakhtv.club/{movie|show}/<slug>/` (выделено оранжево-золотым)
- **SeriesCast** — `seriescast.ru/{movie|show}/<slug>/` (выделено зелёным)
- **Кинопоиск** и зеркала (Gold, Film, GG, CX, K, VIP, CFD) — генерируются из `kp_id`

Список площадок (30 сервисов) задан **хардкодом** в `getPlatforms()` — 3 группы: `paid`, `freemium`, `free`.

---

## Деплой

Деплой идёт по SSH через rsync. **Все скрипты и конфигурация деплоя исключены из репозитория** (см. `.gitignore`):

- `deploy.sh` — скрипт rsync-деплоя (содержит адрес сервера и пути)
- `sync-github.sh` — этот скрипт синхронизации с GitHub (содержит ссылку на SSH-ключ)
- `.env*`, `*.pem`, `*.key`, SSH-ключи

Структура деплоя:
```bash
./deploy.sh             # сборка + rsync на сервер
./deploy.sh --dry-run   # пробный прогон
./deploy.sh --no-build  # деплой уже собранного dist/
./deploy.sh --check     # только проверить SSH
```

---

## Безопасность и подписки

Рекомендуемые сервисы (SakhTV, SeriesCast) — бренд работает с 2012 года. Бесплатный триал 3 дня через подключение Telegram-бота, без банковской карты. Подробности в инструкциях на сайте: [/sakhtv/](https://hdkinopoisk.com/sakhtv/) и [/seriescast/](https://hdkinopoisk.com/seriescast/).

---

## Лицензия

Код проекта — для частного использования. Каталог фильмов и сериалов собран из открытых источников. Логотипы площадок принадлежат их владельцам.
