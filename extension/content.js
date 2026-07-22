// content.js
// Extract DOM messages preserving semantic HTML, Code Blocks, LaTeX
function extractMessages() {
    const url = window.location.hostname;
    let messages = [];

    try {
        if (url.includes('chatgpt.com')) {
            document.querySelectorAll('[data-message-author-role]').forEach(el => {
                messages.push({
                    role: el.getAttribute('data-message-author-role'),
                    text: el.innerText,
                    html: el.innerHTML,
                    timestamp: new Date().toISOString()
                });
            });
        } else if (url.includes('claude.ai')) {
            document.querySelectorAll('.font-user, .font-claude').forEach(el => {
                messages.push({
                    role: el.className.includes('font-user') ? 'user' : 'assistant',
                    text: el.innerText,
                    html: el.innerHTML,
                    timestamp: new Date().toISOString()
                });
            });
        } else {
            // Generalized fallback for Gemini, Perplexity, DeepSeek
            const blocks = document.querySelectorAll('p, pre, code');
            let currentRole = "user";
            blocks.forEach(el => {
                if (el.innerText.trim().length > 0) {
                    messages.push({
                        role: currentRole,
                        text: el.innerText,
                        html: el.outerHTML,
                        timestamp: new Date().toISOString()
                    });
                    currentRole = currentRole === "user" ? "assistant" : "user";
                }
            });
        }
    } catch (error) {
        console.error("Extraction error:", error);
    }
    return messages;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "extract_chat") {
        const messages = extractMessages();
        sendResponse({ success: true, messages });
    }
    return true;
});
