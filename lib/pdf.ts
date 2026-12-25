export function renderReactToHtml(css: string, content: string) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>${css}</style>
        <meta charset="utf-8" />
      </head>
      <body style="background-color: oklch(1 0 0); color: oklch(0.145 0 0)">
        ${content}
      </body>
    </html>
  `;
}
