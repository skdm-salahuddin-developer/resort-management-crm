import React, { useEffect, useRef, useState } from "react";
import { Button, Tooltip } from "antd";
import {
  FaBold,
  FaEye,
  FaItalic,
  FaListOl,
  FaListUl,
  FaPen,
  FaRedo,
  FaRemoveFormat,
  FaUnderline,
  FaUndo,
} from "react-icons/fa";

const TOOLBAR_STYLE = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 8,
  padding: "8px 10px",
  borderBottom: "1px solid #e2e8f0",
  background: "#f8fafc",
  borderTopLeftRadius: 8,
  borderTopRightRadius: 8,
};

const EDITOR_STYLE = {
  minHeight: 280,
  maxHeight: 480,
  overflowY: "auto",
  padding: "14px 16px",
  outline: "none",
  fontSize: 13.5,
  lineHeight: 1.65,
  color: "#1e293b",
  background: "#ffffff",
  borderBottomLeftRadius: 8,
  borderBottomRightRadius: 8,
};

const sanitizePreviewHtml = (raw) => {
  if (!raw || typeof window === "undefined") return raw || "";
  const doc = new DOMParser().parseFromString(String(raw), "text/html");
  doc.querySelectorAll("script, iframe, object, embed, style").forEach((el) => el.remove());
  doc.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = String(attr.value || "").trim().toLowerCase();
      if (name.startsWith("on") || val.startsWith("javascript:")) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
};

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Start typing policy details...",
}) {
  const editorRef = useRef(null);
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    if (previewMode || !editorRef.current) return;
    if (editorRef.current.innerHTML !== (value || "")) {
      editorRef.current.innerHTML = value || "";
    }
  }, [value, previewMode]);

  const exec = (cmd, arg = null) => {
    if (previewMode) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    if (onChange && editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleInput = () => {
    if (onChange && editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const applyBlock = (tag) => {
    exec("formatBlock", tag);
  };

  return (
    <div
      style={{
        border: "1px solid #cbd5e1",
        borderRadius: 8,
        background: "#ffffff",
      }}
    >
      <div style={TOOLBAR_STYLE}>
        <div className="d-flex flex-wrap align-items-center gap-1">
          <Tooltip title="Paragraph">
            <Button
              size="small"
              disabled={previewMode}
              onMouseDown={(e) => {
                e.preventDefault();
                applyBlock("p");
              }}
              style={{ fontSize: 11.5, fontWeight: 600 }}
            >
              P
            </Button>
          </Tooltip>
          <Tooltip title="Heading">
            <Button
              size="small"
              disabled={previewMode}
              onMouseDown={(e) => {
                e.preventDefault();
                applyBlock("h4");
              }}
              style={{ fontSize: 11.5, fontWeight: 700 }}
            >
              H
            </Button>
          </Tooltip>

          <span style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

          <Tooltip title="Bold">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaBold size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("bold");
              }}
            />
          </Tooltip>
          <Tooltip title="Italic">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaItalic size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("italic");
              }}
            />
          </Tooltip>
          <Tooltip title="Underline">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaUnderline size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("underline");
              }}
            />
          </Tooltip>

          <span style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

          <Tooltip title="Bullet list">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaListUl size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("insertUnorderedList");
              }}
            />
          </Tooltip>
          <Tooltip title="Numbered list">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaListOl size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("insertOrderedList");
              }}
            />
          </Tooltip>

          <span style={{ width: 1, height: 18, background: "#cbd5e1", margin: "0 4px" }} />

          <Tooltip title="Undo">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaUndo size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("undo");
              }}
            />
          </Tooltip>
          <Tooltip title="Redo">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaRedo size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("redo");
              }}
            />
          </Tooltip>
          <Tooltip title="Clear formatting">
            <Button
              size="small"
              disabled={previewMode}
              icon={<FaRemoveFormat size={11} />}
              onMouseDown={(e) => {
                e.preventDefault();
                exec("removeFormat");
              }}
            />
          </Tooltip>
        </div>

        <Button
          size="small"
          type={previewMode ? "primary" : "default"}
          icon={previewMode ? <FaPen size={10} /> : <FaEye size={11} />}
          onClick={() => setPreviewMode((p) => !p)}
          style={
            previewMode
              ? { background: "#16284c", borderColor: "#16284c", fontWeight: 600 }
              : { fontWeight: 600 }
          }
        >
          {previewMode ? "Edit" : "Preview"}
        </Button>
      </div>

      {previewMode ? (
        <div
          className="cnr-rte-content"
          style={EDITOR_STYLE}
          dangerouslySetInnerHTML={{
            __html:
              sanitizePreviewHtml(value) ||
              `<p style="color:#94a3b8;margin:0;">${placeholder}</p>`,
          }}
        />
      ) : (
        <div
          ref={editorRef}
          className="cnr-rte-content"
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          data-placeholder={placeholder}
          style={EDITOR_STYLE}
        />
      )}
    </div>
  );
}
