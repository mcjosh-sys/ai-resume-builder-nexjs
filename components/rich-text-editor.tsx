"use client";

import { ContentEditable } from "@/components/editor/editor-ui/content-editable";
import { AutoLinkPlugin } from "@/components/editor/plugins/auto-link-plugin";
import { FloatingLinkEditorPlugin } from "@/components/editor/plugins/floating-link-editor-plugin";
import { ToolbarPlugin } from "@/components/editor/plugins/toolbar/toolbar-plugin";
import { editorTheme } from "@/components/editor/themes/editor-theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AutoLinkNode, LinkNode } from "@lexical/link";
import { ListItemNode, ListNode } from "@lexical/list";
import { ClickableLinkPlugin } from "@lexical/react/LexicalClickableLinkPlugin";
import {
  InitialConfigType,
  LexicalComposer,
} from "@lexical/react/LexicalComposer";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { HeadingNode, QuoteNode } from "@lexical/rich-text";
import {
  $createParagraphNode,
  $getRoot,
  CLEAR_HISTORY_COMMAND,
  HISTORY_MERGE_TAG,
  ParagraphNode,
  TextNode,
} from "lexical";
import { useEffect, useRef, useState } from "react";
import { AutocompleteNode } from "./editor/nodes/autocomplete-node";
import { AutocompletePlugin } from "./editor/plugins/autocomplete-plugin";
import { LinkPlugin } from "./editor/plugins/link-plugin";
import { BlockFormatDropDown } from "./editor/plugins/toolbar/block-format-toolbar-plugin";
import { FormatBulletedList } from "./editor/plugins/toolbar/block-format/format-bulleted-list";
import { FormatHeading } from "./editor/plugins/toolbar/block-format/format-heading";
import { FormatNumberedList } from "./editor/plugins/toolbar/block-format/format-numbered-list";
import { FormatParagraph } from "./editor/plugins/toolbar/block-format/format-paragraph";
import { FontFormatToolbarPlugin } from "./editor/plugins/toolbar/font-format-toolbar-plugin";
import { LinkToolbarPlugin } from "./editor/plugins/toolbar/link-toolbar-plugin";
import {
  htmlToEditorState,
  isSerializedRichText,
} from "./editor/utils/rich-text-conversions";

const editorConfig: InitialConfigType = {
  namespace: "editor",
  onError: (error) => {
    console.error(error);
  },
  editable: true,
  theme: editorTheme,
  nodes: [
    HeadingNode,
    ParagraphNode,
    TextNode,
    QuoteNode,
    ListNode,
    ListItemNode,
    LinkNode,
    AutoLinkNode,
    AutocompleteNode,
  ],
};

export default function RichTextEditor({
  placeholder = "Type something...",
  value,
  onChange,
}: {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  // Read once: LexicalComposer creates its editor on mount and ignores later
  // config. Changes to `value` after that go through ValueSyncPlugin.
  const [initialConfig] = useState<InitialConfigType>(() => ({
    ...editorConfig,
    editorState: isSerializedRichText(value) ? value : undefined,
  }));

  return (
    <div className="bg-background w-full overflow-hidden rounded-lg border shadow-sm">
      <LexicalComposer initialConfig={initialConfig}>
        <TooltipProvider>
          <Plugins placeholder={placeholder} />
          <HistoryPlugin />
          <ValueSyncPlugin
            value={value}
            onChange={onChange}
            loaded={isSerializedRichText(value) ? value : undefined}
          />
        </TooltipProvider>
      </LexicalComposer>
    </div>
  );
}

/** Marks updates that load an outside value, so they aren't sent back out. */
const VALUE_SYNC_TAG = "value-sync";

/**
 * Two-way sync between the editor and a form value, without remounting.
 *
 * Edits go out through `onChange` as serialized editor state. A new `value`
 * coming in is loaded into the running editor, unless it's the value the
 * editor last sent or loaded. Remounting the editor for every new value (what
 * this replaced) dropped focus after each keystroke, because every edit comes
 * straight back in as `value`.
 */
function ValueSyncPlugin({
  value,
  onChange,
  loaded,
}: {
  value?: string;
  onChange?: (value: string) => void;
  /** The value the editor was created with, if any. */
  loaded?: string;
}) {
  const [editor] = useLexicalComposerContext();
  // The value the editor holds: the last one it sent out or loaded.
  const currentRef = useRef<string | undefined>(loaded);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(
    () =>
      editor.registerUpdateListener(
        ({ editorState, prevEditorState, dirtyElements, dirtyLeaves, tags }) => {
          // Same filters as Lexical's OnChangePlugin (selection-only changes,
          // history merges such as autocomplete hints, the first render), plus
          // our own loads.
          if (tags.has(VALUE_SYNC_TAG) || tags.has(HISTORY_MERGE_TAG)) return;
          if (dirtyElements.size === 0 && dirtyLeaves.size === 0) return;
          if (prevEditorState.isEmpty()) return;
          const json = JSON.stringify(editorState.toJSON());
          if (json === currentRef.current) return;
          currentRef.current = json;
          onChangeRef.current?.(json);
        },
      ),
    [editor],
  );

  useEffect(() => {
    if (value === currentRef.current) return;
    let cancelled = false;

    const load = (serialized: string | null) => {
      // Skip if the user typed (or a newer value arrived) while converting.
      if (cancelled) return;
      currentRef.current = value;
      try {
        if (serialized) {
          editor.setEditorState(editor.parseEditorState(serialized), {
            tag: VALUE_SYNC_TAG,
          });
        } else {
          editor.update(
            () => {
              $getRoot().clear().append($createParagraphNode());
            },
            { tag: VALUE_SYNC_TAG },
          );
        }
        // Undo shouldn't step back to the text this value replaced.
        editor.dispatchCommand(CLEAR_HISTORY_COMMAND, undefined);
      } catch (error) {
        console.error("Couldn't load the rich-text value:", error);
      }
    };

    if (!value) {
      load(null);
    } else if (isSerializedRichText(value)) {
      load(value);
    } else {
      // Plain HTML: stored before the editor saved JSON, or written by the AI.
      htmlToEditorState(value).then(load, (error) =>
        console.error("Error converting HTML to EditorState:", error),
      );
    }

    return () => {
      cancelled = true;
    };
  }, [editor, value]);

  return null;
}

export function Plugins({
  placeholder = "Type something...",
}: {
  placeholder?: string;
}) {
  const [floatingAnchorElem, setAnchorFloatingElem] =
    useState<HTMLDivElement | null>(null);
  const [isLinkEditMode, setIsLinkEditMode] = useState<boolean>(false);

  const onRef = (_floatingAnchorElem: HTMLDivElement | null) => {
    if (_floatingAnchorElem !== null) {
      setAnchorFloatingElem(_floatingAnchorElem);
    }
  };

  return (
    <div className="relative">
      <ToolbarPlugin>
        {({ blockType }) => (
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b bg-muted/30 px-2 py-1.5">
            <BlockFormatDropDown>
              <FormatParagraph />
              <FormatHeading levels={["h1", "h2", "h3"]} />
              <FormatBulletedList />
              <FormatNumberedList />
            </BlockFormatDropDown>
            <div aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <FontFormatToolbarPlugin />
            <div aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
            <LinkToolbarPlugin setIsLinkEditMode={setIsLinkEditMode} />
          </div>
        )}
      </ToolbarPlugin>
      <div className="relative">
        <RichTextPlugin
          contentEditable={
            <div>
              <div className="" ref={onRef}>
                <ContentEditable
                  placeholder={placeholder}
                  className="ContentEditable__root relative block min-h-36 h-auto max-h-72 overflow-y-auto px-5 py-3 text-sm focus:outline-none"
                />
              </div>
            </div>
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
        <ListPlugin />
        <ClickableLinkPlugin />
        <AutoLinkPlugin />
        <LinkPlugin />
        <FloatingLinkEditorPlugin
          anchorElem={floatingAnchorElem}
          isLinkEditMode={isLinkEditMode}
          setIsLinkEditMode={setIsLinkEditMode}
        />
        <AutocompletePlugin />
      </div>
    </div>
  );
}
