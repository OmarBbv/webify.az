#!/usr/bin/env node
/**
 * Bloq generatoru.
 *
 * İstifadəsi:  node tools/build-blog.mjs
 *
 * `content/posts/*.json` fayllarındakı məqalələrdən hazır HTML səhifələr yaradır:
 *   bloq/index.html          — bloq siyahısı  (/bloq)
 *   bloq/<slug>.html         — məqalə         (/bloq/<slug>)
 * `content/posts-ru/*.json` fayllarından rusca məqalələr yaradır (ən azı bir yazı varsa):
 *   ru/blog/index.html       — rusca bloq siyahısı (/ru/blog)
 *   ru/blog/<slug>.html      — rusca məqalə        (/ru/blog/<slug>)
 *   Yazıda `az` sahəsi (AZ yazının slug-u) varsa, iki yazı hreflang ilə cütləşir.
 * `content/pages/*.json` fayllarından xidmət səhifələrini yaradır:
 *   <slug>.html              — xidmət səhifəsi (/<slug>)
 * və `sitemap.xml` faylını yeniləyir.
 *
 * Səhifələr HTML kimi yaradılır (JS ilə render olunmur), çünki Google hər məqalənin
 * başlığını, təsvirini və schema-sını birbaşa mənbə kodunda görməlidir.
 */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.webify.az/';
const BLOG_TITLE = 'Bloq – Sayt yaradılması və rəqəmsal marketinq | Webify';
const BLOG_DESC =
  'Sayt yaradılması, qiymətlər, domen və hostinq, SEO və onlayn satış haqqında Azərbaycan dilində praktik məqalələr. Webify komandasının təcrübəsi.';

// Hər məqalə `content/posts/` qovluğunda ayrıca JSON faylıdır.
// Yeni məqalə üçün yeni fayl yaradıb bu skripti işə salmaq kifayətdir.
const POSTS_DIR = join(ROOT, 'content/posts');
const posts = readdirSync(POSTS_DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(POSTS_DIR, f), 'utf8')))
  .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));
// Əl ilə yazılmış (JSON-u olmayan) məqalələr: HTML-i yaradılmır, amma bloq siyahısında,
// "digər məqalələr" blokunda və sitemap-də görünür.
const staticPostsFile = join(ROOT, 'content/static-posts.json');
const staticPosts = existsSync(staticPostsFile) ? JSON.parse(readFileSync(staticPostsFile, 'utf8')) : [];
const allPosts = [...posts, ...staticPosts].sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1));

// Rusca məqalələr (`content/posts-ru/*.json`), eyni struktur + istəyə görə `az` (AZ cütünün slug-u).
const POSTS_RU_DIR = join(ROOT, 'content/posts-ru');
const postsRu = existsSync(POSTS_RU_DIR)
  ? readdirSync(POSTS_RU_DIR)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({ ...JSON.parse(readFileSync(join(POSTS_RU_DIR, f), 'utf8')), lang: 'ru' }))
      .sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : a.date < b.date ? 1 : -1))
  : [];
for (const p of postsRu) {
  if (p.az && !posts.some((x) => x.slug === p.az)) {
    console.error(`XƏTA: content/posts-ru/${p.slug}.json "az": "${p.az}" — belə AZ yazı yoxdur`);
    process.exit(1);
  }
}
const ruPairOf = (azSlug) => postsRu.find((p) => p.az === azSlug)?.slug;

// Xidmət səhifələri (`content/pages/*.json`).
const PAGES_DIR = join(ROOT, 'content/pages');
const pages = existsSync(PAGES_DIR)
  ? readdirSync(PAGES_DIR)
      .filter((f) => f.endsWith('.json'))
      .map((f) => JSON.parse(readFileSync(join(PAGES_DIR, f), 'utf8')))
  : [];

// Google başqa səhifədəki @id-ni izləmir, ona görə təşkilat məlumatı hər səhifədə olmalıdır.
const ORG = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${BASE}#organization`,
  name: 'Webify',
  alternateName: 'Webify.az',
  url: BASE,
  logo: `${BASE}images/logo.png`,
  image: `${BASE}images/og-image.jpg`,
  telephone: '+994104516373',
  email: 'info@webify.az',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Murtuza Muxtarov küç. 6',
    addressLocality: 'Bakı',
    addressRegion: 'Yasamal rayonu',
    addressCountry: 'AZ',
  },
};

const top = readFileSync(join(ROOT, 'tools/_template-top.html'), 'utf8');
const bottom = readFileSync(join(ROOT, 'tools/_template-bottom.html'), 'utf8');

const headEnd = top.indexOf('</head>');
const headRaw = top.slice(top.indexOf('<head>') + 6, headEnd);
const bodyStart = top.slice(headEnd + '</head>'.length);
// Rusca səhifələrin öz header/footer-i var (menyu, dil seçimi və footer rusca).
const bodyStartRu = '\n' + readFileSync(join(ROOT, 'tools/_template-body-ru.html'), 'utf8');
const bottomRu = readFileSync(join(ROOT, 'tools/_template-bottom-ru.html'), 'utf8');

// Səhifə şablonundakı dilə bağlı mətnlər.
const L = {
  az: {
    ogLocale: 'az_AZ',
    home: 'Ana Səhifə',
    homeSchema: 'Ana səhifə',
    homeUrl: '/',
    services: 'Xidmətlərimiz',
    servicesSchema: 'Xidmətlər',
    servicesUrl: '/services',
    country: 'Azərbaycan',
    faqH2: 'Tez-tez verilən <span>suallar</span>',
    ctaEyebrow: 'Başlayaq',
    ctaText: 'Layihənizi dinləyək, sizə uyğun həlli və qiyməti pulsuz\n                konsultasiyada deyək. Zəng edin: +994 10 451 63 73.',
    ctaBtn: 'Pulsuz konsultasiya al',
    ctaUrl: '/contact',
    waBtn: 'WhatsApp-da yaz',
    ctaDefault: 'Sayt sifariş etmək istəyirsiniz?',
    priceHead: ['Sayt növü', 'Kimə uyğundur', 'Müddət', 'Qiymət'],
    custom: 'Fərdi təklif',
    num: (n) => n.toLocaleString('de-DE'),
    from: (n) => `${n}&nbsp;₼-dan`,
    worksBtn: 'Bütün işlər',
  },
  ru: {
    ogLocale: 'ru_RU',
    home: 'Главная',
    homeSchema: 'Главная',
    homeUrl: '/ru',
    country: 'Азербайджан',
    faqH2: 'Частые <span>вопросы</span>',
    ctaEyebrow: 'Начнём',
    ctaText: 'Расскажите о проекте, и мы бесплатно подскажем подходящее\n                решение и стоимость. Звоните: +994 10 451 63 73.',
    ctaBtn: 'Написать в WhatsApp',
    ctaUrl: 'https://wa.me/994104516373',
    waBtn: 'Позвонить',
    waUrl: 'tel:+994104516373',
    ctaDefault: 'Хотите заказать сайт?',
    priceHead: ['Тип сайта', 'Кому подходит', 'Срок', 'Цена'],
    custom: 'Индивидуально',
    num: (n) => n.toLocaleString('ru-RU'),
    from: (n) => `от&nbsp;${n}&nbsp;₼`,
    worksBtn: 'Все работы',
  },
};

// Şablonun head hissəsindən yalnız ortaq sətirləri (css, font, favicon) götürürük:
// əvvəlcə bütün <script> bloklarını (schema daxil) tam çıxarırıq, sonra səhifəyə xas
// meta sətirlərini atırıq. Qalan hissə hər səhifədə eyni olan resurslardır.
const sharedHead = headRaw
  // schema, inline skript və şablonun öz <style> bloku — bunları özümüz yazırıq
  .replace(/[ \t]*<script[\s\S]*?<\/script>[ \t]*\r?\n?/g, '')
  .replace(/[ \t]*<style[\s\S]*?<\/style>[ \t]*\r?\n?/g, '')
  // səhifəyə xas və ya özümüzün yazdığımız meta teqlər (bir və ya çox sətirli)
  .replace(/[ \t]*<meta\s+(charset|http-equiv|name="viewport")[\s\S]*?\/>[ \t]*\r?\n?/g, '')
  .split('\n')
  .filter((l) => {
    const t = l.trim();
    if (!t || t.startsWith('<!--')) return false;
    return !/<title>|rel="canonical"|name="description"|name="author"|property="og:|name="twitter:|name="robots"/.test(t);
  })
  .join('\n');
if (/"@type"|"@context"|<script|<title>/.test(sharedHead)) {
  console.error('XƏTA: şablonun head hissəsində artıq məzmun qaldı:\n' + sharedHead);
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const azDate = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${AZ_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
const RU_MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const ruDate = (iso) => {
  const d = new Date(iso);
  return `${d.getDate()} ${RU_MONTHS[d.getMonth()]} ${d.getFullYear()} г.`;
};
// Bloq mətnləri dilə görə.
const B = {
  az: {
    date: azDate, prefix: '/bloq/', listUrl: '/bloq', home: 'Ana Səhifə', homeUrl: '/', homeSchema: 'Ana səhifə', blog: 'Bloq',
    service: 'Əlaqəli xidmət', services: 'Əlaqəli xidmətlər', more: 'Digər <span>məqalələr</span>', cta: 'Sayt yaratmaq istəyirsiniz?',
  },
  ru: {
    date: ruDate, prefix: '/ru/blog/', listUrl: '/ru/blog', home: 'Главная', homeUrl: '/ru', homeSchema: 'Главная', blog: 'Блог',
    service: 'Связанная услуга', services: 'Связанные услуги', more: 'Другие <span>статьи</span>', cta: 'Хотите заказать сайт?',
  },
};

function head({ title, desc, url, schemas, ogType = 'article', lang = 'az', alternates = null }) {
  const ld = [ORG, ...schemas]
    .map((s) => `    <script type="application/ld+json">\n${JSON.stringify(s, null, 2).split('\n').map((l) => '      ' + l).join('\n')}\n    </script>`)
    .join('\n');
  const alt = alternates
    ? Object.entries(alternates)
        .map(([l, u]) => `    <link rel="alternate" hreflang="${l}" href="${u}" />\n`)
        .join('')
    : '';
  return `<!DOCTYPE html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="X-UA-Compatible" content="IE=edge" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${esc(desc)}" />
    <meta name="author" content="Webify" />
    <title>${esc(title)}</title>
    <link rel="canonical" href="${url}" />
${alt}${sharedHead}
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="Webify" />
    <meta property="og:locale" content="${L[lang].ogLocale}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:image" content="${BASE}images/og-image.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
${ld}
  </head>`;
}

function pageHeader({ h1, crumbs }) {
  const items = crumbs
    .map((c, i) =>
      i === crumbs.length - 1
        ? `                  <li class="breadcrumb-item active" aria-current="page">\n                    ${c.name}\n                  </li>`
        : `                  <li class="breadcrumb-item">\n                    <a href="${c.url}">${c.name}</a>\n                  </li>`
    )
    .join('\n');
  return `    <!-- Page Header Start -->
    <div class="page-header bg-section">
      <div class="container">
        <div class="row">
          <div class="col-lg-12">
            <div class="page-header-box">
              <h1 class="text-anime-style-2" data-cursor="-opaque">
                ${h1}
              </h1>
              <nav class="wow fadeInUp" data-wow-delay="0.25s">
                <ol class="breadcrumb">
${items}
                </ol>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- Page Header End -->

`;
}

const BLOG_CSS = `    <style>
      .seo-landing { padding: 100px 0; }
      .seo-landing-alt { background: var(--secondary-color); }
      .seo-landing-text p { line-height: 1.7em; margin-bottom: 20px; }
      .seo-landing-text h2 { font-size: 30px; margin: 40px 0 18px; }
      .seo-landing-text h2:first-child { margin-top: 0; }
      .seo-landing-text a { color: var(--accent-color); text-decoration: underline; }
      .seo-landing-list { list-style: none; padding: 0; margin: 0 0 24px; }
      .seo-landing-list li { position: relative; padding: 0 0 14px 32px; line-height: 1.6em; }
      .seo-landing-list li::before { content: "\\2713"; position: absolute; left: 0; top: 0; color: var(--accent-color); font-weight: 700; }
      .post-meta { color: var(--text-color); font-size: 14px; margin-bottom: 30px; }
      .post-card { display: block; height: 100%; padding: 30px; border: 1px solid var(--divider-color); border-radius: 20px; text-decoration: none; transition: border-color 0.3s; }
      .post-card:hover { border-color: var(--accent-color); }
      .post-card h3 { color: var(--white-color); font-size: 20px; margin-bottom: 12px; line-height: 1.35em; }
      .post-card p { color: var(--text-color); line-height: 1.6em; margin: 0 0 14px; }
      .post-card .post-meta { margin: 0; font-size: 13px; }
      .seo-landing-cards > div { margin-bottom: 30px; }
      .seo-landing-btns { display: flex; flex-wrap: wrap; gap: 20px; margin-top: 10px; }
      @media (max-width: 991px) { .seo-landing { padding: 60px 0; } .seo-landing-text h2 { font-size: 24px; } }
    </style>
`;

const cta = (text, lang = 'az') => {
  const t = L[lang];
  const ext = (u) => (u.startsWith('http') ? ' target="_blank" rel="noopener"' : '');
  const second = t.waUrl || 'https://wa.me/994104516373';
  return `    <section class="seo-landing seo-landing-alt">
      <div class="container">
        <div class="row">
          <div class="col-lg-10">
            <div class="section-title">
              <h3 class="wow fadeInUp">${t.ctaEyebrow}</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">${text}</h2>
            </div>
            <div class="seo-landing-text wow fadeInUp">
              <p>
                ${t.ctaText}
              </p>
            </div>
            <div class="seo-landing-btns wow fadeInUp">
              <a href="${t.ctaUrl}" class="btn-default"${ext(t.ctaUrl)}>${t.ctaBtn}</a>
              <a href="${second}"${ext(second)} class="btn-default">${t.waBtn}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
`;
};

function faqSection(items, lang = 'az') {
  const faq = (items || [])
    .map(
      (f, i) => `                <div class="accordion-item wow fadeInUp">
                  <h2 class="accordion-header" id="heading${i + 1}">
                    <button class="accordion-button${i ? ' collapsed' : ''}" type="button" data-bs-toggle="collapse" data-bs-target="#collapse${i + 1}" aria-expanded="${i ? 'false' : 'true'}" aria-controls="collapse${i + 1}">
                      ${f.q}
                    </button>
                  </h2>
                  <div id="collapse${i + 1}" class="accordion-collapse collapse${i ? '' : ' show'}" aria-labelledby="heading${i + 1}" data-bs-parent="#accordion">
                    <div class="accordion-body"><p>${f.a}</p></div>
                  </div>
                </div>`
    )
    .join('\n');

  const faqBlock = faq
    ? `    <div class="our-faqs">
      <div class="container">
        <div class="row section-row align-items-center">
          <div class="col-lg-9">
            <div class="section-title">
              <h3 class="wow fadeInUp">FAQ</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">${L[lang].faqH2}</h2>
            </div>
          </div>
        </div>
        <div class="row">
          <div class="col-lg-10">
            <div class="our-faq-section">
              <div class="faq-accordion" id="accordion">
${faq}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
`
    : '';
  return faqBlock;
}

function body(post, lang = 'az', list = allPosts) {
  const b = B[lang];
  const blocks = post.sections
    .map((s) => {
      let html = s.h2 ? `              <h2>${s.h2}</h2>\n` : '';
      for (const p of s.paras || []) html += `              <p>${p}</p>\n`;
      if (s.list) html += `              <ul class="seo-landing-list">\n${s.list.map((i) => `                <li>${i}</li>`).join('\n')}\n              </ul>\n`;
      return html;
    })
    .join('');

  const faqBlock = faqSection(post.faq, lang);

  const related = list
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3)
    .map(
      (p) => `          <div class="col-lg-4 col-md-6">
            <a class="post-card wow fadeInUp" href="${b.prefix}${p.slug}">
              <h3>${p.title}</h3>
              <p>${p.description}</p>
              <p class="post-meta">${b.date(p.date)}</p>
            </a>
          </div>`
    )
    .join('\n');

  const serviceLink = post.serviceHtml
    ? `              <p><strong>${b.services}:</strong> ${post.serviceHtml}</p>\n`
    : post.service
    ? `              <p><strong>${b.service}:</strong> <a href="${post.service.url}">${post.service.text}</a></p>\n`
    : '';

  // Eyni dildə başqa yazı yoxdursa, "digər məqalələr" bloku göstərilmir.
  const relatedBlock = related
    ? `    <section class="seo-landing">
      <div class="container">
        <div class="row">
          <div class="col-lg-12">
            <div class="section-title">
              <h3 class="wow fadeInUp">${b.blog}</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">${b.more}</h2>
            </div>
          </div>
        </div>
        <div class="row seo-landing-cards">
${related}
        </div>
      </div>
    </section>
`
    : '';

  return `    <section class="seo-landing">
      <div class="container">
        <div class="row">
          <div class="col-lg-10">
            <div class="seo-landing-text wow fadeInUp">
              <p class="post-meta">${b.date(post.date)} · Webify</p>
${blocks}${serviceLink}            </div>
          </div>
        </div>
      </div>
    </section>

${faqBlock}${cta(post.cta || b.cta, lang)}${relatedBlock}`;
}

function articleSchemas(post, lang = 'az') {
  const b = B[lang];
  const url = `${BASE}${b.prefix.slice(1)}${post.slug}`;
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      inLanguage: lang,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      image: `${BASE}images/og-image.jpg`,
      author: { '@id': `${BASE}#organization` },
      publisher: { '@id': `${BASE}#organization` },
      mainEntityOfPage: url,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: b.homeSchema, item: `${BASE}${b.homeUrl.slice(1)}` },
        { '@type': 'ListItem', position: 2, name: b.blog, item: `${BASE}${b.listUrl.slice(1)}` },
        { '@type': 'ListItem', position: 3, name: post.title, item: url },
      ],
    },
  ];
  if (post.faq?.length) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: post.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') },
      })),
    });
  }
  return schemas;
}

// ---- məqalə səhifələri ----
for (const post of posts) {
  const url = `${BASE}bloq/${post.slug}`;
  const ru = ruPairOf(post.slug);
  const alternates = ru ? { az: url, ru: `${BASE}ru/blog/${ru}`, 'x-default': url } : null;
  const html =
    head({ title: post.metaTitle || `${post.title} | Webify`, desc: post.description, url, schemas: articleSchemas(post), alternates }).replace('  </head>', BLOG_CSS + '  </head>') +
    (ru ? bodyStart.replace('data-lang="ru" data-href="/ru"', `data-lang="ru" data-href="/ru/blog/${ru}"`) : bodyStart) +
    pageHeader({
      h1: post.h1 || post.title,
      crumbs: [
        { name: 'Ana Səhifə', url: '/' },
        { name: 'Bloq', url: '/bloq' },
        { name: post.title },
      ],
    }) +
    body(post) +
    bottom;
  writeFileSync(join(ROOT, 'bloq', `${post.slug}.html`), html);
}

// ---- rusca məqalələr ----
const BLOG_RU_TITLE = 'Блог о создании сайтов и SEO в Баку | Webify';
const BLOG_RU_DESC =
  'Практичные статьи о создании и ведении сайтов, стоимости, SEO и онлайн-продажах для бизнеса в Азербайджане. Опыт команды Webify из Баку.';
for (const post of postsRu) {
  const url = `${BASE}ru/blog/${post.slug}`;
  const azUrl = post.az ? `${BASE}bloq/${post.az}` : null;
  const alternates = azUrl ? { az: azUrl, ru: url, 'x-default': azUrl } : null;
  const html =
    head({ title: post.metaTitle || `${post.title} | Webify`, desc: post.description, url, schemas: articleSchemas(post, 'ru'), lang: 'ru', alternates }).replace('  </head>', BLOG_CSS + '  </head>') +
    bodyStartRu.replace('data-lang="az" data-href="/"', `data-lang="az" data-href="/bloq${post.az ? '/' + post.az : ''}"`) +
    pageHeader({
      h1: post.h1 || post.title,
      crumbs: [
        { name: 'Главная', url: '/ru' },
        { name: 'Блог', url: '/ru/blog' },
        { name: post.title },
      ],
    }) +
    body(post, 'ru', postsRu) +
    bottomRu;
  mkdirSync(join(ROOT, 'ru/blog'), { recursive: true });
  writeFileSync(join(ROOT, 'ru/blog', `${post.slug}.html`), html);
}

if (postsRu.length) {
  const cardsRu = postsRu
    .map(
      (p) => `          <div class="col-lg-4 col-md-6">
            <a class="post-card wow fadeInUp" href="/ru/blog/${p.slug}">
              <h3>${p.title}</h3>
              <p>${p.description}</p>
              <p class="post-meta">${ruDate(p.date)}</p>
            </a>
          </div>`
    )
    .join('\n');
  const html =
    head({
      title: BLOG_RU_TITLE,
      desc: BLOG_RU_DESC,
      url: `${BASE}ru/blog`,
      ogType: 'website',
      lang: 'ru',
      alternates: { az: `${BASE}bloq`, ru: `${BASE}ru/blog`, 'x-default': `${BASE}bloq` },
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: 'Блог Webify',
          url: `${BASE}ru/blog`,
          inLanguage: 'ru',
          publisher: { '@id': `${BASE}#organization` },
          blogPost: postsRu.map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${BASE}ru/blog/${p.slug}`, datePublished: p.date })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Главная', item: `${BASE}ru` },
            { '@type': 'ListItem', position: 2, name: 'Блог', item: `${BASE}ru/blog` },
          ],
        },
      ],
    }).replace('  </head>', BLOG_CSS + '  </head>') +
    bodyStartRu.replace('data-lang="az" data-href="/"', 'data-lang="az" data-href="/bloq"') +
    pageHeader({ h1: 'Блог <span>Webify</span>', crumbs: [{ name: 'Главная', url: '/ru' }, { name: 'Блог' }] }) +
    `    <section class="seo-landing">
      <div class="container">
        <div class="row">
          <div class="col-lg-10">
            <div class="section-title">
              <h3 class="wow fadeInUp">Статьи</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">О сайтах, SEO и онлайн-<span>продажах</span></h2>
            </div>
            <div class="seo-landing-text wow fadeInUp">
              <p>
                Практичные статьи о создании и ведении сайтов, стоимости, SEO и
                онлайн-продажах. Пишем на основе реальных проектов для бизнеса
                в Азербайджане.
              </p>
            </div>
          </div>
        </div>
        <div class="row seo-landing-cards">
${cardsRu}
        </div>
      </div>
    </section>

` +
    cta('Хотите заказать сайт?', 'ru') +
    bottomRu;
  writeFileSync(join(ROOT, 'ru/blog', 'index.html'), html);
}

// ---- bloq siyahısı ----
const cards = [...allPosts]
  .sort((a, b) => (a.date < b.date ? 1 : -1))
  .map(
    (p) => `          <div class="col-lg-4 col-md-6">
            <a class="post-card wow fadeInUp" href="/bloq/${p.slug}">
              <h3>${p.title}</h3>
              <p>${p.description}</p>
              <p class="post-meta">${azDate(p.date)}</p>
            </a>
          </div>`
  )
  .join('\n');

const indexHtml =
  head({
    title: BLOG_TITLE,
    desc: BLOG_DESC,
    url: `${BASE}bloq`,
    ogType: 'website',
    alternates: postsRu.length ? { az: `${BASE}bloq`, ru: `${BASE}ru/blog`, 'x-default': `${BASE}bloq` } : null,
    schemas: [
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Webify bloq',
        url: `${BASE}bloq`,
        inLanguage: 'az',
        publisher: { '@id': `${BASE}#organization` },
        blogPost: allPosts.map((p) => ({
          '@type': 'BlogPosting',
          headline: p.title,
          url: `${BASE}bloq/${p.slug}`,
          datePublished: p.date,
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Ana səhifə', item: BASE },
          { '@type': 'ListItem', position: 2, name: 'Bloq', item: `${BASE}bloq` },
        ],
      },
    ],
  }).replace('  </head>', BLOG_CSS + '  </head>') +
  (postsRu.length ? bodyStart.replace('data-lang="ru" data-href="/ru"', 'data-lang="ru" data-href="/ru/blog"') : bodyStart) +
  pageHeader({ h1: 'Webify <span>bloq</span>', crumbs: [{ name: 'Ana Səhifə', url: '/' }, { name: 'Bloq' }] }) +
  `    <section class="seo-landing">
      <div class="container">
        <div class="row">
          <div class="col-lg-10">
            <div class="section-title">
              <h3 class="wow fadeInUp">Məqalələr</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">Sayt, SEO və onlayn <span>satış</span> haqqında</h2>
            </div>
            <div class="seo-landing-text wow fadeInUp">
              <p>
                Sayt yaradılması, qiymətlər, domen və hostinq, SEO və onlayn satış
                haqqında praktik məqalələr. Hamısı Azərbaycan dilində və real
                layihə təcrübəmizə əsaslanır.
              </p>
            </div>
          </div>
        </div>
        <div class="row seo-landing-cards">
${cards}
        </div>
      </div>
    </section>

` +
  cta('Sayt yaratmaq istəyirsiniz?') +
  bottom;
writeFileSync(join(ROOT, 'bloq', 'index.html'), indexHtml);

// ---- xidmət səhifələri ----
const PAGE_CSS = `    <style>
      .seo-card { height: 100%; padding: 30px; border: 1px solid var(--divider-color); border-radius: 20px; }
      .seo-card h3 { color: var(--white-color); font-size: 20px; margin-bottom: 14px; }
      .seo-card p { color: var(--text-color); line-height: 1.6em; margin: 0; }
      .seo-card-link { display: block; text-decoration: none; transition: border-color 0.3s; }
      .seo-card-link:hover { border-color: var(--accent-color); }
      .seo-card-step { display: block; color: var(--accent-color); font-weight: 700; font-size: 28px; margin-bottom: 14px; }
      .seo-table-wrap { overflow-x: auto; margin-bottom: 24px; }
      .seo-table { width: 100%; min-width: 560px; border-collapse: collapse; }
      .seo-table th, .seo-table td { padding: 16px; border-bottom: 1px solid var(--divider-color); text-align: left; vertical-align: top; line-height: 1.5em; }
      .seo-table th { color: var(--white-color); font-weight: 600; }
      .seo-table td:first-child { color: var(--white-color); font-weight: 600; }
    </style>
`;

// Qiymət: `from` + `to` aralıq kimi, yalnız `from` "...-dan" kimi, heç biri yoxdursa fərdi təklif.
const priceText = (p, lang) => {
  const t = L[lang];
  if (p.from && p.to) return `${t.num(p.from)}–${t.num(p.to)}&nbsp;₼`;
  if (p.from) return t.from(t.num(p.from));
  return t.custom;
};
const linked = (text, url) => (url ? `<a href="${url}">${text}</a>` : text);

// Portfolio blokunda göstərilən iş: şəkil + ad.
const workItem = (w, n, lang) => `          <div class="col-lg-4 col-md-6">
            <div class="work-item wow fadeInUp"${n ? ` data-wow-delay="${n / 10}s"` : ''}>
              <div class="work-image">
                <a href="${w.url}" data-cursor-text="View"${w.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>
                  <figure class="image-anime">
                    <img loading="lazy" decoding="async" src="/images/${w.image}.webp" srcset="/images/${w.image}-800.webp 800w, /images/${w.image}.webp 1400w" sizes="(max-width: 767px) 100vw, (max-width: 991px) 50vw, 33vw" alt="${esc(w.alt)}" />
                  </figure>
                </a>
              </div>
              <div class="work-body">
                <div class="work-content">
                  <h3>${linked(w.title, w.url)}</h3>
                </div>
              </div>
            </div>
          </div>`;

function pageSection(s, i, lang = 'az') {
  let text = '';
  for (const p of s.paras || []) text += `              <p>${p}</p>\n`;
  if (s.list) text += `              <ul class="seo-landing-list">\n${s.list.map((l) => `                <li>${l}</li>`).join('\n')}\n              </ul>\n`;
  const table = s.prices
    ? { head: s.priceHead || L[lang].priceHead, rows: s.prices.map((p) => [linked(p.name, p.url), p.for, p.days, priceText(p, lang)]) }
    : s.table;
  if (table)
    text += `              <div class="seo-table-wrap">
                <table class="seo-table">
                  <thead><tr>${table.head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead>
                  <tbody>
${table.rows.map((r) => `                    <tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}
                  </tbody>
                </table>
              </div>\n`;
  for (const p of s.after || []) text += `              <p>${p}</p>\n`;
  const btns = s.buttons
    ? `            <div class="seo-landing-btns wow fadeInUp">\n${s.buttons.map((b) => `              <a href="${b.url}" class="btn-default"${b.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${b.text}</a>`).join('\n')}\n            </div>\n`
    : '';
  const col = s.cards && s.cards.length % 3 === 0 ? 'col-lg-4' : 'col-lg-3';
  const cards = s.cards
    ? `        <div class="row seo-landing-cards">
${s.cards
  .map((c, n) => {
    const step = s.steps ? `              <span class="seo-card-step">${String(n + 1).padStart(2, '0')}</span>\n` : '';
    const inner = `${step}              <h3>${c.title}</h3>\n              <p>${c.text}</p>`;
    return `          <div class="${col} col-md-6">
            ${c.url ? `<a class="seo-card seo-card-link wow fadeInUp" href="${c.url}">` : '<div class="seo-card wow fadeInUp">'}
${inner}
            ${c.url ? '</a>' : '</div>'}
          </div>`;
  })
  .join('\n')}
        </div>\n`
    : '';
  const works = s.works
    ? `        <div class="row">
${s.works.map((w, n) => workItem(w, n, lang)).join('\n')}
        </div>
        <div class="seo-landing-btns wow fadeInUp">
          <a href="/portfolio" class="btn-default">${L[lang].worksBtn}</a>
        </div>\n`
    : '';
  return `    <section class="seo-landing${i % 2 ? ' seo-landing-alt' : ''}">
      <div class="container">
        <div class="row">
          <div class="col-lg-10">
            <div class="section-title">
              <h3 class="wow fadeInUp">${s.eyebrow}</h3>
              <h2 class="text-anime-style-2" data-cursor="-opaque">${s.h2}</h2>
            </div>
${text ? `            <div class="seo-landing-text wow fadeInUp">\n${text}            </div>\n` : ''}${btns}          </div>
        </div>
${cards}${works}      </div>
    </section>

`;
}

function pageSchemas(page) {
  const url = `${BASE}${page.slug}`;
  const t = L[page.lang || 'az'];
  // Qiymətlər aralıq kimi verildiyi üçün tək "price" yox, PriceSpecification (min/max) yazırıq.
  const offers = page.sections
    .flatMap((s) => s.prices || [])
    .filter((p) => p.from)
    .map((p) => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: p.offerName || p.name.replace(/<[^>]+>/g, '') },
      priceSpecification: {
        '@type': 'PriceSpecification',
        minPrice: p.from,
        ...(p.to ? { maxPrice: p.to } : {}),
        priceCurrency: 'AZN',
      },
    }));
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      serviceType: page.serviceType,
      name: page.serviceName || page.serviceType,
      description: page.description,
      provider: { '@id': `${BASE}#organization` },
      areaServed: { '@type': 'Country', name: t.country },
      url,
      ...(offers.length
        ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: page.serviceName || page.serviceType, itemListElement: offers } }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: t.homeSchema, item: `${BASE}${t.homeUrl.slice(1)}` },
        ...(page.lang === 'ru'
          ? []
          : [{ '@type': 'ListItem', position: 2, name: t.servicesSchema, item: `${BASE}${t.servicesUrl.slice(1)}` }]),
        { '@type': 'ListItem', position: page.lang === 'ru' ? 2 : 3, name: page.crumb, item: url },
      ],
    },
  ];
  if (page.faq?.length)
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/<[^>]+>/g, '') },
      })),
    });
  return schemas;
}

// AZ ↔ RU cütləri: hreflang və dil seçimindəki keçid bunlardan qurulur.
const PAIRS = pages.filter((p) => p.lang === 'ru' && p.az).map((p) => [p.az, p.slug]);
const ruOf = (slug) => PAIRS.find(([az]) => az === slug)?.[1];
const azOf = (slug) => PAIRS.find(([, ru]) => ru === slug)?.[0];

for (const page of pages) {
  const lang = page.lang || 'az';
  const t = L[lang];
  const pair = lang === 'ru' ? azOf(page.slug) : ruOf(page.slug);
  const azSlug = lang === 'ru' ? pair : page.slug;
  const ruSlug = lang === 'ru' ? page.slug : pair;
  const alternates =
    azSlug !== undefined && ruSlug !== undefined
      ? { az: `${BASE}${azSlug}`, ru: `${BASE}${ruSlug}`, 'x-default': `${BASE}${azSlug}` }
      : null;
  // Rusca "Xidmətlər" səhifəsi yoxdur, ona görə yol qısadır: Главная > səhifə.
  const crumbs =
    lang === 'ru'
      ? [{ name: t.home, url: t.homeUrl }, { name: page.crumb }]
      : [{ name: t.home, url: t.homeUrl }, { name: t.services, url: t.servicesUrl }, { name: page.crumb }];
  // Dil seçimindəki digər dil həmin səhifənin cütünə aparır, cütü yoxdursa ana səhifəyə.
  const start =
    lang === 'ru'
      ? bodyStartRu.replace('data-lang="az" data-href="/"', `data-lang="az" data-href="/${azSlug || ''}"`)
      : bodyStart.replace('data-lang="ru" data-href="/ru"', `data-lang="ru" data-href="/${ruSlug || 'ru'}"`);
  const html =
    head({
      title: page.metaTitle,
      desc: page.description,
      url: `${BASE}${page.slug}`,
      schemas: pageSchemas(page),
      ogType: 'website',
      lang,
      alternates,
    }).replace('  </head>', BLOG_CSS + PAGE_CSS + '  </head>') +
    start +
    pageHeader({ h1: page.h1, crumbs }) +
    page.sections.map((s, i) => pageSection(s, i, lang)).join('') +
    faqSection(page.faq, lang) +
    cta(page.cta || t.ctaDefault, lang) +
    (lang === 'ru' ? bottomRu : bottom);
  const file = page.slug === 'ru' ? 'ru/index.html' : `${page.slug}.html`;
  mkdirSync(dirname(join(ROOT, file)), { recursive: true });
  writeFileSync(join(ROOT, file), html);
}

// ---- sitemap ----
// lastmod uydurulmur: faylın son git commit tarixi götürülür (commit olunmayıbsa bu gün).
const today = new Date().toISOString().slice(0, 10);
const fileDate = (file) => {
  try {
    if (execSync(`git status --porcelain -- "${file}"`, { cwd: ROOT }).toString().trim()) return today;
    return execSync(`git log -1 --format=%cs -- "${file}"`, { cwd: ROOT }).toString().trim() || today;
  } catch {
    return today;
  }
};
const staticPages = [
  ['', '1.0', 'index.html'],
  ['sayt-hazirlanmasi', '0.9'],
  ['sayt-sifarisi', '0.9'],
  ['sayt-qiymetleri', '0.9'],
  ['korporativ-sayt', '0.8'],
  ['onlayn-magaza-yaradilmasi', '0.8'],
  ['klinika-sayti', '0.8'],
  ['dasinmaz-emlak-sayti', '0.8'],
  ['turizm-sayti-sifarisi', '0.8'],
  ['mobil-tetbiq-hazirlanmasi', '0.8'],
  ['seo-xidmeti', '0.8'],
  ['services', '0.8'],
  ['bloq', '0.8', 'bloq/index.html'],
  ['sayt-nece-yaradilir', '0.7'],
  ['portfolio', '0.7'],
  ['about', '0.6'],
  ['contact', '0.6'],
  ['ru', '0.8', 'ru/index.html'],
  ['ru/stoimost-sayta', '0.7'],
  ['ru/korporativnyy-sayt', '0.7'],
  ['ru/internet-magazin', '0.7'],
  ['ru/mobilnoe-prilozhenie', '0.7'],
];
const urls = [
  ...staticPages.map(([p, pr, file]) => [`${BASE}${p}`, fileDate(file || `${p}.html`), pr]),
  ...allPosts.map((p) => [`${BASE}bloq/${p.slug}`, p.updated || p.date, '0.6']),
  ...(postsRu.length ? [[`${BASE}ru/blog`, fileDate('ru/blog/index.html'), '0.7']] : []),
  ...postsRu.map((p) => [`${BASE}ru/blog/${p.slug}`, p.updated || p.date, '0.6']),
];
writeFileSync(
  join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(([u, d, pr]) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${d}</lastmod>\n    <priority>${pr}</priority>\n  </url>`).join('\n') +
    `\n</urlset>\n`
);

console.log(`${posts.length} məqalə + ${postsRu.length} rusca məqalə + bloq siyahısı + ${pages.length} xidmət səhifəsi yaradıldı, sitemap-də ${urls.length} ünvan var.`);
console.log(readdirSync(join(ROOT, 'bloq')).join(', '));
