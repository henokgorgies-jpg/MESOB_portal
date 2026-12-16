import DOMPurify from 'isomorphic-dompurify';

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
];

const ALLOWED_HTML_ATTR = ['href', 'target', 'rel'];
const ALLOWED_URI_PATTERN = /^(?:https?:|\/(?!\/))/i;

let hookRegistered = false;

function ensureTargetBlankHook(): void {
  if (hookRegistered) {
    return;
  }
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node && typeof node.tagName === 'string' && node.tagName.toUpperCase() === 'A') {
      if (node.getAttribute('target') === '_blank') {
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }
  });
  hookRegistered = true;
}

ensureTargetBlankHook();

export function sanitizeHtml(dirty: string | null | undefined): string {
  if (!dirty || typeof dirty !== 'string') {
    return '';
  }

  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ALLOWED_HTML_TAGS,
    ALLOWED_ATTR: ALLOWED_HTML_ATTR,
    ADD_URI_SAFE_ATTR: ['target', 'rel'],
    ALLOW_DATA_ATTR: false,
    ALLOWED_URI_REGEXP: ALLOWED_URI_PATTERN,
  });
}
