// exporter.js
class ChatExporter {
    static generateTOC(messages) {
        let toc = "<h2 class='toc-title'>Table of Contents</h2><ul class='toc-list'>";
        messages.filter(m => m.role === 'user').forEach((m, i) => {
            toc += `<li><a href="#q${i}">Q${i + 1}: ${m.text.substring(0, 60)}...</a></li>`;
        });
        return toc + "</ul><hr/>";
    }

    static generateHTML(messages, config) {
        const toc = this.generateTOC(messages);
        let userCount = 0;
        const body = messages.map(m => {
            const idAttr = m.role === 'user' ? `id="q${userCount++}"` : '';
            return `
            <div ${idAttr} class="message ${m.role}">
                <div class="role-badge">${m.role.toUpperCase()}</div>
                <div class="content">${m.html}</div>
            </div>`;
        }).join('');

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Chat Export</title>
            <style>
                body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; max-width: 900px; margin: 0 auto; padding: 2rem; color: #e1e1e1; background: #0d1117; }
                .message { margin-bottom: 2rem; padding: 1.5rem; border-radius: 8px; border: 1px solid #30363d; }
                .user { background: #161b22; }
                .assistant { background: #0d1117; }
                .role-badge { font-weight: 600; font-size: 0.85rem; margin-bottom: 1rem; color: #58a6ff; letter-spacing: 0.05em; }
                pre { background: #161b22; padding: 1rem; border-radius: 6px; overflow-x: auto; border: 1px solid #30363d; }
                code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
                a { color: #58a6ff; text-decoration: none; }
                a:hover { text-decoration: underline; }
                hr { border: 0; border-top: 1px solid #30363d; margin: 2rem 0; }
            </style>
        </head>
        <body>
            ${config.watermark ? '<div style="text-align:right; font-size: 0.8rem; color: #8b949e;">Exported via ChatFlow Pro</div>' : ''}
            ${toc}
            ${body}
        </body>
        </html>`;
    }

    static downloadBlob(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    static export(format, messages, config) {
        let filtered = messages;
        if (config.hideSystem) filtered = filtered.filter(m => m.role !== 'system');
        if (config.hideReasoning) filtered = filtered.filter(m => m.role !== 'reasoning');

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        
        switch (format.toUpperCase()) {
            case 'JSON':
                this.downloadBlob(JSON.stringify(filtered, null, 2), `chatflow-export-${timestamp}.json`, 'application/json');
                break;
            case 'HTML':
                this.downloadBlob(this.generateHTML(filtered, config), `chatflow-export-${timestamp}.html`, 'text/html');
                break;
            case 'TXT':
            case 'MD':
                const text = filtered.map(m => `### ${m.role.toUpperCase()}\n\n${m.text}`).join('\n\n---\n\n');
                this.downloadBlob(text, `chatflow-export-${timestamp}.${format.toLowerCase()}`, 'text/plain');
                break;
            case 'PDF':
                const printWin = window.open('', '_blank');
                printWin.document.write(this.generateHTML(filtered, config));
                printWin.document.close();
                printWin.setTimeout(() => { printWin.print(); }, 1000);
                break;
            case 'DOCX':
                const docxHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Export</title></head><body>${this.generateHTML(filtered, config)}</body></html>`;
                this.downloadBlob(docxHtml, `chatflow-export-${timestamp}.doc`, 'application/msword');
                break;
        }
    }

    static generateSummaryPrompt(messages) {
        return `Generate a concise Executive Summary and Developer Notes preface block for this conversation:\n\n${messages.slice(0, 10).map(m => m.text).join('\n')}`;
    }
}
window.ChatExporter = ChatExporter;
