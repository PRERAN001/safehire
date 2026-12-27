import type { BeforeMount } from "@monaco-editor/react";

export const registerEditorThemes: BeforeMount = (monaco) => {
  for (const dark of [true, false]) {
    const ink = dark ? "F5F8FF" : "0A0E17";
    const accent = dark ? "77ADFF" : "075BF5";
    monaco.editor.defineTheme(dark ? "room-dark" : "room-light", {
      base: dark ? "vs-dark" : "vs",
      inherit: false,
      rules: [
        { token: "", foreground: ink },
        { token: "keyword", foreground: accent, fontStyle: "bold" },
        { token: "string", foreground: dark ? "A8D8FF" : "17478F" },
        {
          token: "comment",
          foreground: dark ? "A9B4C8" : "535F73",
          fontStyle: "italic",
        },
      ],
      colors: {
        "editor.background": dark ? "#11141B" : "#FFFFFF",
        "editor.foreground": "#" + ink,
        "editorCursor.foreground": "#" + accent,
        "editorLineNumber.foreground": dark ? "#A9B4C8" : "#535F73",
        "editorLineNumber.activeForeground": "#" + accent,
        "editorWidget.background": dark ? "#1B202B" : "#FFFFFF",
        "editorWidget.border": dark ? "#2C3443" : "#DCE2ED",
        "editor.lineHighlightBackground": dark ? "#171F2D" : "#F2F6FC",
        "editor.selectionBackground": dark ? "#284B82" : "#C3DEFF",
      },
    });
  }
};
