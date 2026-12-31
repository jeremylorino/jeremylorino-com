import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BLOG_DIR = path.join(ROOT_DIR, 'content', 'blog');
const TEMPLATE_PATH = path.join(ROOT_DIR, 'src', 'experience', 'template.html');
const EXPERIENCE_OUT_DIR = path.join(ROOT_DIR, 'experience-out');

const ARTICLE_PILLAR_CONFIG = {
  // BODY (5)
  'my-first-marathon-a-tactical-error-and-a-family-win': {
    pillar: 'Body',
    sculpture: 'medal',
    sculptureLabel: '26.2 Finisher Medal',
  },
  'h-town-half-marathon-a-humbling-hilly-finish': {
    pillar: 'Body',
    sculpture: 'elevation',
    sculptureLabel: 'Bayou Course Elevation',
  },
  'the-night-before-my-second-half-marathon-a-progress-update': {
    pillar: 'Body',
    sculpture: 'shoe',
    sculptureLabel: 'Stride Form & Footwear',
  },
  '13-1-miles-down-lessons-from-my-first-half-marathon': {
    pillar: 'Body',
    sculpture: 'runner',
    sculptureLabel: 'Striding Runner Form',
  },
  'from-miles-to-milestones-training-for-my-kids-my-mind-and-a-half-marathon': {
    pillar: 'Body',
    sculpture: 'heartbeat',
    sculptureLabel: 'Endurance Heartbeat',
  },

  // FAMILY (4)
  'when-the-kids-stop-designing-the-weekend': {
    pillar: 'Family',
    sculpture: 'diamond',
    sculptureLabel: 'Evening Ballpark Lights',
  },
  'raising-humans-in-the-age-of-ai': {
    pillar: 'Family',
    sculpture: 'tree',
    sculptureLabel: 'Roots & Canopy Tree',
  },
  'everything-is-a-test-the-unpredictable-nature-of-lifes-tests': {
    pillar: 'Family',
    sculpture: 'compass',
    sculptureLabel: 'Life Compass Rose',
  },
  'everything-is-a-test-introduction': {
    pillar: 'Family',
    sculpture: 'home',
    sculptureLabel: 'Hearth & Home',
  },

  // WORK (8)
  'rethinking-growth-the-economics-of-vehicle-repairs': {
    pillar: 'Work',
    sculpture: 'gear',
    sculptureLabel: 'Precision Drive Gear',
  },
  'creating-aluminum-chessmen': {
    pillar: 'Work',
    sculpture: 'chess',
    sculptureLabel: 'CNC Aluminum Chessman',
  },
  'idealizing-the-startup': {
    pillar: 'Work',
    sculpture: 'rocket',
    sculptureLabel: 'Orbital Launch Vehicle',
  },
  'cloud-functions-create-test-deploy': {
    pillar: 'Work',
    sculpture: 'cloud',
    sculptureLabel: 'Serverless Cloud Mesh',
  },
  'management-is-dead': {
    pillar: 'Work',
    sculpture: 'network',
    sculptureLabel: 'Mentorship Constellation',
  },
  'stream-twitter-data-into-bigquery-with-cloud-dataprep': {
    pillar: 'Work',
    sculpture: 'pipeline',
    sculptureLabel: 'Streaming Data Helix',
  },
  'selling-experiences-not-products': {
    pillar: 'Work',
    sculpture: 'prism',
    sculptureLabel: 'Experience Prism',
  },
  'a-product-development-culture': {
    pillar: 'Work',
    sculpture: 'terminal',
    sculptureLabel: 'Systems Terminal',
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseScalar(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    if (trimmed.startsWith('"')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return trimmed.slice(1, -1);
      }
    }
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(fileContents) {
  const normalized = fileContents.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { data: {}, content: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return { data: {}, content: normalized };
  }

  const rawFrontmatter = normalized.slice(4, endIdx);
  const content = normalized.slice(endIdx + 5).trim();
  const data = {};
  let currentArrayKey = null;

  for (const line of rawFrontmatter.split('\n')) {
    if (!line.trim()) continue;
    if (currentArrayKey && /^\s+-\s+/.test(line)) {
      data[currentArrayKey].push(parseScalar(line.replace(/^\s+-\s+/, '')));
      continue;
    }
    currentArrayKey = null;
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const rest = line.slice(colonIdx + 1).trim();
    if (rest === '') {
      data[key] = [];
      currentArrayKey = key;
    } else {
      data[key] = parseScalar(rest);
    }
  }
  return { data, content };
}

function renderInlineHtml(text) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let result = '';
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      result += `<strong>${renderInlineHtml(token.slice(2, -2))}</strong>`;
    } else if (token.startsWith('*') && token.endsWith('*')) {
      result += `<em>${renderInlineHtml(token.slice(1, -1))}</em>`;
    } else if (token.startsWith('`') && token.endsWith('`')) {
      result += `<code>${escapeHtml(token.slice(1, -1))}</code>`;
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const safeHref = escapeHtml(href);
        result += `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${renderInlineHtml(label)}</a>`;
      } else {
        result += escapeHtml(token);
      }
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    result += escapeHtml(text.slice(lastIndex));
  }
  return result;
}

function isItalicCaption(line) {
  if (!line) return null;
  const t = line.trim();
  if (t.startsWith('*') && t.endsWith('*') && !t.startsWith('**') && t.length > 2) {
    return t.slice(1, -1).trim();
  }
  return null;
}

function parseCodeHeader(meta) {
  const trimmed = meta.trim();
  const titleMatch = /title="([^"]+)"/.exec(trimmed);
  const title = titleMatch ? titleMatch[1] : undefined;
  const lang = trimmed.replace(/title="[^"]+"/, '').trim() || 'text';
  return { lang, title };
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.startsWith('```')) {
      const { lang, title } = parseCodeHeader(line.slice(3));
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const caption = isItalicCaption(lines[i]);
      if (caption) i++;

      const headerTitle = escapeHtml(title ?? lang);
      const langBadge = title
        ? `<span class="code-lang">${escapeHtml(lang)}</span>`
        : '';
      const figcap = caption
        ? `<figcaption>${renderInlineHtml(caption)}</figcaption>`
        : '';

      html.push(
        `<figure class="code-figure"><div class="code-card"><div class="code-header"><span>${headerTitle}</span>${langBadge}</div><pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre></div>${figcap}</figure>`
      );
      continue;
    }

    if (/^---+$/.test(line)) {
      html.push('<hr />');
      i++;
      continue;
    }

    const headingMatch = /^(#{2,4})\s+(.*)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      html.push(`<h${level}>${renderInlineHtml(headingMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    const linkedImgMatch = /^\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)$/.exec(line);
    if (linkedImgMatch) {
      const [, alt, imgSrc, targetUrl] = linkedImgMatch;
      i++;
      const caption = isItalicCaption(lines[i]);
      if (caption) i++;
      const fallbackUrl = imgSrc.startsWith('/')
        ? `https://jeremylorino.com${imgSrc}`
        : imgSrc;
      const figcap = caption
        ? `<figcaption>${renderInlineHtml(caption)}</figcaption>`
        : '';
      html.push(
        `<figure class="media-figure"><a class="video-card" href="${escapeHtml(targetUrl)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(alt || 'Video demo')}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackUrl)}'" /><span class="video-pill">Watch Video Demo ↗</span></a>${figcap}</figure>`
      );
      continue;
    }

    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(line);
    if (imgMatch) {
      const [, alt, src] = imgMatch;
      i++;
      const caption = isItalicCaption(lines[i]);
      if (caption) i++;
      const fallbackUrl = src.startsWith('/')
        ? `https://jeremylorino.com${src}`
        : src;
      const figcap = caption
        ? `<figcaption>${renderInlineHtml(caption)}</figcaption>`
        : '';
      html.push(
        `<figure class="media-figure"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt || caption || 'Article illustration')}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackUrl)}'" />${figcap}</figure>`
      );
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      html.push(
        `<blockquote>${quoteLines.map((q) => `<p>${renderInlineHtml(q)}</p>`).join('')}</blockquote>`
      );
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      html.push(`<ul>${items.map((it) => `<li>${renderInlineHtml(it)}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      html.push(`<ol>${items.map((it) => `<li>${renderInlineHtml(it)}</li>`).join('')}</ol>`);
      continue;
    }

    const paraLines = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        /^(#{2,4})\s+/.test(cur) ||
        cur.startsWith('```') ||
        cur.startsWith('>') ||
        /^!\[([^\]]*)\]\(([^)]+)\)$/.test(cur) ||
        /^\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)$/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^---+$/.test(cur)
      ) {
        if (paraLines.length === 0 && cur) {
          paraLines.push(cur);
          i++;
        }
        break;
      }
      paraLines.push(cur);
      i++;
    }
    html.push(`<p>${renderInlineHtml(paraLines.join(' '))}</p>`);
  }

  return html.join('\n');
}

function formatDate(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return dateStr;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

function inferFallbackPillar(category) {
  if (category === 'Running & Endurance') {
    return { pillar: 'Body', sculpture: 'runner', sculptureLabel: 'Striding Runner Form' };
  }
  if (category === 'Family & Philosophy') {
    return { pillar: 'Family', sculpture: 'tree', sculptureLabel: 'Roots & Canopy Tree' };
  }
  return { pillar: 'Work', sculpture: 'terminal', sculptureLabel: 'Systems Terminal' };
}

function loadArticles() {
  const files = fs.readdirSync(BLOG_DIR).filter((f) => f.endsWith('.md'));
  const articles = files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(BLOG_DIR, file), 'utf-8');
    const { data, content } = parseFrontmatter(raw);
    const mapping =
      ARTICLE_PILLAR_CONFIG[slug] ?? inferFallbackPillar(data.category);

    return {
      slug,
      title: data.title ?? slug,
      subtitle: data.subtitle ?? '',
      summary: data.summary ?? '',
      publishedAt: data.publishedAt ?? '',
      dateFormatted: formatDate(data.publishedAt ?? ''),
      readingTime: data.readingTime ?? '3 min read',
      originalCategory: data.category ?? '',
      pillar: mapping.pillar,
      sculpture: mapping.sculpture,
      sculptureLabel: mapping.sculptureLabel,
      tags: Array.isArray(data.tags) ? data.tags : [],
      coverImage: data.coverImage ?? '',
      coverCaption: data.coverCaption ?? '',
      url: `https://jeremylorino.com/blog/${slug}`,
      mediumUrl: data.mediumUrl ?? '',
      contentHtml: markdownToHtml(content),
    };
  });

  articles.sort((a, b) => {
    if (a.publishedAt === b.publishedAt) return a.title.localeCompare(b.title);
    return a.publishedAt > b.publishedAt ? -1 : 1;
  });

  return articles;
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Missing template at ${TEMPLATE_PATH}`);
  }

  const articles = loadArticles();
  if (articles.length !== 17) {
    console.warn(`Expected 17 articles, found ${articles.length}`);
  }

  const counts = { Body: 0, Family: 0, Work: 0 };
  for (const a of articles) {
    counts[a.pillar] = (counts[a.pillar] || 0) + 1;
  }

  const payload = JSON.stringify(articles).replace(/<\//g, '<\\/');
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf-8');
  if (!template.includes('__EXPERIENCE_ARTICLES_JSON__')) {
    throw new Error('Template missing __EXPERIENCE_ARTICLES_JSON__ placeholder');
  }
  const builtHtml = template.replace('__EXPERIENCE_ARTICLES_JSON__', () => payload);

  // 1. Write standalone repo-root experience_zone.html
  fs.writeFileSync(path.join(ROOT_DIR, 'experience_zone.html'), builtHtml, 'utf-8');

  // 2. Write into public/ for Next.js static export (available at /experience_zone.html and /experience)
  fs.writeFileSync(path.join(ROOT_DIR, 'public', 'experience_zone.html'), builtHtml, 'utf-8');
  const publicExpDir = path.join(ROOT_DIR, 'public', 'experience');
  fs.mkdirSync(publicExpDir, { recursive: true });
  fs.writeFileSync(path.join(publicExpDir, 'index.html'), builtHtml, 'utf-8');

  // 3. Write dedicated subdomain bundle for experience.jeremylorino.com (Firebase target: experience)
  fs.rmSync(EXPERIENCE_OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(EXPERIENCE_OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(EXPERIENCE_OUT_DIR, 'index.html'), builtHtml, 'utf-8');
  fs.writeFileSync(path.join(EXPERIENCE_OUT_DIR, 'experience_zone.html'), builtHtml, 'utf-8');

  copyDirRecursive(
    path.join(ROOT_DIR, 'public', 'images', 'blog'),
    path.join(EXPERIENCE_OUT_DIR, 'images', 'blog')
  );
  const headshotSrc = path.join(ROOT_DIR, 'public', 'headshot.jpg');
  if (fs.existsSync(headshotSrc)) {
    fs.copyFileSync(headshotSrc, path.join(EXPERIENCE_OUT_DIR, 'headshot.jpg'));
  }
  const faviconSrc = path.join(ROOT_DIR, 'src', 'app', 'favicon.ico');
  if (fs.existsSync(faviconSrc)) {
    fs.copyFileSync(faviconSrc, path.join(EXPERIENCE_OUT_DIR, 'favicon.ico'));
  }

  console.log(
    `Built Experience Zone with ${articles.length} articles (Body=${counts.Body}, Family=${counts.Family}, Work=${counts.Work}).`
  );
}

main();
