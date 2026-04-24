"use client";

import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect, useState } from "react";

/**
 * TipTap rich editor for the admin article body.
 *
 * The surrounding form keeps a hidden <input name="body"> that mirrors the
 * editor's current HTML, so FormData picks it up without any changes to
 * the server action.
 *
 * Keeps to a deliberately small toolbar: headings H2/H3, bold, italic,
 * link, list, quote, inline image (URL prompt), horizontal rule. Anything
 * more baroque we add when an editor actually asks for it.
 */

type Props = {
  name: string;
  initialHtml: string;
  placeholder?: string;
};

export function TipTapEditor({ name, initialHtml, placeholder }: Props) {
  const [html, setHtml] = useState(initialHtml);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noreferrer noopener" },
      }),
      Image,
      Placeholder.configure({
        placeholder: placeholder ?? "Start writing…",
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class:
          "prose-body min-h-[400px] font-[family-name:var(--font-display)] text-[color:var(--admin-text)] leading-[1.65] text-base focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => {
      setHtml(editor.getHTML());
    },
  });

  // Keep content synced if parent resets initialHtml.
  useEffect(() => {
    if (editor && editor.getHTML() !== initialHtml && initialHtml !== html) {
      editor.commands.setContent(initialHtml, { emitUpdate: false });
      setHtml(initialHtml);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialHtml]);

  return (
    <div className="border border-[color:var(--admin-rule)] bg-[color:var(--admin-surface)]">
      <Toolbar editor={editor} />
      <div className="px-4 py-3">
        <EditorContent editor={editor} />
      </div>
      {/* Hidden mirror so the parent <form> picks the body up in FormData. */}
      <input type="hidden" name={name} value={html} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return <div className="h-10 border-b border-[color:var(--admin-rule)]" />;

  const btn = (active: boolean) =>
    `px-2 py-1 text-xs font-[family-name:var(--font-ui)] uppercase tracking-wider transition-colors ${
      active
        ? "bg-[color:var(--admin-accent)] text-[color:var(--admin-surface)]"
        : "text-[color:var(--admin-muted)] hover:text-[color:var(--admin-text)]"
    }`;

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-[color:var(--admin-rule)] bg-[color:var(--admin-bg)] px-3 py-2">
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={btn(editor.isActive("heading", { level: 2 }))}
      >
        H2
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        className={btn(editor.isActive("heading", { level: 3 }))}
      >
        H3
      </button>
      <span className="mx-1 h-5 w-px bg-[color:var(--admin-rule)]" />
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={btn(editor.isActive("bold"))}
      >
        B
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={btn(editor.isActive("italic"))}
      >
        <span className="italic">I</span>
      </button>
      <span className="mx-1 h-5 w-px bg-[color:var(--admin-rule)]" />
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={btn(editor.isActive("bulletList"))}
      >
        • list
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={btn(editor.isActive("orderedList"))}
      >
        1. list
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={btn(editor.isActive("blockquote"))}
      >
        quote
      </button>
      <span className="mx-1 h-5 w-px bg-[color:var(--admin-rule)]" />
      <button
        type="button"
        onClick={() => {
          const url = window.prompt("Link URL:", "https://");
          if (!url) return;
          if (url === "") {
            editor.chain().focus().unsetLink().run();
            return;
          }
          editor.chain().focus().setLink({ href: url }).run();
        }}
        className={btn(editor.isActive("link"))}
      >
        link
      </button>
      <button
        type="button"
        onClick={() => {
          const url = window.prompt("Image URL:", "https://");
          if (!url) return;
          editor.chain().focus().setImage({ src: url }).run();
        }}
        className={btn(false)}
      >
        image
      </button>
      <button
        type="button"
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className={btn(false)}
      >
        hr
      </button>
    </div>
  );
}
