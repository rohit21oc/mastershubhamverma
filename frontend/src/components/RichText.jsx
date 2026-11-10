import { useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import { Bold, Italic, Underline, Heading2, Heading3, Pilcrow, List, ListOrdered, AlignLeft, AlignCenter, Quote, Link2, Undo2, Redo2, RemoveFormatting } from 'lucide-react';

/* Small visual editor (bold, headings, colour, lists, alignment, links) for the Our Story page, plus the safe renderer. */
const ALLOWED_TAGS = ['p', 'br', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'a', 'blockquote'];
const OK_STYLE = /^(color|text-align|font-weight|font-style|text-decoration(-line)?)$/;

let hooked = false;
function setup() {
  if (hooked) return; hooked = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.hasAttribute?.('style')) {   // keep only a few harmless style properties
      const kept = node.getAttribute('style').split(';').map((d) => d.trim()).filter((d) => OK_STYLE.test(d.split(':')[0].trim().toLowerCase()) && !/url\(|expression|javascript/i.test(d)).join('; ');
      if (kept) node.setAttribute('style', kept); else node.removeAttribute('style');
    }
    if (node.tagName === 'A') { node.setAttribute('target', '_blank'); node.setAttribute('rel', 'noopener noreferrer'); }
  });
}
export const cleanHtml = (html) => { setup(); return DOMPurify.sanitize(html || '', { ALLOWED_TAGS, ALLOWED_ATTR: ['href', 'style', 'target', 'rel'] }); };
export const hasText = (html) => !!(html && html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim());

/** Shows saved rich text on the public site. */
export function RichView({ html, className = '' }) {
  return <div className={`story-rich ${className}`} dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} />;
}

const COLORS = [['#4E0B17', 'Maroon'], ['#9B2335', 'Red'], ['#B8923A', 'Gold'], ['#1F1F1F', 'Black']];
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Visual editor. `initial` is read once; changes are reported through onChange(html). */
export function RichEditor({ initial, onChange }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.innerHTML = cleanHtml(initial); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const emit = () => onChange(cleanHtml(ref.current.innerHTML));
  const run = (cmd, val) => { ref.current.focus(); document.execCommand(cmd, false, val); emit(); };
  const color = (c) => { ref.current.focus(); document.execCommand('styleWithCSS', false, true); document.execCommand('foreColor', false, c); document.execCommand('styleWithCSS', false, false); emit(); };
  const link = () => {
    const url = window.prompt('Link address (https://…)', 'https://');
    if (url && /^(https?:\/\/|mailto:|tel:)/i.test(url)) run('createLink', url);
  };
  const paste = (e) => {   // paste as clean text: paragraphs kept, formatting from other sites dropped
    e.preventDefault();
    const t = e.clipboardData.getData('text/plain');
    document.execCommand('insertHTML', false, t.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join(''));
    emit();
  };
  const Btn = ({ label, onClick, children }) => (
    <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className="grid h-9 w-9 place-items-center rounded text-stone-700 hover:bg-stone-200">{children}</button>
  );
  return (
    <div className="overflow-hidden rounded-lg border border-stone-300 bg-white">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-stone-200 bg-stone-50 p-1.5" role="toolbar" aria-label="Text formatting">
        <Btn label="Bold" onClick={() => run('bold')}><Bold size={16} /></Btn>
        <Btn label="Italic" onClick={() => run('italic')}><Italic size={16} /></Btn>
        <Btn label="Underline" onClick={() => run('underline')}><Underline size={16} /></Btn>
        <span className="mx-1 h-5 w-px bg-stone-300" />
        <Btn label="Big heading" onClick={() => run('formatBlock', 'h2')}><Heading2 size={16} /></Btn>
        <Btn label="Small heading" onClick={() => run('formatBlock', 'h3')}><Heading3 size={16} /></Btn>
        <Btn label="Normal text" onClick={() => run('formatBlock', 'p')}><Pilcrow size={16} /></Btn>
        <Btn label="Quote" onClick={() => run('formatBlock', 'blockquote')}><Quote size={16} /></Btn>
        <span className="mx-1 h-5 w-px bg-stone-300" />
        <Btn label="Bullet list" onClick={() => run('insertUnorderedList')}><List size={16} /></Btn>
        <Btn label="Numbered list" onClick={() => run('insertOrderedList')}><ListOrdered size={16} /></Btn>
        <Btn label="Align left" onClick={() => run('justifyLeft')}><AlignLeft size={16} /></Btn>
        <Btn label="Align centre" onClick={() => run('justifyCenter')}><AlignCenter size={16} /></Btn>
        <Btn label="Add link" onClick={link}><Link2 size={16} /></Btn>
        <span className="mx-1 h-5 w-px bg-stone-300" />
        {COLORS.map(([c, n]) => (
          <button key={c} type="button" title={`Text colour: ${n}`} aria-label={`Text colour ${n}`} onMouseDown={(e) => e.preventDefault()} onClick={() => color(c)}
            className="grid h-9 w-7 place-items-center rounded hover:bg-stone-200"><span className="block h-4 w-4 rounded-full border border-stone-300" style={{ background: c }} /></button>
        ))}
        <span className="mx-1 h-5 w-px bg-stone-300" />
        <Btn label="Clear formatting" onClick={() => run('removeFormat')}><RemoveFormatting size={16} /></Btn>
        <Btn label="Undo" onClick={() => run('undo')}><Undo2 size={16} /></Btn>
        <Btn label="Redo" onClick={() => run('redo')}><Redo2 size={16} /></Btn>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Our story text" lang="hi"
        onInput={emit} onPaste={paste} onBlur={emit} className="story-rich min-h-[320px] max-h-[70vh] overflow-y-auto p-4 outline-none focus:ring-2 focus:ring-stone-300" />
    </div>
  );
}
