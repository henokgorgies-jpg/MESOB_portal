import xss = require('xss');

const ALLOWED_HTML_TAGS = [
  'p',
  'br',
  'b',
  'strong',
  'i',
  'em',
  'u',
  'ul',
  'ol',
  'li',
  'h2',
  'h3',
  'h4',
  'blockquote',
  'a',
  'span',
] as const;

const ALLOWED_LINK_ATTRS = ['href', 'target', 'rel'];
const ALLOWED_URI_PATTERN = /^(?:https?:|\/(?!\/))/i;
const STRIP_BODY_TAGS = [
  'script',
  'style',
  'noscript',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'textarea',
  'title',
];

const whiteList: xss.IWhiteList = Object.fromEntries(
  ALLOWED_HTML_TAGS.map((tag) => [tag, tag === 'a' ? ALLOWED_LINK_ATTRS : []]),
);

const sanitizer = new xss.FilterXSS({
  whiteList,
  stripIgnoreTag: true,
  stripIgnoreTagBody: STRIP_BODY_TAGS,
  allowCommentTag: false,
  stripBlankChar: true,
  css: false,
  onTagAttr(_tag, name, value, isWhiteAttr) {
    if (!isWhiteAttr) {
      return '';
    }

    const decoded = xss.friendlyAttrValue(value).trim();
    if (!decoded) {
      return '';
    }

    if (name === 'href') {
      const schemeCheck = decoded.replace(/\s+/g, '');
      if (!ALLOWED_URI_PATTERN.test(schemeCheck)) {
        return '';
      }
      return `href="${xss.escapeAttrValue(decoded)}"`;
    }

    if (name === 'target') {
      const lower = decoded.toLowerCase();
      if (lower !== '_blank' && lower !== '_self') {
        return '';
      }
      return `target="${lower}"`;
    }

    if (name === 'rel') {
      return `rel="${xss.escapeAttrValue(decoded)}"`;
    }

    return '';
  },
});

function enforceNoopenerOnBlankTargets(html: string): string {
  return html.replace(/<a\b([^>]*)>/gi, (fullMatch, rawAttrs: string) => {
    if (!/\btarget="_blank"/i.test(rawAttrs)) {
      return fullMatch;
    }
    if (/\brel="[^"]*"/i.test(rawAttrs)) {
      const updated = rawAttrs.replace(/\brel="[^"]*"/i, 'rel="noopener noreferrer"');
      return `<a${updated}>`;
    }
    return `<a${rawAttrs} rel="noopener noreferrer">`;
  });
}

export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty || typeof dirty !== 'string') {
    return '';
  }

  let clean = sanitizer.process(dirty);
  // Fail-closed if an unclosed stripIgnoreTagBody opening tag left a sentinel marker.
  if (!dirty.includes('[removed]')) {
    const unclosedIdx = clean.indexOf('[removed]');
    if (unclosedIdx !== -1) {
      clean = clean.slice(0, unclosedIdx);
    }
  }
  return enforceNoopenerOnBlankTargets(clean);
}
